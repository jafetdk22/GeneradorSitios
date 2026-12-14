using System.Text.Json;
using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

public interface ITemplateCatalog
{
    IReadOnlyList<TemplateDefinition> All { get; }
    TemplateDefinition Get(string? id);
    TemplateDefinition Random(string? excludeId = null);
    IReadOnlyList<string> Styles { get; }
}

/// <summary>
/// Carga las definiciones de plantilla desde todos los archivos <c>Templates/*.json</c>.
/// Cada archivo puede contener un objeto o un arreglo de plantillas, por lo que
/// agregar diseños nuevos solo requiere crear otro archivo JSON (y, si se desea,
/// nuevas vistas parciales de sección). Valida que cada bloque referenciado tenga
/// su vista parcial correspondiente.
/// </summary>
public class TemplateCatalog : ITemplateCatalog
{
    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNameCaseInsensitive = true,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true
    };

    private readonly List<TemplateDefinition> _templates;

    public TemplateCatalog(IWebHostEnvironment env, ILogger<TemplateCatalog> logger)
    {
        var folder = Path.Combine(env.ContentRootPath, "Templates");
        var sectionsRoot = Path.Combine(env.ContentRootPath, "Views", "Site", "Sections");
        _templates = new List<TemplateDefinition>();

        foreach (var file in Directory.EnumerateFiles(folder, "*.json").OrderBy(f => f))
        {
            try
            {
                var json = File.ReadAllText(file).TrimStart();
                var items = json.StartsWith('[')
                    ? JsonSerializer.Deserialize<List<TemplateDefinition>>(json, Options) ?? new()
                    : new List<TemplateDefinition> { JsonSerializer.Deserialize<TemplateDefinition>(json, Options)! };
                _templates.AddRange(items.Where(t => !string.IsNullOrWhiteSpace(t.Id)));
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "No se pudo leer el archivo de plantillas {File}", file);
            }
        }

        // Validación: cada bloque debe tener su vista parcial.
        foreach (var t in _templates)
        foreach (var (kind, variant, _) in t.Blocks)
        {
            var path = Path.Combine(sectionsRoot, kind, variant + ".cshtml");
            if (!File.Exists(path))
                logger.LogWarning("Plantilla {Id}: no existe la sección {Kind}:{Variant} ({Path})", t.Id, kind, variant, path);
        }

        var duplicated = _templates.GroupBy(t => t.Id).Where(g => g.Count() > 1).Select(g => g.Key).ToList();
        if (duplicated.Count > 0) logger.LogWarning("Plantillas con Id duplicado: {Ids}", string.Join(", ", duplicated));

        _templates = _templates.DistinctBy(t => t.Id).ToList();
        logger.LogInformation("Catálogo de plantillas cargado: {Count} plantillas", _templates.Count);
    }

    public IReadOnlyList<TemplateDefinition> All => _templates;

    public IReadOnlyList<string> Styles => _templates.Select(t => t.Style).Distinct().OrderBy(s => s).ToList();

    public TemplateDefinition Get(string? id) =>
        _templates.FirstOrDefault(t => t.Id == id) ?? _templates.First();

    public TemplateDefinition Random(string? excludeId = null)
    {
        var pool = _templates.Where(t => t.Id != excludeId).ToList();
        return pool[System.Random.Shared.Next(pool.Count)];
    }
}
