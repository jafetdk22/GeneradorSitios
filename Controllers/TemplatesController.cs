using GeneradorSitios.Models;
using GeneradorSitios.Services;
using Microsoft.AspNetCore.Mvc;

namespace GeneradorSitios.Controllers;

/// <summary>Galería de plantillas y vistas previas con datos de ejemplo.</summary>
public class TemplatesController : Controller


{
    private readonly ITemplateCatalog _catalog;
    private readonly ISiteGenerator _generator;
    private readonly IClientRepository _repo;

    private readonly IImageStorage _images;

    public TemplatesController(ITemplateCatalog catalog, ISiteGenerator generator, IClientRepository repo, IImageStorage images)
    {
        _images = images;
        _catalog = catalog;
        _generator = generator;
        _repo = repo;
    }

    /// <summary>Galería. Con ?clientId= permite aplicar la plantilla a un cliente y previsualizar con sus datos.</summary>
    public IActionResult Index(string? clientId, string? style)
    {
        ViewBag.Client = clientId != null ? _repo.Get(clientId) : null;
        ViewBag.Style = style;
        ViewBag.Styles = _catalog.Styles;
        return View(_catalog.All);
    }

    /// <summary>Vista previa de una plantilla con un perfil de ejemplo o con los datos de un cliente.</summary>
    public async Task<IActionResult> Preview(string id, string? demo, string? clientId)
    {
        var template = _catalog.Get(id);
        ClientSite? client = clientId != null ? _repo.Get(clientId) : null;
        if (client == null)
        {
            var index = _catalog.All.ToList().IndexOf(template);
            client = DemoData.Create(DemoData.IsKnown(demo) ? demo!
                : template.DemoProfile ?? DemoData.Professions[Math.Max(index, 0) % DemoData.Professions.Length]);
            if (template.DemoPalette is { } p)
            {
                client.Design.PrimaryColor = p.Primary;
                client.Design.SecondaryColor = p.Secondary;
                client.Design.AccentColor = p.Accent;
            }
        }
        var html = await _generator.RenderHtmlAsync(client, template, OutputMode.Preview);
        return Content(html, "text/html; charset=utf-8");
    }

    /// <summary>
    /// Video promocional de una plantilla con datos de ejemplo (abogado, contador, médico o consultor)
    /// y la paleta de demostración de la plantilla. Desde el estudio se puede cambiar a un cliente real.
    /// </summary>
    public IActionResult Video(string id, string? demo)
    {
        var template = _catalog.Get(id);
        var index = _catalog.All.ToList().IndexOf(template);
        var client = VideoStudio.DemoClient(template, demo, index);
        demo = client.Id.Replace("demo", "");
        var (json, fonts) = VideoStudio.BuildData(client, template, _images.UploadsUrl(client.Id));

        var model = new VideoPageModel
        {
            Client = client,
            Template = template,
            Templates = _catalog.All,
            DataJson = json,
            FontsUrl = fonts,
            IsDemo = true,
            BackUrl = Url.Action(nameof(Index))!,
            BackText = "← Volver a las plantillas",
            SiteUrl = Url.Action(nameof(Preview), new { id = template.Id, demo }),
            TemplateUrlPattern = Url.Action(nameof(Video), new { id = "__T__", demo })!,
            Sources = VideoStudio.Sources(template.Id, demo, null, _repo.GetAll(),
                d => Url.Action(nameof(Video), new { id = template.Id, demo = d })!,
                cid => Url.Action("Video", "Clients", new { id = cid, template = template.Id })!),
        };
        return View("~/Views/Shared/VideoStudio.cshtml", model);
    }

    /// <summary>Devuelve una plantilla aleatoria (JSON) para el botón "Sorpréndeme".</summary>
    public IActionResult Random(string? exclude)
    {
        var t = _catalog.Random(exclude);
        return Json(new { t.Id, t.Name, t.Style });
    }
}
