using System.IO.Compression;
using System.Text;
using GeneradorSitios.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.Razor;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Routing;

namespace GeneradorSitios.Services;

public record GenerationResult(bool Success, IReadOnlyList<string> Errors, string? OutputFolder = null, string? ZipPath = null);

public interface ISiteGenerator
{
    /// <summary>Renderiza la landing page a HTML.</summary>
    Task<string> RenderHtmlAsync(ClientSite client, TemplateDefinition template, OutputMode mode);

    /// <summary>Reglas que deben cumplirse antes de generar el sitio final.</summary>
    IReadOnlyList<string> ValidateForGeneration(ClientSite client);

    /// <summary>
    /// Genera el sitio estático en SitiosGenerados/{nombre-del-cliente}/ y su ZIP
    /// SitiosGenerados/{nombre-del-cliente}.zip. Actualiza <see cref="ClientSite.SiteFolder"/>.
    /// </summary>
    Task<GenerationResult> GenerateAsync(ClientSite client);

    string? ZipPathFor(ClientSite client);
}

/// <summary>
/// Motor de generación. No conoce el diseño de ninguna plantilla: solo toma la
/// definición del catálogo, arma el <see cref="SiteRenderModel"/> y renderiza la
/// vista genérica <c>Views/Site/Page.cshtml</c>, que a su vez compone las secciones
/// declaradas en la plantilla. Después empaqueta HTML, CSS, JS e imágenes.
/// </summary>
public class SiteGenerator : ISiteGenerator
{
    private readonly IRazorViewEngine _viewEngine;
    private readonly ITempDataProvider _tempData;
    private readonly IServiceProvider _services;
    private readonly ITemplateCatalog _catalog;
    private readonly IImageStorage _images;
    private readonly IWebHostEnvironment _env;

    public SiteGenerator(IRazorViewEngine viewEngine, ITempDataProvider tempData, IServiceProvider services,
        ITemplateCatalog catalog, IImageStorage images, IWebHostEnvironment env)
    {
        _viewEngine = viewEngine;
        _tempData = tempData;
        _services = services;
        _catalog = catalog;
        _images = images;
        _env = env;
    }

    /// <summary>Carpeta raíz visible donde se guardan los sitios, uno por cliente.</summary>
    public const string OutputFolderName = "SitiosGenerados";

    /// <summary>Subcarpeta del sitio con los datos editables del cliente.</summary>
    public const string ProjectFolderName = "proyecto";
    public const string ProjectFileName = "cliente.json";

    private string OutputRoot => Path.Combine(_env.ContentRootPath, OutputFolderName);

    public async Task<string> RenderHtmlAsync(ClientSite client, TemplateDefinition template, OutputMode mode)
    {
        var model = new SiteRenderModel(client, template, mode, _images.UploadsUrl(client.Id));

        // Ámbito propio: Razor resuelve servicios "scoped" (búferes de vista).
        await using var scope = _services.CreateAsyncScope();
        var httpContext = new DefaultHttpContext { RequestServices = scope.ServiceProvider };
        var actionContext = new ActionContext(httpContext, new RouteData(), new ActionDescriptor());

        // Motor "cinema": experiencias cinematográficas con su propia vista base (GSAP, Lenis, Three.js).
        var pagePath = template.IsCinema ? "~/Views/Site/Cinema/Page.cshtml"
            : template.IsKit ? "~/Views/Site/Kit/Page.cshtml"
            : "~/Views/Site/Page.cshtml";
        var viewResult = _viewEngine.GetView(null, pagePath, isMainPage: true);
        if (!viewResult.Success)
            throw new InvalidOperationException($"No se encontró la vista base {pagePath}");

        await using var writer = new StringWriter();
        var viewData = new ViewDataDictionary<SiteRenderModel>(new EmptyModelMetadataProvider(), new ModelStateDictionary())
        {
            Model = model
        };
        var viewContext = new ViewContext(actionContext, viewResult.View, viewData,
            new TempDataDictionary(httpContext, _tempData), writer, new HtmlHelperOptions());

        await viewResult.View.RenderAsync(viewContext);
        return writer.ToString();
    }

    public IReadOnlyList<string> ValidateForGeneration(ClientSite client)
    {
        var errors = new List<string>();
        if (string.IsNullOrWhiteSpace(client.Name)) errors.Add("Falta el nombre del profesionista o empresa.");
        if (string.IsNullOrWhiteSpace(client.Profession)) errors.Add("Falta la profesión o especialidad.");
        if (string.IsNullOrWhiteSpace(client.Description)) errors.Add("Falta la descripción profesional.");
        if (client.Services.Count == 0) errors.Add("Agrega al menos un servicio.");
        if (string.IsNullOrWhiteSpace(client.Email) && string.IsNullOrWhiteSpace(client.Phone) && string.IsNullOrWhiteSpace(client.WhatsApp))
            errors.Add("Agrega al menos un medio de contacto (correo, teléfono o WhatsApp).");
        if (client.Images.Count < ImageStorage.MinImages)
            errors.Add($"Carga al menos {ImageStorage.MinImages} imágenes (actualmente {client.Images.Count}).");
        if (client.Images.Count > ImageStorage.MaxImages)
            errors.Add($"El máximo es de {ImageStorage.MaxImages} imágenes.");
        if (client.Cta.PrimaryAction == "whatsapp" && string.IsNullOrWhiteSpace(client.WhatsApp))
            errors.Add("El botón principal usa WhatsApp pero no se capturó el número.");
        foreach (var c in new[] { client.Design.PrimaryColor, client.Design.SecondaryColor, client.Design.AccentColor })
            if (ColorHelper.Normalize(c) == null) errors.Add($"Color inválido: {c}");
        return errors;
    }

    public async Task<GenerationResult> GenerateAsync(ClientSite client)
    {
        var errors = ValidateForGeneration(client);
        if (errors.Count > 0) return new GenerationResult(false, errors);

        var template = _catalog.Get(client.TemplateId);
        var html = await RenderHtmlAsync(client, template, OutputMode.Export);

        // Carpeta con el nombre del cliente. Si el nombre cambió, se elimina la anterior.
        var folderName = FolderNameFor(client);
        if (!string.IsNullOrWhiteSpace(client.SiteFolder) && client.SiteFolder != folderName)
            DeleteOutput(client.SiteFolder);
        var folder = Path.Combine(OutputRoot, folderName);
        if (Directory.Exists(folder)) Directory.Delete(folder, true);
        Directory.CreateDirectory(Path.Combine(folder, "assets", "css"));
        Directory.CreateDirectory(Path.Combine(folder, "assets", "js"));
        Directory.CreateDirectory(Path.Combine(folder, "assets", "img"));

        await File.WriteAllTextAsync(Path.Combine(folder, "index.html"), html, new UTF8Encoding(false));

        var web = _env.WebRootPath;
        File.Copy(Path.Combine(web, "lib", "bootstrap", "dist", "css", "bootstrap.min.css"), Path.Combine(folder, "assets", "css", "bootstrap.min.css"));
        File.Copy(Path.Combine(web, "lib", "bootstrap", "dist", "js", "bootstrap.bundle.min.js"), Path.Combine(folder, "assets", "js", "bootstrap.bundle.min.js"));
        File.Copy(Path.Combine(web, "site-assets", "templates.css"), Path.Combine(folder, "assets", "css", "site.css"));
        File.Copy(Path.Combine(web, "site-assets", "site.js"), Path.Combine(folder, "assets", "js", "site.js"));
        if (template.IsKit)
        {
            File.Copy(Path.Combine(web, "site-assets", "kit.css"), Path.Combine(folder, "assets", "css", "kit.css"));
            File.Copy(Path.Combine(web, "site-assets", "kit.js"), Path.Combine(folder, "assets", "js", "kit.js"));
        }
        if (template.IsCinema)
        {
            File.Copy(Path.Combine(web, "site-assets", "cinema.css"), Path.Combine(folder, "assets", "css", "cinema.css"));
            File.Copy(Path.Combine(web, "site-assets", "cinema.js"), Path.Combine(folder, "assets", "js", "cinema.js"));
        }

        var uploads = _images.FolderFor(client.Id);
        foreach (var img in client.Images)
        {
            var src = Path.Combine(uploads, img.FileName);
            if (File.Exists(src)) File.Copy(src, Path.Combine(folder, "assets", "img", img.FileName), true);
        }

        await File.WriteAllTextAsync(Path.Combine(folder, "LEEME.txt"), BuildReadme(client, template), new UTF8Encoding(false));

        client.SiteFolder = folderName;
        client.GeneratedAt = DateTime.Now;

        // Copia editable de la información: permite volver a abrir el sitio en el generador.
        Directory.CreateDirectory(Path.Combine(folder, ProjectFolderName));
        await File.WriteAllTextAsync(Path.Combine(folder, ProjectFolderName, ProjectFileName),
            System.Text.Json.JsonSerializer.Serialize(client, JsonClientRepository.Options), new UTF8Encoding(false));

        var zipPath = Path.Combine(OutputRoot, folderName + ".zip");
        if (File.Exists(zipPath)) File.Delete(zipPath);
        ZipFile.CreateFromDirectory(folder, zipPath, CompressionLevel.Optimal, includeBaseDirectory: false);

        return new GenerationResult(true, Array.Empty<string>(), folder, zipPath);
    }

    public string? ZipPathFor(ClientSite client)
    {
        if (string.IsNullOrWhiteSpace(client.SiteFolder)) return null;
        var zip = Path.Combine(OutputRoot, client.SiteFolder + ".zip");
        return File.Exists(zip) ? zip : null;
    }

    /// <summary>
    /// Nombre de carpeta basado en el nombre del cliente ("robles-asociados"). Si otra
    /// persona ya ocupa ese nombre se agrega un sufijo (-2, -3...).
    /// </summary>
    private string FolderNameFor(ClientSite c)
    {
        var baseName = Slug(c.DisplayBrand);
        if (baseName.Length == 0) baseName = "sitio-" + c.Id;
        for (var i = 1; ; i++)
        {
            var name = i == 1 ? baseName : $"{baseName}-{i}";
            var owner = OwnerOf(name);
            if (owner == null || owner == c.Id) return name;
        }
    }

    /// <summary>Id del cliente dueño de una carpeta generada (null si la carpeta no existe).</summary>
    private string? OwnerOf(string folderName)
    {
        var dir = Path.Combine(OutputRoot, folderName);
        if (!Directory.Exists(dir) && !File.Exists(dir + ".zip")) return null;
        try
        {
            var json = File.ReadAllText(Path.Combine(dir, ProjectFolderName, ProjectFileName));
            return System.Text.Json.JsonSerializer.Deserialize<ClientSite>(json, JsonClientRepository.Options)?.Id ?? "";
        }
        catch { return ""; } // ocupada por algo desconocido: no se sobrescribe
    }

    private void DeleteOutput(string folderName)
    {
        var dir = Path.Combine(OutputRoot, Path.GetFileName(folderName));
        if (Directory.Exists(dir)) Directory.Delete(dir, true);
        if (File.Exists(dir + ".zip")) File.Delete(dir + ".zip");
    }

    /// <summary>Convierte un texto en nombre de archivo seguro: minúsculas, sin acentos, con guiones.</summary>
    public static string Slug(string text)
    {
        var clean = new string(text.ToLowerInvariant().Normalize(NormalizationForm.FormD)
            .Where(ch => ch < 128 && (char.IsLetterOrDigit(ch) || ch == ' ' || ch == '-')).ToArray());
        var slug = string.Join('-', clean.Split(new[] { ' ', '-' }, StringSplitOptions.RemoveEmptyEntries));
        return slug.Length > 60 ? slug[..60].TrimEnd('-') : slug;
    }

    private static string BuildReadme(ClientSite c, TemplateDefinition t) => $"""
        Sitio web generado para: {c.DisplayBrand}
        Plantilla: {t.Id} · {t.Name} ({t.Style})
        Fecha: {DateTime.Now:dd/MM/yyyy HH:mm}

        Contenido
        ---------
        index.html                     Página principal (landing page)
        assets/css/bootstrap.min.css   Bootstrap 5 (local, sin CDN)
        assets/css/site.css            Estilos de las plantillas
        assets/js/                     Bootstrap y scripts del sitio
        assets/img/                    Imágenes del cliente
        proyecto/cliente.json          Datos editables (no se necesita publicarlo)

        Para volver a editar este sitio: en el generador, menú «Sitios generados» →
        «Importar ZIP», o «Editar» si el cliente sigue registrado.

        Publicación
        -----------
        Es un sitio estático: sube el contenido de esta carpeta a cualquier hosting
        (cPanel, Netlify, GitHub Pages, IIS, Apache, Nginx...). También se puede abrir
        index.html directamente en el navegador.

        Las tipografías se cargan desde Google Fonts si hay conexión; sin conexión se
        usan fuentes de respaldo del sistema.
        """;
}
