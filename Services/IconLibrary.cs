namespace GeneradorSitios.Services;

/// <summary>
/// Biblioteca de íconos SVG en línea (trazo de 24×24). Se incrustan en el HTML,
/// por lo que el sitio generado no depende de fuentes de íconos externas.
/// </summary>
public static class IconLibrary
{
    private static readonly Dictionary<string, (string Label, string Body)> Icons = new()
    {
        ["briefcase"] = ("Maletín", "<rect x='3' y='7' width='18' height='13' rx='2'/><path d='M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'/><path d='M3 13h18'/>"),
        ["scale"] = ("Balanza (legal)", "<path d='M12 3v18'/><path d='M7 21h10'/><path d='M5 7h14'/><path d='M5 7l-3 7a3 3 0 0 0 6 0z'/><path d='M19 7l-3 7a3 3 0 0 0 6 0z'/>"),
        ["gavel"] = ("Mazo", "<path d='M14 4l6 6'/><path d='M11 7l6 6'/><path d='M12.5 5.5l-5 5'/><path d='M17.5 10.5l-5 5'/><path d='M10 13l-7 7'/><path d='M13 21h8'/>"),
        ["calculator"] = ("Calculadora", "<rect x='5' y='2' width='14' height='20' rx='2'/><path d='M8 6h8'/><path d='M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4'/>"),
        ["chart"] = ("Gráfica", "<path d='M3 3v18h18'/><path d='M7 15l4-4 3 3 5-6'/>"),
        ["pie"] = ("Gráfica circular", "<path d='M21 12A9 9 0 1 1 12 3v9z'/><path d='M15 3.5A9 9 0 0 1 20.5 9H15z'/>"),
        ["heart"] = ("Corazón / salud", "<path d='M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z'/><path d='M3 12h4l2-3 3 6 2-3h7'/>"),
        ["stethoscope"] = ("Estetoscopio", "<path d='M5 3v6a5 5 0 0 0 10 0V3'/><path d='M10 14v2a5 5 0 0 0 10 0v-2'/><circle cx='20' cy='12' r='2'/>"),
        ["tooth"] = ("Diente", "<path d='M12 5c-2-2-6-2-7 1-1 4 1 6 1.5 9 .4 3 1 6 2.5 6s1.5-4 3-4 1.5 4 3 4 2.1-3 2.5-6c.5-3 2.5-5 1.5-9-1-3-5-3-7-1z'/>"),
        ["shield"] = ("Escudo", "<path d='M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'/><path d='M9 12l2 2 4-4'/>"),
        ["users"] = ("Personas", "<circle cx='9' cy='8' r='3.5'/><path d='M2 20a7 7 0 0 1 14 0'/><circle cx='17' cy='9' r='2.5'/><path d='M17 14a5 5 0 0 1 5 5'/>"),
        ["user"] = ("Persona", "<circle cx='12' cy='8' r='4'/><path d='M4 21a8 8 0 0 1 16 0'/>"),
        ["file"] = ("Documento", "<path d='M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z'/><path d='M14 3v6h6'/><path d='M8 13h8M8 17h5'/>"),
        ["contract"] = ("Contrato / firma", "<path d='M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z'/><path d='M14 3v6h6'/><path d='M7 17c1.5-2 2.5-2 3 0s1.5 1 2.5-.5'/>"),
        ["clock"] = ("Reloj", "<circle cx='12' cy='12' r='9'/><path d='M12 7v5l3 2'/>"),
        ["calendar"] = ("Calendario", "<rect x='3' y='5' width='18' height='16' rx='2'/><path d='M3 10h18M8 3v4M16 3v4'/>"),
        ["star"] = ("Estrella", "<path d='M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z'/>"),
        ["award"] = ("Reconocimiento", "<circle cx='12' cy='9' r='6'/><path d='M8.5 14L7 22l5-3 5 3-1.5-8'/>"),
        ["lightbulb"] = ("Idea", "<path d='M9 18h6M10 21h4'/><path d='M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z'/>"),
        ["globe"] = ("Global", "<circle cx='12' cy='12' r='9'/><path d='M3 12h18'/><path d='M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18'/>"),
        ["building"] = ("Empresa", "<rect x='4' y='3' width='16' height='18' rx='1'/><path d='M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01'/><path d='M10 21v-3h4v3'/>"),
        ["home"] = ("Inmueble", "<path d='M3 11l9-8 9 8'/><path d='M5 10v10h14V10'/><path d='M10 20v-6h4v6'/>"),
        ["target"] = ("Objetivo", "<circle cx='12' cy='12' r='9'/><circle cx='12' cy='12' r='5'/><circle cx='12' cy='12' r='1'/>"),
        ["handshake"] = ("Acuerdo", "<path d='M2 12l4-4 4 2 3-3 4 1 5 4'/><path d='M6 8v6l5 5c1 1 2 1 3 0l5-5'/><path d='M11 14l2 2'/>"),
        ["laptop"] = ("Tecnología", "<rect x='4' y='4' width='16' height='11' rx='1.5'/><path d='M2 19h20'/>"),
        ["code"] = ("Código", "<path d='M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'/>"),
        ["leaf"] = ("Bienestar", "<path d='M5 19c0-9 6-14 15-15-1 9-6 15-15 15z'/><path d='M5 19c3-4 6-7 10-9'/>"),
        ["brain"] = ("Psicología", "<path d='M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1z'/><path d='M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1'/>"),
        ["coins"] = ("Finanzas", "<ellipse cx='9' cy='7' rx='6' ry='3'/><path d='M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7'/><path d='M9 17c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.7-2.7-3-6-3'/>"),
        ["check"] = ("Verificado", "<circle cx='12' cy='12' r='9'/><path d='M8 12l3 3 5-6'/>"),
        ["phone"] = ("Teléfono", "<path d='M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z'/>"),
        ["mail"] = ("Correo", "<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3 7l9 6 9-6'/>"),
        ["pin"] = ("Ubicación", "<path d='M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z'/><circle cx='12' cy='9' r='2.5'/>"),
        ["whatsapp"] = ("WhatsApp", "<path d='M4 20l1.3-3.9A8.5 8.5 0 1 1 8 19z'/><path d='M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z'/>"),
        ["arrow"] = ("Flecha", "<path d='M5 12h14M13 6l6 6-6 6'/>"),
        ["quote"] = ("Cita", "<path d='M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6'/>"),
        ["menu"] = ("Menú", "<path d='M4 7h16M4 12h16M4 17h16'/>"),
    };

    /// <summary>Íconos disponibles para los servicios (clave, etiqueta).</summary>
    public static IEnumerable<(string Key, string Label)> Choices =>
        Icons.Where(i => i.Key is not ("arrow" or "menu" or "quote"))
             .Select(i => (i.Key, i.Value.Label));

    public static string Svg(string? key, int size = 24)
    {
        if (key == null || !Icons.TryGetValue(key, out var icon)) icon = Icons["briefcase"];
        return $"<svg class=\"ico\" width=\"{size}\" height=\"{size}\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" " +
               $"stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">{icon.Body}</svg>";
    }

    // ------------------------------------------------------------------
    // Redes sociales: monogramas dentro de un círculo (sin logotipos de terceros)
    // ------------------------------------------------------------------
    private static readonly Dictionary<string, (string Name, string Mark)> Socials = new()
    {
        ["facebook"] = ("Facebook", "f"),
        ["instagram"] = ("Instagram", "ig"),
        ["linkedin"] = ("LinkedIn", "in"),
        ["x"] = ("X / Twitter", "X"),
        ["youtube"] = ("YouTube", "yt"),
        ["tiktok"] = ("TikTok", "tt"),
        ["threads"] = ("Threads", "@"),
        ["website"] = ("Sitio web", "www"),
        ["google"] = ("Google Business", "G"),
        ["doctoralia"] = ("Doctoralia", "Dr"),
    };

    public static IEnumerable<(string Key, string Name)> SocialChoices => Socials.Select(s => (s.Key, s.Value.Name));

    public static string SocialName(string? key) =>
        key != null && Socials.TryGetValue(key, out var s) ? s.Name : (key ?? "Red social");

    public static string SocialSvg(string? key, int size = 18)
    {
        var mark = key != null && Socials.TryGetValue(key, out var s) ? s.Mark : "•";
        var fs = mark.Length switch { 1 => 12, 2 => 9.5, _ => 7.5 };
        return $"<svg class=\"ico-social\" width=\"{size}\" height=\"{size}\" viewBox=\"0 0 24 24\" aria-hidden=\"true\">" +
               "<circle cx=\"12\" cy=\"12\" r=\"11\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\"/>" +
               $"<text x=\"12\" y=\"12\" text-anchor=\"middle\" dominant-baseline=\"central\" font-family=\"Arial, sans-serif\" " +
               $"font-weight=\"700\" font-size=\"{fs.ToString(System.Globalization.CultureInfo.InvariantCulture)}\" fill=\"currentColor\">{mark}</text></svg>";
    }
}
