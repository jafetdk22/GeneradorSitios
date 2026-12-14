using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

public interface IImageStorage
{
    string UploadsUrl(string clientId);
    string FolderFor(string clientId);
    Task<SiteImage> SaveAsync(string clientId, IFormFile file, ImageRole role);
    Task ReplaceAsync(string clientId, SiteImage image, IFormFile file);
    void Delete(string clientId, SiteImage image);
    void DeleteAll(string clientId);
    string? Validate(IFormFile? file);
}

/// <summary>Guarda las imágenes de cada cliente en wwwroot/uploads/{clienteId}/.</summary>
public class ImageStorage : IImageStorage
{
    public const int MaxImages = 10;
    public const int MinImages = 5;
    public const long MaxBytes = 6 * 1024 * 1024;
    private static readonly string[] Allowed = { ".jpg", ".jpeg", ".png", ".webp", ".gif" };

    private readonly string _root;

    public ImageStorage(IWebHostEnvironment env)
    {
        _root = Path.Combine(env.WebRootPath, "uploads");
        Directory.CreateDirectory(_root);
    }

    public string UploadsUrl(string clientId) => DemoData.HasDemoPhotos(clientId)
        ? $"/img/demo/{clientId[DemoData.DemoIdPrefix.Length..]}"   // fotos de ejemplo (ver DemoData.Photos)
        : $"/uploads/{clientId}";

    public string FolderFor(string clientId)
    {
        if (clientId.Any(c => !char.IsLetterOrDigit(c))) throw new ArgumentException("Id inválido");
        var path = Path.Combine(_root, clientId);
        Directory.CreateDirectory(path);
        return path;
    }

    public string? Validate(IFormFile? file)
    {
        if (file == null || file.Length == 0) return "Selecciona un archivo de imagen.";
        if (file.Length > MaxBytes) return "La imagen supera el máximo de 6 MB.";
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!Allowed.Contains(ext)) return "Formato no permitido. Usa JPG, PNG, WEBP o GIF.";
        if (!file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase)) return "El archivo no es una imagen.";
        return null;
    }

    public async Task<SiteImage> SaveAsync(string clientId, IFormFile file, ImageRole role)
    {
        var img = new SiteImage { Role = role };
        img.FileName = $"{img.Id}{Path.GetExtension(file.FileName).ToLowerInvariant()}";
        await using var fs = File.Create(Path.Combine(FolderFor(clientId), img.FileName));
        await file.CopyToAsync(fs);
        return img;
    }

    public async Task ReplaceAsync(string clientId, SiteImage image, IFormFile file)
    {
        Delete(clientId, image);
        // Nombre nuevo para evitar que el navegador muestre la versión en caché.
        image.FileName = $"{image.Id}-{DateTime.Now:HHmmss}{Path.GetExtension(file.FileName).ToLowerInvariant()}";
        await using var fs = File.Create(Path.Combine(FolderFor(clientId), image.FileName));
        await file.CopyToAsync(fs);
    }

    public void Delete(string clientId, SiteImage image)
    {
        var path = Path.Combine(FolderFor(clientId), Path.GetFileName(image.FileName));
        if (File.Exists(path)) File.Delete(path);
    }

    public void DeleteAll(string clientId)
    {
        var path = Path.Combine(_root, clientId);
        if (Directory.Exists(path)) Directory.Delete(path, true);
    }
}
