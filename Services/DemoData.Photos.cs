using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

/// <summary>
/// Fotografías de demostración (generadas con IA) para los negocios de ejemplo de la
/// colección "Scroll inmersivo". Viven en wwwroot/img/demo/{negocio}/ y se usan solo en
/// vistas previas de plantillas y en el estudio de video; los clientes reales usan sus fotos.
///
/// Por negocio hay dos tomas amplias (exterior/ambiente) y dos de detalle (producto/persona),
/// ordenadas para que la escena de inmersión vaya de lo general a lo particular.
/// </summary>
public static partial class DemoData
{
    /// <summary>Prefijo de Id de los clientes de demostración (ver <see cref="Create"/>).</summary>
    public const string DemoIdPrefix = "demo";

    private static readonly HashSet<string> NichesWithPhotos = new()
    {
        "inmobiliaria", "cafeteria", "detallado", "dental", "barberia", "pizzeria",
        "abogado", "heladeria", "hamburgueseria", "petshop", "hotel", "gimnasio",
    };

    /// <summary>Indica si un Id de cliente corresponde a un negocio de ejemplo con fotos propias.</summary>
    public static bool HasDemoPhotos(string clientId) =>
        clientId.StartsWith(DemoIdPrefix, StringComparison.Ordinal) && NichesWithPhotos.Contains(clientId[DemoIdPrefix.Length..]);

    /// <summary>Fotos del negocio de ejemplo (vacío si no tiene).</summary>
    private static List<SiteImage> DemoPhotos(string key)
    {
        if (!NichesWithPhotos.Contains(key)) return new();
        return new()
        {
            new() { Id = "a1", FileName = "amplia-1.jpg", Role = ImageRole.Portada, Order = 0 },
            new() { Id = "a2", FileName = "amplia-2.jpg", Role = ImageRole.Instalaciones, Order = 1 },
            new() { Id = "d1", FileName = "detalle-1.jpg", Role = ImageRole.Servicio, Order = 2 },
            new() { Id = "d2", FileName = "detalle-2.jpg", Role = ImageRole.Galeria, Order = 3 },
            new() { Id = "pf", FileName = "detalle-1.jpg", Role = ImageRole.Perfil, Order = 4 },
        };
    }
}
