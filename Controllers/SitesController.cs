using GeneradorSitios.Services;
using Microsoft.AspNetCore.Mvc;

namespace GeneradorSitios.Controllers;

/// <summary>
/// Biblioteca de sitios generados (SitiosGenerados/{nombre-del-cliente}).
/// Permite verlos, descargarlos y volver a editarlos, incluso importando un ZIP.
/// </summary>
public class SitesController : Controller
{
    private readonly ISiteLibrary _library;
    private readonly ITemplateCatalog _catalog;
    private readonly IWebHostEnvironment _env;

    public SitesController(ISiteLibrary library, ITemplateCatalog catalog, IWebHostEnvironment env)
    {
        _library = library;
        _catalog = catalog;
        _env = env;
    }

    public IActionResult Index()
    {
        ViewBag.Catalog = _catalog;
        ViewBag.Root = Path.Combine(_env.ContentRootPath, SiteGenerator.OutputFolderName);
        return View(_library.List());
    }

    /// <summary>Abre un sitio para editarlo. Si su cliente ya no existe, lo reconstruye desde la carpeta.</summary>
    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(string folder)
    {
        var client = await _library.RestoreFromFolderAsync(folder);
        if (client == null)
        {
            TempData["Error"] = "No se encontraron los datos editables de ese sitio.";
            return RedirectToAction(nameof(Index));
        }
        return RedirectToAction("Edit", "Clients", new { id = client.Id });
    }

    [HttpPost, ValidateAntiForgeryToken]
    [RequestSizeLimit(160 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 160 * 1024 * 1024)]
    public async Task<IActionResult> Import(IFormFile zip)
    {
        var (client, error) = await _library.ImportZipAsync(zip);
        if (client == null)
        {
            TempData["Error"] = error;
            return RedirectToAction(nameof(Index));
        }
        TempData["Ok"] = $"Sitio de «{client.DisplayBrand}» importado. Ya puedes editarlo y volver a generarlo.";
        return RedirectToAction("Edit", "Clients", new { id = client.Id });
    }

    public IActionResult Download(string folder)
    {
        var zip = Path.Combine(_env.ContentRootPath, SiteGenerator.OutputFolderName, Path.GetFileName(folder) + ".zip");
        if (!System.IO.File.Exists(zip)) return NotFound();
        return PhysicalFile(zip, "application/zip", Path.GetFileName(zip));
    }
}
