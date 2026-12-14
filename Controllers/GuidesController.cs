using GeneradorSitios.Models;
using GeneradorSitios.Services;
using Microsoft.AspNetCore.Mvc;

namespace GeneradorSitios.Controllers;

/// <summary>Guías de despliegue: cómo publicar en Internet un sitio generado.</summary>
public class GuidesController : Controller
{
    private readonly ITemplateCatalog _catalog;
    private readonly IClientRepository _repo;

    public GuidesController(ITemplateCatalog catalog, IClientRepository repo)
    {
        _catalog = catalog;
        _repo = repo;
    }

    /// <summary>
    /// Guía paso a paso. Con ?plantilla= muestra notas propias de la plantilla y con ?clientId=
    /// usa la carpeta y el ZIP del sitio generado de ese cliente.
    /// </summary>
    [Route("Guias")]
    [Route("Guides")]
    public IActionResult Index(string? plantilla, string? clientId)
    {
        ClientSite? client = clientId != null ? _repo.Get(clientId) : null;
        TemplateDefinition? template = null;
        var tid = plantilla ?? client?.TemplateId;
        if (!string.IsNullOrWhiteSpace(tid)) template = _catalog.All.FirstOrDefault(t => t.Id == tid);
        ViewBag.Client = client;
        ViewBag.Template = template;
        return View();
    }
}
