using System.Text.Json;
using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

/// <summary>Origen de datos que se puede elegir en el estudio de video.</summary>
public record VideoSource(string Group, string Label, string Url, bool Selected);

/// <summary>Modelo de la página del estudio de video (para clientes y para plantillas).</summary>
public class VideoPageModel
{
    public required ClientSite Client { get; init; }
    public required TemplateDefinition Template { get; init; }
    public required IReadOnlyList<TemplateDefinition> Templates { get; init; }
    public required string DataJson { get; init; }
    public string? FontsUrl { get; init; }

    /// <summary>Verdadero cuando el video usa datos de ejemplo (galería de plantillas).</summary>
    public bool IsDemo { get; init; }

    public required string BackUrl { get; init; }
    public required string BackText { get; init; }

    /// <summary>URL del estudio con otra plantilla; "__T__" se reemplaza por el Id.</summary>
    public required string TemplateUrlPattern { get; init; }

    public IReadOnlyList<VideoSource> Sources { get; init; } = Array.Empty<VideoSource>();

    /// <summary>Vista previa del sitio que se captura para mostrarlo dentro de una computadora y un celular.</summary>
    public string? SiteUrl { get; init; }
}

/// <summary>
/// Prepara los datos que anima promo-video.js: textos, colores con contraste,
/// tipografías de la plantilla, imágenes y estilo de animación.
/// </summary>
public static class VideoStudio
{
    /// <summary>Estilo de animación según la categoría de la plantilla.</summary>
    public static string StyleFor(TemplateDefinition t) => t.Style switch
    {
        "Elegante" or "Premium" or "Clásico" or "Editorial" => "elegante",
        "Moderno" or "Creativo" or "Tecnológico" => "dinamico",
        _ => "corporativo"
    };

    /// <summary>Cliente de ejemplo con la paleta de demostración de la plantilla.</summary>
    public static ClientSite DemoClient(TemplateDefinition template, string? demo, int templateIndex)
    {
        var profession = DemoData.IsKnown(demo)
            ? demo!
            : template.DemoProfile ?? DemoData.Professions[Math.Max(templateIndex, 0) % DemoData.Professions.Length];
        var client = DemoData.Create(profession);
        if (template.DemoPalette is { } p)
        {
            client.Design.PrimaryColor = p.Primary;
            client.Design.SecondaryColor = p.Secondary;
            client.Design.AccentColor = p.Accent;
        }
        client.Design.UseTemplateFonts = true;
        return client;
    }

    public static (string Json, string? FontsUrl) BuildData(ClientSite client, TemplateDefinition tpl, string uploadsUrl)
    {
        var m = new SiteRenderModel(client, tpl, OutputMode.Preview, uploadsUrl);

        var contact = new List<string>();
        if (!string.IsNullOrWhiteSpace(client.WhatsApp)) contact.Add("WhatsApp " + client.WhatsApp);
        else if (!string.IsNullOrWhiteSpace(client.Phone)) contact.Add("Tel. " + client.Phone);
        if (!string.IsNullOrWhiteSpace(client.Email)) contact.Add(client.Email!);

        var d = client.Design;
        var data = new
        {
            brand = client.DisplayBrand,
            name = client.Name,
            profession = client.Profession,
            tagline = m.HeroTitle,
            description = client.Description,
            initials = m.Initials,
            years = client.YearsOfExperience,
            services = client.Services.Take(6).Select(s => new { title = s.Title, desc = s.Description }),
            ctaTitle = client.Cta.BandTitle,
            ctaButton = client.Cta.PrimaryText,
            contact = string.Join("  ·  ", contact),
            location = m.FullAddress,
            colors = new
            {
                primary = d.PrimaryColor,
                secondary = d.SecondaryColor,
                accent = d.AccentColor,
                onPrimary = ColorHelper.ContrastText(d.PrimaryColor),
                onSecondary = ColorHelper.ContrastText(d.SecondaryColor),
                onAccent = ColorHelper.ContrastText(d.AccentColor),
                primaryOnSecondary = ColorHelper.Readable(d.PrimaryColor, d.SecondaryColor),
                accentOnPrimary = ColorHelper.Readable(d.AccentColor, d.PrimaryColor),
            },
            fonts = new { heading = m.HeadingFont, body = m.BodyFont, headingStack = FontCatalog.Stack(m.HeadingFont), bodyStack = FontCatalog.Stack(m.BodyFont) },
            images = new
            {
                cover = m.CoverImage,
                profile = m.ProfileImage,
                secondary = m.SecondaryImage,
                gallery = m.Gallery(4).Select(g => g.Url),
                services = Enumerable.Range(0, Math.Max(1, Math.Min(client.Services.Count, 4))).Select(m.ServiceImage),
            },
            style = StyleFor(tpl),
            template = tpl.Id,
            slug = $"{SiteGenerator.Slug(client.DisplayBrand)}-{tpl.Id}",
            domain = $"www.{SiteGenerator.Slug(client.DisplayBrand).Replace("-", "")}.com",
        };
        return (JsonSerializer.Serialize(data), m.GoogleFontsUrl);
    }

    /// <summary>Opciones de origen de datos: perfiles de ejemplo y clientes registrados.</summary>
    public static List<VideoSource> Sources(string templateId, string? selectedDemo, string? selectedClientId,
        IEnumerable<ClientSite> clients, Func<string, string> demoUrl, Func<string, string> clientUrl)
    {
        var labels = new Dictionary<string, string>
        {
            ["abogado"] = "Ejemplo: abogado", ["contador"] = "Ejemplo: contador",
            ["medico"] = "Ejemplo: médico", ["consultor"] = "Ejemplo: consultor"
        };
        var list = DemoData.Professions
            .Select(p => new VideoSource("Datos de ejemplo", labels[p], demoUrl(p), selectedClientId == null && selectedDemo == p))
            .ToList();
        list.AddRange(DemoData.Niches.Concat(DemoData.KitNiches).Concat(DemoData.ScrollNiches).Select(n => new VideoSource("Negocios de ejemplo", n.Value, demoUrl(n.Key), selectedClientId == null && selectedDemo == n.Key)));
        list.AddRange(clients.Select(c => new VideoSource("Mis clientes", c.DisplayBrand, clientUrl(c.Id), c.Id == selectedClientId)));
        return list;
    }
}
