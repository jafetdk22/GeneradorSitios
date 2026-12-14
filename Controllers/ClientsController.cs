using GeneradorSitios.Models;
using GeneradorSitios.Services;
using Microsoft.AspNetCore.Mvc;

namespace GeneradorSitios.Controllers;

/// <summary>
/// Administración de clientes: alta, edición, imágenes, vista previa,
/// generación y descarga del sitio.
/// </summary>
public class ClientsController : Controller
{
    private readonly IClientRepository _repo;
    private readonly ITemplateCatalog _catalog;
    private readonly IImageStorage _images;
    private readonly ISiteGenerator _generator;

    public ClientsController(IClientRepository repo, ITemplateCatalog catalog, IImageStorage images, ISiteGenerator generator)
    {
        _repo = repo;
        _catalog = catalog;
        _images = images;
        _generator = generator;
    }

    // ------------------------------------------------------------------
    // Listado y alta
    // ------------------------------------------------------------------
    public IActionResult Index()
    {
        ViewBag.Catalog = _catalog;
        return View(_repo.GetAll());
    }

    /// <summary>Formulario vacío o precargado con un perfil de ejemplo (?demo=abogado|contador|medico|consultor).</summary>
    public IActionResult Create(string? demo, string? template)
    {
        var client = demo != null ? DemoData.Create(demo) : new ClientSite();
        client.Id = new ClientSite().Id;
        client.Images = new(); // las fotos de ejemplo no se copian al cliente nuevo
        if (demo == null)
        {
            client.Services.Add(new ServiceItem());
            client.Hours.Add(new OpeningHour { Days = "Lunes a viernes", Time = "9:00 – 18:00" });
        }
        if (template != null) client.TemplateId = _catalog.Get(template).Id;
        ViewBag.IsNew = true;
        return EditView(client);
    }

    public IActionResult Edit(string id, string? tab)
    {
        var client = _repo.Get(id);
        if (client == null) return NotFound();
        ViewBag.Tab = tab;
        return EditView(client);
    }

    private IActionResult EditView(ClientSite client)
    {
        ViewBag.Catalog = _catalog;
        ViewBag.Template = _catalog.Get(client.TemplateId);
        ViewBag.Exists = _repo.Get(client.Id) != null;
        return View("Edit", client);
    }

    /// <summary>Guarda el formulario. Si <paramref name="generate"/> es verdadero, genera el sitio después de guardar.</summary>
    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Save(ClientSite model, bool generate = false, string? tab = null)
    {
        NormalizeAndValidateColors(model);
        CleanLists(model);

        var existing = _repo.Get(model.Id);
        if (!ModelState.IsValid)
        {
            if (existing != null)
            {
                model.Images = existing.Images;
                model.SiteFolder = existing.SiteFolder;
                model.GeneratedAt = existing.GeneratedAt;
            }
            ViewBag.Tab = tab;
            ViewBag.IsNew = existing == null;
            TempData["Error"] = "Revisa los campos marcados en rojo.";
            return EditView(model);
        }

        // Datos que no viajan en el formulario principal.
        if (existing != null)
        {
            model.Images = existing.Images;
            model.CreatedAt = existing.CreatedAt;
            model.SiteFolder = existing.SiteFolder;
            model.GeneratedAt = existing.GeneratedAt;
        }
        model.TemplateId = _catalog.Get(model.TemplateId).Id;
        _repo.Save(model);

        if (generate) return await Generate(model.Id);

        TempData["Ok"] = "Información guardada correctamente.";
        return RedirectToAction(nameof(Edit), new { id = model.Id, tab });
    }

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Delete(string id)
    {
        _repo.Delete(id);
        _images.DeleteAll(id);
        TempData["Ok"] = "Cliente eliminado.";
        return RedirectToAction(nameof(Index));
    }

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Duplicate(string id)
    {
        var src = _repo.Get(id);
        if (src == null) return NotFound();
        var copy = System.Text.Json.JsonSerializer.Deserialize<ClientSite>(System.Text.Json.JsonSerializer.Serialize(src))!;
        copy.Id = new ClientSite().Id;
        copy.Name += " (copia)";
        copy.CreatedAt = DateTime.Now;
        copy.SiteFolder = null;
        copy.GeneratedAt = null;
        // Copia física de las imágenes.
        var from = _images.FolderFor(src.Id);
        var to = _images.FolderFor(copy.Id);
        foreach (var img in copy.Images)
        {
            var file = Path.Combine(from, img.FileName);
            if (System.IO.File.Exists(file)) System.IO.File.Copy(file, Path.Combine(to, img.FileName), true);
        }
        _repo.Save(copy);
        TempData["Ok"] = "Cliente duplicado. Ahora puedes cambiar datos, colores o plantilla.";
        return RedirectToAction(nameof(Edit), new { id = copy.Id });
    }

    /// <summary>Cambia la plantilla de un cliente existente sin alterar el resto de su información.</summary>
    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult UseTemplate(string id, string templateId)
    {
        var client = _repo.Get(id);
        if (client == null) return NotFound();
        client.TemplateId = templateId == "random" ? _catalog.Random(client.TemplateId).Id : _catalog.Get(templateId).Id;
        _repo.Save(client);
        TempData["Ok"] = $"Plantilla aplicada: {_catalog.Get(client.TemplateId).Name}.";
        return RedirectToAction(nameof(Edit), new { id, tab = "design" });
    }

    // ------------------------------------------------------------------
    // Vista previa
    // ------------------------------------------------------------------
    /// <summary>Vista previa del cliente guardado (opcionalmente con otra plantilla).</summary>
    public async Task<IActionResult> Preview(string id, string? template)
    {
        var client = _repo.Get(id);
        if (client == null) return NotFound();
        var html = await _generator.RenderHtmlAsync(client, _catalog.Get(template ?? client.TemplateId), OutputMode.Preview);
        return Content(html, "text/html; charset=utf-8");
    }

    /// <summary>Vista previa en vivo a partir de los datos del formulario (sin guardar).</summary>
    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> LivePreview(ClientSite model)
    {
        NormalizeAndValidateColors(model);
        CleanLists(model);
        var stored = _repo.Get(model.Id);
        model.Images = stored?.Images ?? new();
        if (ColorHelper.Normalize(model.Design.PrimaryColor) == null) model.Design.PrimaryColor = "#14304f";
        if (ColorHelper.Normalize(model.Design.SecondaryColor) == null) model.Design.SecondaryColor = "#eef1f5";
        if (ColorHelper.Normalize(model.Design.AccentColor) == null) model.Design.AccentColor = "#c9a24b";
        if (string.IsNullOrWhiteSpace(model.Name)) model.Name = "Nombre del profesionista";
        if (string.IsNullOrWhiteSpace(model.Profession)) model.Profession = "Profesión o especialidad";
        if (string.IsNullOrWhiteSpace(model.Description)) model.Description = "Descripción profesional.";
        var html = await _generator.RenderHtmlAsync(model, _catalog.Get(model.TemplateId), OutputMode.Preview);
        return Content(html, "text/html; charset=utf-8");
    }

    // ------------------------------------------------------------------
    // Generación y descarga
    // ------------------------------------------------------------------
    public async Task<IActionResult> Generate(string id)
    {
        var client = _repo.Get(id);
        if (client == null) return NotFound();
        var result = await _generator.GenerateAsync(client);
        if (result.Success) _repo.Save(client); // guarda la carpeta y la fecha de generación
        ViewBag.Template = _catalog.Get(client.TemplateId);
        ViewBag.Result = result;
        return View("Generated", client);
    }

    // ------------------------------------------------------------------
    // Video promocional para redes sociales
    // ------------------------------------------------------------------
    /// <summary>
    /// Estudio de video con los datos del cliente (y el estilo de su plantilla u otra elegida).
    /// La grabación se hace en el navegador como MP4/WebM.
    /// </summary>
    public IActionResult Video(string id, string? template)
    {
        var client = _repo.Get(id);
        if (client == null) return NotFound();
        var tpl = _catalog.Get(template ?? client.TemplateId);
        var (json, fonts) = VideoStudio.BuildData(client, tpl, _images.UploadsUrl(client.Id));

        var model = new VideoPageModel
        {
            Client = client,
            Template = tpl,
            Templates = _catalog.All,
            DataJson = json,
            FontsUrl = fonts,
            BackUrl = Url.Action(nameof(Edit), new { id })!,
            BackText = "← Volver a edición",
            SiteUrl = Url.Action(nameof(Preview), new { id, template = tpl.Id }),
            TemplateUrlPattern = Url.Action(nameof(Video), new { id, template = "__T__" })!,
            Sources = VideoStudio.Sources(tpl.Id, null, client.Id, _repo.GetAll(),
                demo => Url.Action("Video", "Templates", new { id = tpl.Id, demo })!,
                cid => Url.Action(nameof(Video), new { id = cid, template = tpl.Id })!),
        };
        return View("~/Views/Shared/VideoStudio.cshtml", model);
    }

    public IActionResult Download(string id)
    {
        var client = _repo.Get(id);
        if (client == null) return NotFound();
        var zip = _generator.ZipPathFor(client);
        if (zip == null)
        {
            TempData["Error"] = "Primero genera el sitio.";
            return RedirectToAction(nameof(Edit), new { id });
        }
        return PhysicalFile(zip, "application/zip", Path.GetFileName(zip));
    }

    // ------------------------------------------------------------------
    // Imágenes (AJAX: no se pierde lo capturado en el formulario)
    // ------------------------------------------------------------------
    public IActionResult Images(string id)
    {
        var client = _repo.Get(id);
        if (client == null) return NotFound();
        return PartialView("_Images", client);
    }

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> UploadImages(string id, List<IFormFile> files, ImageRole role)
    {
        var client = _repo.Get(id);
        if (client == null) return NotFound("Guarda el cliente antes de cargar imágenes.");
        var errors = new List<string>();
        foreach (var file in files)
        {
            if (client.Images.Count >= ImageStorage.MaxImages)
            {
                errors.Add($"Se alcanzó el máximo de {ImageStorage.MaxImages} imágenes.");
                break;
            }
            var error = _images.Validate(file);
            if (error != null) { errors.Add($"{file.FileName}: {error}"); continue; }
            var img = await _images.SaveAsync(id, file, role);
            img.Order = client.Images.Count == 0 ? 0 : client.Images.Max(i => i.Order) + 1;
            client.Images.Add(img);
        }
        _repo.Save(client);
        ViewBag.Errors = errors;
        return PartialView("_Images", client);
    }

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> ReplaceImage(string id, string imageId, IFormFile file)
    {
        var client = _repo.Get(id);
        var img = client?.Images.FirstOrDefault(i => i.Id == imageId);
        if (client == null || img == null) return NotFound();
        var error = _images.Validate(file);
        if (error == null)
        {
            await _images.ReplaceAsync(id, img, file);
            _repo.Save(client);
        }
        ViewBag.Errors = error == null ? new List<string>() : new List<string> { error };
        return PartialView("_Images", client);
    }

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult UpdateImage(string id, string imageId, ImageRole role, string? caption, int? move)
    {
        var client = _repo.Get(id);
        var img = client?.Images.FirstOrDefault(i => i.Id == imageId);
        if (client == null || img == null) return NotFound();
        img.Role = role;
        img.Caption = caption?.Trim();
        if (move is -1 or 1)
        {
            var ordered = client.Images.OrderBy(i => i.Order).ToList();
            var idx = ordered.IndexOf(img);
            var swap = idx + move.Value;
            if (swap >= 0 && swap < ordered.Count)
            {
                (ordered[idx], ordered[swap]) = (ordered[swap], ordered[idx]);
                for (var i = 0; i < ordered.Count; i++) ordered[i].Order = i;
            }
        }
        _repo.Save(client);
        return PartialView("_Images", client);
    }

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult DeleteImage(string id, string imageId)
    {
        var client = _repo.Get(id);
        var img = client?.Images.FirstOrDefault(i => i.Id == imageId);
        if (client == null || img == null) return NotFound();
        _images.Delete(id, img);
        client.Images.Remove(img);
        _repo.Save(client);
        return PartialView("_Images", client);
    }

    public IActionResult Error() => Problem("Ocurrió un error inesperado.");

    // ------------------------------------------------------------------
    // Utilidades
    // ------------------------------------------------------------------

    /// <summary>Acepta colores HEX o RGB y los normaliza a HEX antes de validar.</summary>
    private void NormalizeAndValidateColors(ClientSite model)
    {
        var d = model.Design;
        (string Key, string Value, Action<string> Set)[] colors =
        {
            ("Design.PrimaryColor", d.PrimaryColor, v => d.PrimaryColor = v),
            ("Design.SecondaryColor", d.SecondaryColor, v => d.SecondaryColor = v),
            ("Design.AccentColor", d.AccentColor, v => d.AccentColor = v),
        };
        foreach (var (key, value, set) in colors)
        {
            ModelState.Remove(key);
            var hex = ColorHelper.Normalize(value);
            if (hex == null) ModelState.AddModelError(key, "Color inválido. Usa #RRGGBB o rgb(r, g, b).");
            else set(hex);
        }
    }

    /// <summary>Elimina filas vacías de las listas dinámicas antes de validar/guardar.</summary>
    private void CleanLists(ClientSite m)
    {
        void Clean<T>(List<T> list, Func<T, bool> isEmpty, string prefix)
        {
            for (var i = list.Count - 1; i >= 0; i--)
            {
                if (!isEmpty(list[i])) continue;
                list.RemoveAt(i);
            }
            foreach (var key in ModelState.Keys.Where(k => k.StartsWith(prefix + "[")).ToList())
                ModelState.Remove(key);
            for (var i = 0; i < list.Count; i++)
                if (!TryValidateModel(list[i]!, $"{prefix}[{i}]")) { }
        }

        Clean(m.Services, s => string.IsNullOrWhiteSpace(s.Title) && string.IsNullOrWhiteSpace(s.Description), "Services");
        Clean(m.Skills, s => string.IsNullOrWhiteSpace(s.Name), "Skills");
        Clean(m.Experience, e => string.IsNullOrWhiteSpace(e.Role) && string.IsNullOrWhiteSpace(e.Organization), "Experience");
        Clean(m.SocialLinks, s => string.IsNullOrWhiteSpace(s.Url), "SocialLinks");
        Clean(m.Hours, h => string.IsNullOrWhiteSpace(h.Days) && string.IsNullOrWhiteSpace(h.Time), "Hours");
        Clean(m.Footer.LegalLinks, l => string.IsNullOrWhiteSpace(l.Text), "Footer.LegalLinks");
    }
}
