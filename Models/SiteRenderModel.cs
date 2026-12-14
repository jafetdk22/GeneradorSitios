using System.Text;
using System.Text.Encodings.Web;
using GeneradorSitios.Services;
using Microsoft.AspNetCore.Html;

namespace GeneradorSitios.Models;

/// <summary>Contexto de renderizado: vista previa dentro de la app o exportación estática.</summary>
public enum OutputMode
{
    Preview,
    Export
}

/// <summary>
/// Modelo que reciben todas las vistas parciales de las plantillas. Expone los
/// datos del cliente, la definición de la plantilla y utilidades (imágenes,
/// enlaces de contacto, íconos, navegación) para que las vistas sean simples
/// y no contengan lógica de negocio.
/// </summary>
public class SiteRenderModel
{
    public SiteRenderModel(ClientSite client, TemplateDefinition template, OutputMode mode, string uploadsBaseUrl)
    {
        Client = client;
        Template = template;
        Mode = mode;
        _uploadsBaseUrl = uploadsBaseUrl.TrimEnd('/');
        _images = client.Images.OrderBy(i => i.Order).ToList();
    }

    private readonly string _uploadsBaseUrl;
    private readonly List<SiteImage> _images;

    public ClientSite Client { get; }
    public TemplateDefinition Template { get; }
    public OutputMode Mode { get; }
    public TemplateTheme Theme => Template.Theme;

    /// <summary>Ruta base de los recursos estáticos (Bootstrap, CSS y JS de plantillas).</summary>
    public string AssetBase => Mode == OutputMode.Export ? "assets" : "/site-assets";
    public string BootstrapCss => Mode == OutputMode.Export ? "assets/css/bootstrap.min.css" : "/lib/bootstrap/dist/css/bootstrap.min.css";
    public string BootstrapJs => Mode == OutputMode.Export ? "assets/js/bootstrap.bundle.min.js" : "/lib/bootstrap/dist/js/bootstrap.bundle.min.js";
    public string TemplatesCss => Mode == OutputMode.Export ? "assets/css/site.css" : "/site-assets/templates.css";
    public string KitCss => Mode == OutputMode.Export ? "assets/css/kit.css" : "/site-assets/kit.css";
    public string KitJs => Mode == OutputMode.Export ? "assets/js/kit.js" : "/site-assets/kit.js";

    /// <summary>Opciones de un widget definidas por la plantilla, o las indicadas por defecto.</summary>
    public IReadOnlyList<string> Opt(string key, params string[] fallback) =>
        Template.Options != null && Template.Options.TryGetValue(key, out var l) && l.Count > 0 ? l : fallback;

    public string CinemaCss => Mode == OutputMode.Export ? "assets/css/cinema.css" : "/site-assets/cinema.css";
    public string CinemaJs => Mode == OutputMode.Export ? "assets/js/cinema.js" : "/site-assets/cinema.js";
    public string TemplatesJs => Mode == OutputMode.Export ? "assets/js/site.js" : "/site-assets/site.js";

    // ------------------------------------------------------------------
    // Tipografía y colores
    // ------------------------------------------------------------------
    public string HeadingFont => Client.Design.UseTemplateFonts ? Template.Fonts.Heading : Client.Design.HeadingFont;
    public string BodyFont => Client.Design.UseTemplateFonts ? Template.Fonts.Body : Client.Design.BodyFont;

    public string? GoogleFontsUrl => Client.Design.LoadWebFonts ? FontCatalog.GoogleFontsUrl(HeadingFont, BodyFont) : null;

    /// <summary>Variables CSS con la paleta 60/30/10, tonos derivados y tipografías.</summary>
    public string CssVariables
    {
        get
        {
            var d = Client.Design;
            var sb = new StringBuilder(":root{");
            AppendColor(sb, "primary", d.PrimaryColor);
            AppendColor(sb, "secondary", d.SecondaryColor);
            AppendColor(sb, "accent", d.AccentColor);
            // Variantes "legibles": se ajustan si el color elegido no contrasta con el fondo.
            var p = ColorHelper.Normalize(d.PrimaryColor) ?? "#14304f";
            var s = ColorHelper.Normalize(d.SecondaryColor) ?? "#eef1f5";
            var a = ColorHelper.Normalize(d.AccentColor) ?? "#c9a24b";
            sb.Append($"--c-primary-on-white:{ColorHelper.Readable(p, "#ffffff")};");
            sb.Append($"--c-primary-on-secondary:{ColorHelper.Readable(p, s)};");
            sb.Append($"--c-accent-on-white:{ColorHelper.Readable(a, "#ffffff")};");
            sb.Append($"--c-accent-on-primary:{ColorHelper.Readable(a, p)};");
            sb.Append($"--c-accent-on-secondary:{ColorHelper.Readable(a, s)};");
            // Tarjetas dentro de secciones con fondo secundario.
            var card = ColorHelper.Luminance(s) > 0.45 ? "#ffffff" : ColorHelper.Shade(s, 0.12);
            sb.Append($"--c-secondary-card:{card};");
            sb.Append($"--c-on-secondary-card:{ColorHelper.ContrastText(card)};");
            sb.Append($"--c-primary-on-secondary-card:{ColorHelper.Readable(p, card)};");
            sb.Append($"--c-accent-on-secondary-card:{ColorHelper.Readable(a, card)};");
            sb.Append($"--font-head:{FontCatalog.Stack(HeadingFont)};");
            sb.Append($"--font-body:{FontCatalog.Stack(BodyFont)};");
            sb.Append($"--radius:{Theme.Radius}px;");
            sb.Append($"--radius-lg:{Math.Min(Theme.Radius * 2, 40)}px;");
            sb.Append('}');
            return sb.ToString();
        }
    }

    private static void AppendColor(StringBuilder sb, string name, string hex)
    {
        var c = ColorHelper.Normalize(hex) ?? "#777777";
        sb.Append($"--c-{name}:{c};");
        sb.Append($"--c-{name}-rgb:{ColorHelper.ToRgbTriplet(c)};");
        sb.Append($"--c-{name}-dark:{ColorHelper.Shade(c, -0.28)};");
        sb.Append($"--c-{name}-light:{ColorHelper.Shade(c, 0.55)};");
        sb.Append($"--c-on-{name}:{ColorHelper.ContrastText(c)};");
    }

    // ------------------------------------------------------------------
    // Imágenes
    // ------------------------------------------------------------------
    public int ImageCount => _images.Count;

    public string ImageUrl(SiteImage img) =>
        Mode == OutputMode.Export ? $"assets/img/{img.FileName}" : $"{_uploadsBaseUrl}/{img.FileName}";

    private SiteImage? FirstOf(params ImageRole[] roles)
    {
        foreach (var r in roles)
        {
            var found = _images.FirstOrDefault(i => i.Role == r);
            if (found != null) return found;
        }
        return null;
    }

    private string Placeholder(string label, int seed) =>
        PlaceholderImages.DataUri(label, Client.Design.PrimaryColor, Client.Design.AccentColor, Client.Design.SecondaryColor, seed);

    /// <summary>Fotografía del profesionista.</summary>
    public string ProfileImage => FirstOf(ImageRole.Perfil) is { } i ? ImageUrl(i) : Placeholder(Initials, 1);

    /// <summary>Imagen de portada principal.</summary>
    public string CoverImage =>
        FirstOf(ImageRole.Portada, ImageRole.Instalaciones, ImageRole.Galeria, ImageRole.Complementaria) is { } i
            ? ImageUrl(i)
            : Placeholder("", 2);

    /// <summary>Imagen secundaria (instalaciones o complementaria) distinta de la portada cuando es posible.</summary>
    public string SecondaryImage
    {
        get
        {
            var cover = FirstOf(ImageRole.Portada);
            var img = _images.FirstOrDefault(i => i.Role is ImageRole.Instalaciones or ImageRole.Complementaria && i != cover)
                      ?? _images.FirstOrDefault(i => i.Role == ImageRole.Galeria);
            return img != null ? ImageUrl(img) : Placeholder("", 3);
        }
    }

    /// <summary>Imágenes para la galería (si no hay suficientes se completan con marcadores).</summary>
    public IReadOnlyList<(string Url, string? Caption)> Gallery(int min = 0, int max = 10)
    {
        var list = _images
            .Where(i => i.Role is ImageRole.Galeria or ImageRole.Instalaciones or ImageRole.Complementaria or ImageRole.Servicio)
            .Select(i => (ImageUrl(i), i.Caption))
            .ToList();
        if (list.Count == 0)
            list = _images.Where(i => i.Role != ImageRole.Perfil).Select(i => (ImageUrl(i), i.Caption)).ToList();
        // Solo se usan marcadores cuando no hay ninguna foto (vista previa / demostración).
        if (list.Count == 0)
            for (var s = 10; list.Count < min; s++)
                list.Add((Placeholder("", s), (string?)null));
        return list.Take(max).ToList();
    }

    /// <summary>Imagen asociada al servicio en la posición <paramref name="index"/> (cíclica).</summary>
    public string ServiceImage(int index)
    {
        var pool = _images.Where(i => i.Role == ImageRole.Servicio).ToList();
        if (pool.Count == 0) pool = _images.Where(i => i.Role is not ImageRole.Perfil).ToList();
        if (pool.Count == 0) return Placeholder("", 20 + index);
        return ImageUrl(pool[index % pool.Count]);
    }

    // ------------------------------------------------------------------
    // Contacto y llamadas a la acción
    // ------------------------------------------------------------------
    public string Initials
    {
        get
        {
            var words = Client.DisplayBrand.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                .Where(w => char.IsLetter(w[0]) && char.IsUpper(w[0])).Take(2).ToList();
            if (words.Count == 0) words = Client.DisplayBrand.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2).ToList();
            return string.Concat(words.Select(w => char.ToUpperInvariant(w[0])));
        }
    }

    public string? WhatsAppDigits => string.IsNullOrWhiteSpace(Client.WhatsApp)
        ? null
        : new string(Client.WhatsApp.Where(char.IsDigit).ToArray());

    public string? WhatsAppLink => WhatsAppDigits is { } n
        ? $"https://wa.me/{n}?text={Uri.EscapeDataString(Client.Cta.WhatsAppMessage ?? "")}"
        : null;

    public string? PhoneLink => string.IsNullOrWhiteSpace(Client.Phone)
        ? null
        : "tel:" + new string(Client.Phone.Where(c => char.IsDigit(c) || c == '+').ToArray());

    public string? MailLink => string.IsNullOrWhiteSpace(Client.Email) ? null : $"mailto:{Client.Email}";

    /// <summary>Destino del botón principal según la acción configurada (con respaldo a #contacto).</summary>
    public string PrimaryCtaHref => Client.Cta.PrimaryAction switch
    {
        "whatsapp" => WhatsAppLink ?? PhoneLink ?? "#contacto",
        "phone" => PhoneLink ?? "#contacto",
        "email" => MailLink ?? "#contacto",
        "url" => string.IsNullOrWhiteSpace(Client.Cta.PrimaryUrl) ? "#contacto" : Client.Cta.PrimaryUrl!,
        _ => "#contacto"
    };

    public bool PrimaryCtaIsExternal => PrimaryCtaHref.StartsWith("http");

    public string PrimaryCtaTarget => PrimaryCtaIsExternal ? " target=\"_blank\" rel=\"noopener\"" : "";

    public string SecondaryCtaHref => HasSection("services") ? "#servicios" : "#contacto";

    public IEnumerable<SocialLink> Socials => Client.SocialLinks.Where(s => !string.IsNullOrWhiteSpace(s.Url));

    public IEnumerable<OpeningHour> Hours => Client.Hours.Where(h => !string.IsNullOrWhiteSpace(h.Days));

    public string FullAddress => string.Join(", ", new[] { Client.Address, Client.City }.Where(s => !string.IsNullOrWhiteSpace(s)));

    public string MapHref => !string.IsNullOrWhiteSpace(Client.MapUrl)
        ? Client.MapUrl!
        : "https://www.google.com/maps/search/?api=1&query=" + Uri.EscapeDataString(FullAddress);

    // ------------------------------------------------------------------
    // Íconos
    // ------------------------------------------------------------------
    public IHtmlContent Icon(string key, int size = 24) => new HtmlString(IconLibrary.Svg(key, size));

    public IHtmlContent SocialIcon(string network, int size = 18) => new HtmlString(IconLibrary.SocialSvg(network, size));

    public static string SocialName(string network) => IconLibrary.SocialName(network);

    // ------------------------------------------------------------------
    // Secciones y navegación
    // ------------------------------------------------------------------
    public static readonly Dictionary<string, (string Anchor, string Label)> SectionInfo = new()
    {
        ["about"] = ("perfil", "Perfil"),
        ["services"] = ("servicios", "Servicios"),
        ["skills"] = ("especialidades", "Especialidades"),
        ["experience"] = ("trayectoria", "Trayectoria"),
        ["gallery"] = ("galeria", "Galería"),
        ["contact"] = ("contacto", "Contacto"),
    };

    /// <summary>Indica si una sección tiene datos suficientes para mostrarse.</summary>
    public bool HasData(string kind) => kind switch
    {
        "about" => !string.IsNullOrWhiteSpace(Client.Biography) || !string.IsNullOrWhiteSpace(Client.Description),
        "services" => Client.Services.Count > 0,
        "skills" => Client.Skills.Count > 0,
        "experience" => Client.Experience.Count > 0,
        "gallery" => true,
        "cta" => !string.IsNullOrWhiteSpace(Client.Cta.BandTitle),
        _ => true
    };

    /// <summary>Indica si el tipo de bloque es una sección de contenido con ancla en el menú.</summary>
    public bool SectionInfoHas(string kind) => SectionInfo.ContainsKey(kind);

    public bool HasSection(string kind) => Template.Blocks.Any(b => b.Kind == kind) && HasData(kind);

    /// <summary>Elementos del menú en el orden en que aparecen en la plantilla.</summary>
    public IEnumerable<(string Anchor, string Label)> NavItems =>
        Template.Blocks
            .Where(b => SectionInfo.ContainsKey(b.Kind) && HasData(b.Kind))
            .Select(b => (SectionInfo[b.Kind].Anchor, Label(b.Kind)))
            .DistinctBy(x => x.Anchor);

    /// <summary>Nombre de una sección (menú y rótulos); la plantilla puede renombrarla.</summary>
    public string Label(string kind) =>
        Template.Labels != null && Template.Labels.TryGetValue(kind, out var l) && !string.IsNullOrWhiteSpace(l) ? l
        : SectionInfo.TryGetValue(kind, out var info) ? info.Label : kind;

    /// <summary>Título de una sección con el tono de la plantilla; si no lo define, usa <paramref name="fallback"/>.</summary>
    public string Title(string kind, string fallback) =>
        Template.Titles != null && Template.Titles.TryGetValue(kind, out var t) && !string.IsNullOrWhiteSpace(t) ? t : fallback;

    /// <summary>Párrafos de la biografía (separados por líneas en blanco o saltos).</summary>
    public IEnumerable<string> BioParagraphs =>
        (string.IsNullOrWhiteSpace(Client.Biography) ? Client.Description : Client.Biography!)
        .Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    public string HeroTitle => string.IsNullOrWhiteSpace(Client.Tagline) ? Client.Profession : Client.Tagline!;

    public static string Js(string? value) => JavaScriptEncoder.Default.Encode(value ?? "");

    // ------------------------------------------------------------------
    // Estado de composición (lo actualiza Page.cshtml antes de cada sección)
    // ------------------------------------------------------------------
    /// <summary>Indica si la sección actual usa el fondo secundario (30 %).</summary>
    public bool IsAlt { get; set; }

    public string AltClass => IsAlt ? "s-alt" : "s-base";

    /// <summary>Número de la sección de contenido actual (para estilos numerados).</summary>
    public int SectionNumber { get; set; }

    // ------------------------------------------------------------------
    // Componentes reutilizables (marcado común a todas las plantillas)
    // ------------------------------------------------------------------
    private static string E(string? s) => HtmlEncoder.Default.Encode(s ?? "");

    /// <summary>Encabezado de sección: antetítulo, título y texto introductorio.</summary>
    public IHtmlContent Head(string eyebrow, string title, string? lead = null, bool center = false, string extra = "")
    {
        var sb = new StringBuilder();
        sb.Append($"<div class=\"sec-head {(center ? "text-center mx-auto" : "")} {extra}\">");
        sb.Append($"<span class=\"eyebrow\" data-num=\"{SectionNumber:00}\">{E(eyebrow)}</span>");
        sb.Append($"<h2 class=\"sec-title\">{E(title)}</h2>");
        if (!string.IsNullOrWhiteSpace(lead)) sb.Append($"<p class=\"lead-text\">{E(lead)}</p>");
        sb.Append("</div>");
        return new HtmlString(sb.ToString());
    }

    /// <summary>Botón de llamada a la acción principal.</summary>
    public IHtmlContent PrimaryButton(string extraClass = "", string? text = null) =>
        new HtmlString($"<a class=\"btn-x {extraClass}\" href=\"{E(PrimaryCtaHref)}\"{PrimaryCtaTarget}>{E(text ?? Client.Cta.PrimaryText)}</a>");

    /// <summary>Botón secundario (servicios o contacto).</summary>
    public IHtmlContent SecondaryButton(string extraClass = "", string? text = null) =>
        new HtmlString($"<a class=\"btn-y {extraClass}\" href=\"{SecondaryCtaHref}\">{E(text ?? Client.Cta.SecondaryText)}</a>");

    /// <summary>Lista de redes sociales con íconos.</summary>
    public IHtmlContent SocialList(string extraClass = "", int size = 20)
    {
        var sb = new StringBuilder($"<ul class=\"social {extraClass}\">");
        foreach (var s in Socials)
            sb.Append($"<li><a href=\"{E(s.Url)}\" target=\"_blank\" rel=\"noopener\" aria-label=\"{E(SocialName(s.Network))}\" title=\"{E(SocialName(s.Network))}\">{IconLibrary.SocialSvg(s.Network, size)}</a></li>");
        sb.Append("</ul>");
        return new HtmlString(sb.ToString());
    }

    /// <summary>Elementos &lt;li&gt; del menú de navegación.</summary>
    public IHtmlContent NavLinks(string liClass = "nav-item", string aClass = "nav-link")
    {
        var sb = new StringBuilder();
        foreach (var (anchor, label) in NavItems)
            sb.Append($"<li class=\"{liClass}\"><a class=\"{aClass}\" href=\"#{anchor}\">{E(label)}</a></li>");
        return new HtmlString(sb.ToString());
    }

    /// <summary>Monograma (iniciales) de la marca.</summary>
    public IHtmlContent Monogram(string extraClass = "") =>
        new HtmlString($"<span class=\"monogram {extraClass}\" aria-hidden=\"true\">{E(Initials)}</span>");

    /// <summary>Indicadores numéricos para héroes y secciones de perfil.</summary>
    public IEnumerable<(string Value, string Label)> Stats
    {
        get
        {
            if (Client.YearsOfExperience is > 0) yield return ($"{Client.YearsOfExperience}+", "años de experiencia");
            if (Client.Services.Count > 0) yield return (Client.Services.Count.ToString(), Client.Services.Count == 1 ? "servicio especializado" : "servicios especializados");
            if (Client.Skills.Count > 0) yield return (Client.Skills.Count.ToString(), "áreas de especialidad");
            else if (Client.Experience.Count > 0) yield return (Client.Experience.Count.ToString(), "etapas de trayectoria");
        }
    }
}
