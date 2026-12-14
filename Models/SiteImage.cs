namespace GeneradorSitios.Models;

/// <summary>Uso previsto de una imagen dentro del sitio.</summary>
public enum ImageRole
{
    Perfil,
    Portada,
    Servicio,
    Instalaciones,
    Galeria,
    Complementaria
}

public class SiteImage
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..10];

    /// <summary>Nombre del archivo físico dentro de wwwroot/uploads/{clienteId}/.</summary>
    public string FileName { get; set; } = "";

    public ImageRole Role { get; set; } = ImageRole.Galeria;

    public string? Caption { get; set; }

    public int Order { get; set; }
}
