namespace GeneradorSitios.Models;

/// <summary>
/// Definición declarativa de una plantilla. Se carga desde archivos JSON en la
/// carpeta <c>Templates/</c>; agregar una plantilla nueva consiste en agregar
/// un objeto JSON (no requiere tocar código C#).
///
/// Una plantilla se compone de:
///  - <see cref="Layout"/>: lista ordenada de bloques "tipo:variante" (por ejemplo
///    "header:topbar", "hero:split", "services:zigzag"). Cada bloque corresponde a
///    una vista parcial en <c>Views/Site/Sections/{tipo}/{variante}.cshtml</c>.
///  - <see cref="Theme"/>: tokens visuales (radios, botones, tarjetas, superficies,
///    títulos, densidad, separadores y patrones) que cambian la composición.
///  - <see cref="Fonts"/>: tipografías sugeridas.
/// </summary>
public class TemplateDefinition
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";

    /// <summary>Corporativo, Minimalista, Elegante, Moderno, Ejecutivo, Premium, Clásico, Creativo, Institucional, Tecnológico, Profesional, Editorial.</summary>
    public string Style { get; set; } = "";

    public string Description { get; set; } = "";

    /// <summary>Profesiones para las que la plantilla funciona especialmente bien.</summary>
    public List<string> RecommendedFor { get; set; } = new();

    /// <summary>
    /// Colección a la que pertenece la plantilla ("skills" = diseñadas con las skills de diseño
    /// emil-design-eng, impeccable y design-taste-frontend). Vacío en las plantillas originales.
    /// </summary>
    public string? Collection { get; set; }

    /// <summary>
    /// Motor de render: "classic" (secciones Bootstrap) o "cinema" (experiencia cinematográfica
    /// con GSAP + ScrollTrigger + Lenis y, en algunas escenas, Three.js). Las secciones del motor
    /// cinema viven en <c>Views/Site/Cinema/{tipo}/{variante}.cshtml</c>.
    /// </summary>
    public string Engine { get; set; } = "classic";

    /// <summary>Perfil de ejemplo con el que se previsualiza (p. ej. "bebidas", "cine"). Vacío: se rota entre los profesionales.</summary>
    public string? DemoProfile { get; set; }

    /// <summary>Nombres de sección en el menú y los rótulos (about, services, skills, experience, gallery, contact).</summary>
    public Dictionary<string, string>? Labels { get; set; }

    /// <summary>Títulos de sección propios de la plantilla (mismas claves que <see cref="Labels"/> y "form").</summary>
    public Dictionary<string, string>? Titles { get; set; }

    /// <summary>
    /// Estructura funcional del motor "kit": booking (agenda), catalog (vitrina), quote (cotizador),
    /// events (eventos) o academy (escuela). Cada una tiene su propia composición y widget principal.
    /// </summary>
    public string? Kit { get; set; }

    /// <summary>Opciones de los widgets (tipos de inmueble, frecuencias, preguntas…), por clave.</summary>
    public Dictionary<string, List<string>>? Options { get; set; }

    public bool IsKit => string.Equals(Engine, "kit", StringComparison.OrdinalIgnoreCase);

    public bool IsCinema => string.Equals(Engine, "cinema", StringComparison.OrdinalIgnoreCase);

    public bool MadeWithSkills => string.Equals(Collection, "skills", StringComparison.OrdinalIgnoreCase);

    public List<string> Layout { get; set; } = new();

    public TemplateTheme Theme { get; set; } = new();

    public TemplateFonts Fonts { get; set; } = new();

    /// <summary>Paleta de demostración usada en la galería de plantillas.</summary>
    public TemplatePalette? DemoPalette { get; set; }

    /// <summary>
    /// Bloques parseados en orden. Formato: "tipo:variante" con modificador opcional
    /// "@alt" (fondo secundario) o "@plain" (fondo base); sin modificador se alternan solos.
    /// </summary>
    public IEnumerable<LayoutBlock> Blocks =>
        Layout.Select(raw =>
        {
            var mod = raw.Split('@', 2, StringSplitOptions.TrimEntries);
            var parts = mod[0].Split(':', 2, StringSplitOptions.TrimEntries);
            bool? alt = mod.Length > 1 ? mod[1].Equals("alt", StringComparison.OrdinalIgnoreCase) : null;
            return new LayoutBlock(parts[0].ToLowerInvariant(), parts.Length > 1 ? parts[1].ToLowerInvariant() : "default", alt);
        });

    public string VariantOf(string kind) =>
        Blocks.FirstOrDefault(b => b.Kind == kind)?.Variant ?? "";
}

/// <summary>Bloque de la composición: tipo de sección, variante de diseño y fondo forzado opcional.</summary>
public record LayoutBlock(string Kind, string Variant, bool? Alt);

public class TemplateTheme
{
    /// <summary>Radio de bordes en píxeles.</summary>
    public int Radius { get; set; } = 8;

    /// <summary>solid | pill | outline | sharp | underline | gradient</summary>
    public string Button { get; set; } = "solid";

    /// <summary>shadow | border | flat | glass | accentbar | lifted</summary>
    public string Card { get; set; } = "shadow";

    /// <summary>light | paper | tinted | dark</summary>
    public string Surface { get; set; } = "light";

    /// <summary>normal | upper | rule | eyebrow | italic | numbered</summary>
    public string Heading { get; set; } = "normal";

    /// <summary>compact | normal | airy</summary>
    public string Density { get; set; } = "normal";

    /// <summary>none | wave | slant | line | curve</summary>
    public string Divider { get; set; } = "none";

    /// <summary>none | dots | grid | lines | circles | glow</summary>
    public string Pattern { get; set; } = "none";

    /// <summary>
    /// Mundo visual: dirección de arte completa que reestiliza todas las secciones
    /// (tipografía, botones, tarjetas, imágenes, fondos, menú y pie).
    /// none | brutal | swiss | noir | organic | aurora | magazine | bento | retro
    /// </summary>
    public string World { get; set; } = "none";
}

public class TemplateFonts
{
    public string Heading { get; set; } = "Playfair Display";
    public string Body { get; set; } = "Source Sans 3";
}

public class TemplatePalette
{
    public string Primary { get; set; } = "#14304f";
    public string Secondary { get; set; } = "#eef1f5";
    public string Accent { get; set; } = "#c9a24b";
}
