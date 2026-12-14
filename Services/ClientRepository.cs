using System.Text.Json;
using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

/// <summary>Persistencia de clientes.</summary>
public interface IClientRepository
{
    IReadOnlyList<ClientSite> GetAll();
    ClientSite? Get(string id);
    void Save(ClientSite client);
    void Delete(string id);
}

/// <summary>
/// Implementación basada en archivos JSON (App_Data/clients/{id}.json).
/// No requiere base de datos ni servicios externos; ideal para uso local.
/// </summary>
public class JsonClientRepository : IClientRepository
{
    public static readonly JsonSerializerOptions Options = new()
    {
        WriteIndented = true,
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() }
    };

    private readonly string _folder;
    private readonly object _lock = new();

    public JsonClientRepository(IWebHostEnvironment env)
    {
        _folder = Path.Combine(env.ContentRootPath, "App_Data", "clients");
        Directory.CreateDirectory(_folder);
    }

    private string PathFor(string id)
    {
        if (string.IsNullOrWhiteSpace(id) || id.Any(c => !char.IsLetterOrDigit(c)))
            throw new ArgumentException("Identificador de cliente inválido.", nameof(id));
        return Path.Combine(_folder, id + ".json");
    }

    public IReadOnlyList<ClientSite> GetAll()
    {
        lock (_lock)
        {
            return Directory.EnumerateFiles(_folder, "*.json")
                .Select(f => { try { return JsonSerializer.Deserialize<ClientSite>(File.ReadAllText(f), Options); } catch { return null; } })
                .Where(c => c != null)
                .Cast<ClientSite>()
                .OrderByDescending(c => c.UpdatedAt)
                .ToList();
        }
    }

    public ClientSite? Get(string id)
    {
        lock (_lock)
        {
            string path;
            try { path = PathFor(id); } catch (ArgumentException) { return null; }
            return File.Exists(path) ? JsonSerializer.Deserialize<ClientSite>(File.ReadAllText(path), Options) : null;
        }
    }

    public void Save(ClientSite client)
    {
        lock (_lock)
        {
            client.UpdatedAt = DateTime.Now;
            File.WriteAllText(PathFor(client.Id), JsonSerializer.Serialize(client, Options));
        }
    }

    public void Delete(string id)
    {
        lock (_lock)
        {
            var path = PathFor(id);
            if (File.Exists(path)) File.Delete(path);
        }
    }
}
