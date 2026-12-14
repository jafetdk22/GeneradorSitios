using System.IO.Compression;
using System.Text.Json;
using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

/// <summary>Sitio guardado en SitiosGenerados/ (una carpeta por cliente).</summary>
public record GeneratedSite(
    string Folder,
    string Brand,
    string Profession,
    string TemplateId,
    DateTime GeneratedAt,
    string ClientId,
    bool ClientExists,
    bool HasZip);

public interface ISiteLibrary
{
    /// <summary>Todos los sitios generados, del más reciente al más antiguo.</summary>
    IReadOnlyList<GeneratedSite> List();

    /// <summary>Recupera para edición un sitio de SitiosGenerados/ cuyo cliente ya no existe.</summary>
    Task<ClientSite?> RestoreFromFolderAsync(string folderName);

    /// <summary>Importa un ZIP generado por esta herramienta y lo deja listo para editar.</summary>
    Task<(ClientSite? Client, string? Error)> ImportZipAsync(IFormFile zip);
}

/// <summary>
/// Biblioteca de sitios generados. Cada sitio exportado incluye proyecto/cliente.json
/// y sus imágenes en assets/img, así que basta con la carpeta o el ZIP para
/// reconstruir al cliente y seguir editándolo.
/// </summary>
public class SiteLibrary : ISiteLibrary
{
    private const long MaxZipBytes = 150 * 1024 * 1024;

    private readonly string _root;
    private readonly IClientRepository _repo;
    private readonly IImageStorage _images;

    public SiteLibrary(IWebHostEnvironment env, IClientRepository repo, IImageStorage images)
    {
        _root = Path.Combine(env.ContentRootPath, SiteGenerator.OutputFolderName);
        Directory.CreateDirectory(_root);
        _repo = repo;
        _images = images;
    }

    public IReadOnlyList<GeneratedSite> List()
    {
        var result = new List<GeneratedSite>();
        foreach (var dir in Directory.EnumerateDirectories(_root))
        {
            var client = ReadProject(dir);
            if (client == null) continue;
            var name = Path.GetFileName(dir);
            result.Add(new GeneratedSite(name, client.DisplayBrand, client.Profession, client.TemplateId,
                client.GeneratedAt ?? Directory.GetLastWriteTime(dir), client.Id,
                _repo.Get(client.Id) != null, File.Exists(dir + ".zip")));
        }
        return result.OrderByDescending(s => s.GeneratedAt).ToList();
    }

    public async Task<ClientSite?> RestoreFromFolderAsync(string folderName)
    {
        var dir = Path.Combine(_root, Path.GetFileName(folderName));
        var client = ReadProject(dir);
        if (client == null) return null;

        // Si el cliente sigue registrado no se toca: solo se abre para editar.
        var existing = _repo.Get(client.Id);
        if (existing != null) return existing;

        await CopyImagesAsync(Path.Combine(dir, "assets", "img"), client);
        client.SiteFolder = Path.GetFileName(dir);
        _repo.Save(client);
        return client;
    }

    public async Task<(ClientSite? Client, string? Error)> ImportZipAsync(IFormFile zip)
    {
        if (zip == null || zip.Length == 0) return (null, "Selecciona un archivo ZIP.");
        if (!zip.FileName.EndsWith(".zip", StringComparison.OrdinalIgnoreCase)) return (null, "El archivo debe ser .zip.");
        if (zip.Length > MaxZipBytes) return (null, "El ZIP es demasiado grande.");

        var temp = Path.Combine(Path.GetTempPath(), "generador-import-" + Guid.NewGuid().ToString("N"));
        try
        {
            Directory.CreateDirectory(temp);
            await using var stream = new MemoryStream();
            await zip.CopyToAsync(stream);
            stream.Position = 0;
            using (var archive = new ZipArchive(stream, ZipArchiveMode.Read))
            {
                // Solo se extrae lo necesario, validando rutas (evita "zip slip").
                foreach (var entry in archive.Entries)
                {
                    var name = entry.FullName.Replace('\\', '/');
                    var wanted = name == $"{SiteGenerator.ProjectFolderName}/{SiteGenerator.ProjectFileName}"
                                 || (name.StartsWith("assets/img/") && entry.Name.Length > 0);
                    if (!wanted) continue;
                    var target = Path.GetFullPath(Path.Combine(temp, name));
                    if (!target.StartsWith(temp + Path.DirectorySeparatorChar)) continue;
                    Directory.CreateDirectory(Path.GetDirectoryName(target)!);
                    entry.ExtractToFile(target, overwrite: true);
                }
            }

            var client = ReadProject(temp);
            if (client == null)
                return (null, "El ZIP no contiene proyecto/cliente.json. Solo se pueden importar sitios creados con este generador (versión con datos editables).");

            // Nunca se sobrescribe a un cliente existente: si ya está registrado se importa como copia.
            if (_repo.Get(client.Id) != null)
            {
                client.Id = new ClientSite().Id;
                client.Name += " (importado)";
                client.SiteFolder = null;
            }
            client.CreatedAt = DateTime.Now;
            await CopyImagesAsync(Path.Combine(temp, "assets", "img"), client);
            _repo.Save(client);
            return (client, null);
        }
        catch (Exception ex) when (ex is InvalidDataException or ArgumentOutOfRangeException or IOException)
        {
            return (null, "El archivo no es un ZIP válido.");
        }
        finally
        {
            try { Directory.Delete(temp, true); } catch { /* temporal */ }
        }
    }

    private static ClientSite? ReadProject(string dir)
    {
        var file = Path.Combine(dir, SiteGenerator.ProjectFolderName, SiteGenerator.ProjectFileName);
        if (!File.Exists(file)) return null;
        try
        {
            var client = JsonSerializer.Deserialize<ClientSite>(File.ReadAllText(file), JsonClientRepository.Options);
            return client is { } c && !string.IsNullOrWhiteSpace(c.Id) && c.Id.All(char.IsLetterOrDigit) ? c : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    /// <summary>Copia las imágenes del sitio a wwwroot/uploads/{id} y descarta las que falten.</summary>
    private Task CopyImagesAsync(string sourceDir, ClientSite client)
    {
        var target = _images.FolderFor(client.Id);
        client.Images = client.Images
            .Where(img =>
            {
                var src = Path.Combine(sourceDir, Path.GetFileName(img.FileName));
                if (!File.Exists(src)) return false;
                File.Copy(src, Path.Combine(target, Path.GetFileName(img.FileName)), true);
                return true;
            })
            .ToList();
        return Task.CompletedTask;
    }
}
