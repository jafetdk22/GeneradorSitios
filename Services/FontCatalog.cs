namespace GeneradorSitios.Services;

/// <summary>
/// Catálogo de tipografías profesionales. Cada fuente define su pila de respaldo
/// (fallback) para que el sitio se vea correcto aun sin conexión a internet.
/// </summary>
public static class FontCatalog
{
    public record FontInfo(string Name, string Category, string Fallback, string Weights, bool IsWebFont = true);

    public static readonly IReadOnlyList<FontInfo> All = new List<FontInfo>
    {
        // Serif (elegantes / clásicas / editoriales)
        new("Playfair Display", "Serif", "Georgia, 'Times New Roman', serif", "400;600;700"),
        new("Cormorant Garamond", "Serif", "Garamond, Georgia, serif", "400;500;600;700"),
        new("Libre Baskerville", "Serif", "Baskerville, Georgia, serif", "400;700"),
        new("Lora", "Serif", "Georgia, serif", "400;500;600;700"),
        new("Merriweather", "Serif", "Georgia, serif", "300;400;700"),
        new("EB Garamond", "Serif", "Garamond, Georgia, serif", "400;500;600;700"),
        new("DM Serif Display", "Serif", "Georgia, serif", "400"),
        new("Fraunces", "Serif", "Georgia, serif", "400;600;700"),
        new("Cinzel", "Serif", "'Trajan Pro', Georgia, serif", "400;600;700"),
        new("Instrument Serif", "Serif", "Georgia, serif", "400"),
        new("Newsreader", "Serif", "Georgia, serif", "400;500;600;700"),
        new("Bodoni Moda", "Serif", "Didot, 'Bodoni MT', Georgia, serif", "400;500;600;700"),
        new("Libre Caslon Text", "Serif", "'Big Caslon', Georgia, serif", "400;700"),
        new("Gloock", "Serif", "Georgia, serif", "400"),
        // Sans (modernas / corporativas / tecnológicas)
        new("Montserrat", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;500;600;700;800"),
        new("Inter", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;500;600;700;800"),
        new("Poppins", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;500;600;700"),
        new("Raleway", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;500;600;700"),
        new("Lato", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;700"),
        new("Open Sans", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;600;700"),
        new("Roboto", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;500;700"),
        new("Source Sans 3", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;600;700"),
        new("Nunito Sans", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;600;700"),
        new("Work Sans", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;500;600;700"),
        new("DM Sans", "Sans", "'Segoe UI', Arial, sans-serif", "400;500;700"),
        new("Manrope", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;600;700;800"),
        new("Josefin Sans", "Sans", "'Century Gothic', Arial, sans-serif", "300;400;600;700"),
        new("Oswald", "Display", "Impact, 'Arial Narrow', sans-serif", "400;500;600;700"),
        new("Space Grotesk", "Sans", "'Segoe UI', Arial, sans-serif", "400;500;700"),
        new("IBM Plex Sans", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;500;600;700"),
        new("Plus Jakarta Sans", "Sans", "'Segoe UI', Arial, sans-serif", "400;500;600;700;800"),
        new("Bricolage Grotesque", "Sans", "'Segoe UI', Arial, sans-serif", "400;500;600;700;800"),
        new("Sora", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;600;700"),
        new("Outfit", "Sans", "'Segoe UI', Arial, sans-serif", "300;400;500;600;700"),
        new("Figtree", "Sans", "'Segoe UI', Arial, sans-serif", "400;500;600;700"),
        new("Hanken Grotesk", "Sans", "'Segoe UI', Arial, sans-serif", "400;500;600;700"),
        new("Syne", "Display", "'Segoe UI', Arial, sans-serif", "400;600;700;800"),
        new("JetBrains Mono", "Mono", "Consolas, 'Courier New', monospace", "400;500;700"),
        // Sistema (100 % sin conexión)
        new("Georgia", "Sistema", "Georgia, serif", "", false),
        new("Segoe UI", "Sistema", "'Segoe UI', system-ui, -apple-system, Roboto, Arial, sans-serif", "", false),
        new("Helvetica", "Sistema", "'Helvetica Neue', Helvetica, Arial, sans-serif", "", false),
    };

    public static FontInfo? Find(string? name) =>
        All.FirstOrDefault(f => string.Equals(f.Name, name, StringComparison.OrdinalIgnoreCase));

    /// <summary>Pila CSS completa (font-family) para la fuente indicada.</summary>
    public static string Stack(string? name)
    {
        var f = Find(name);
        if (f == null) return "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
        return f.IsWebFont ? $"'{f.Name}', {f.Fallback}" : f.Fallback;
    }

    /// <summary>URL de Google Fonts para las fuentes web seleccionadas (null si ambas son del sistema).</summary>
    public static string? GoogleFontsUrl(params string[] names)
    {
        var families = names.Distinct(StringComparer.OrdinalIgnoreCase)
            .Select(Find)
            .Where(f => f is { IsWebFont: true })
            .Select(f => $"family={f!.Name.Replace(' ', '+')}:wght@{f.Weights}")
            .ToList();
        return families.Count == 0 ? null : $"https://fonts.googleapis.com/css2?{string.Join('&', families)}&display=swap";
    }
}
