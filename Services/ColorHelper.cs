using System.Globalization;
using System.Text.RegularExpressions;

namespace GeneradorSitios.Services;

/// <summary>
/// Utilidades de color: acepta HEX (#abc, #aabbcc) o RGB ("rgb(1,2,3)" o "1,2,3"),
/// normaliza a HEX de 6 dígitos y calcula tonos y color de texto con buen contraste.
/// </summary>
public static partial class ColorHelper
{
    [GeneratedRegex(@"^\s*(?:rgba?\s*\()?\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[, /]\s*[\d.]+\s*)?\)?\s*$", RegexOptions.IgnoreCase)]
    private static partial Regex RgbRegex();

    [GeneratedRegex(@"^\s*#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\s*$")]
    private static partial Regex HexRegex();

    /// <summary>Convierte cualquier formato admitido a "#rrggbb" en minúsculas, o null si no es válido.</summary>
    public static string? Normalize(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return null;

        var hex = HexRegex().Match(input);
        if (hex.Success)
        {
            var h = hex.Groups[1].Value;
            if (h.Length == 3) h = string.Concat(h.Select(c => $"{c}{c}"));
            return "#" + h.ToLowerInvariant();
        }

        var rgb = RgbRegex().Match(input);
        if (rgb.Success)
        {
            var parts = new[] { rgb.Groups[1].Value, rgb.Groups[2].Value, rgb.Groups[3].Value }
                .Select(int.Parse).ToArray();
            if (parts.Any(p => p > 255)) return null;
            return $"#{parts[0]:x2}{parts[1]:x2}{parts[2]:x2}";
        }

        return null;
    }

    public static (int R, int G, int B) ToRgb(string hex)
    {
        var h = (Normalize(hex) ?? "#000000")[1..];
        return (int.Parse(h[..2], NumberStyles.HexNumber),
                int.Parse(h[2..4], NumberStyles.HexNumber),
                int.Parse(h[4..6], NumberStyles.HexNumber));
    }

    public static string ToRgbTriplet(string hex)
    {
        var (r, g, b) = ToRgb(hex);
        return $"{r},{g},{b}";
    }

    public static string ToRgbString(string hex)
    {
        var (r, g, b) = ToRgb(hex);
        return $"rgb({r}, {g}, {b})";
    }

    /// <summary>Aclara (amount &gt; 0) u oscurece (amount &lt; 0) un color. amount en [-1, 1].</summary>
    public static string Shade(string hex, double amount)
    {
        var (r, g, b) = ToRgb(hex);
        int Mix(int c) => amount >= 0
            ? (int)Math.Round(c + (255 - c) * amount)
            : (int)Math.Round(c * (1 + amount));
        return $"#{Math.Clamp(Mix(r), 0, 255):x2}{Math.Clamp(Mix(g), 0, 255):x2}{Math.Clamp(Mix(b), 0, 255):x2}";
    }

    /// <summary>Luminancia relativa WCAG.</summary>
    public static double Luminance(string hex)
    {
        var (r, g, b) = ToRgb(hex);
        static double Ch(int c)
        {
            var s = c / 255.0;
            return s <= 0.03928 ? s / 12.92 : Math.Pow((s + 0.055) / 1.055, 2.4);
        }
        return 0.2126 * Ch(r) + 0.7152 * Ch(g) + 0.0722 * Ch(b);
    }

    /// <summary>Relación de contraste WCAG entre dos colores (1 a 21).</summary>
    public static double Contrast(string a, string b)
    {
        var la = Luminance(a);
        var lb = Luminance(b);
        return (Math.Max(la, lb) + 0.05) / (Math.Min(la, lb) + 0.05);
    }

    /// <summary>
    /// Devuelve <paramref name="color"/> si contrasta lo suficiente con <paramref name="background"/>;
    /// si no, una versión oscurecida/aclarada o el texto de contraste.
    /// </summary>
    public static string Readable(string color, string background, double min = 3.0)
    {
        if (Contrast(color, background) >= min) return color;
        var darker = Luminance(background) > 0.4;
        for (var step = 0.15; step <= 0.9; step += 0.15)
        {
            var c = Shade(color, darker ? -step : step);
            if (Contrast(c, background) >= min) return c;
        }
        return ContrastText(background);
    }

    /// <summary>Devuelve un color de texto (casi blanco o casi negro) legible sobre el color dado.</summary>
    public static string ContrastText(string hex)
    {
        var l = Luminance(hex);
        var contrastWhite = 1.05 / (l + 0.05);
        var contrastDark = (l + 0.05) / 0.0625; // texto #1a1a1a aprox.
        return contrastWhite >= contrastDark ? "#ffffff" : "#16181d";
    }
}
