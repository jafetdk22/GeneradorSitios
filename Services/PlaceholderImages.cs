using System.Net;

namespace GeneradorSitios.Services;

/// <summary>
/// Genera imágenes de marcador (SVG abstractos con la paleta del cliente) cuando
/// aún no se han cargado fotografías. Se incrustan como data URI, así que funcionan
/// sin conexión y también en el sitio exportado.
/// </summary>
public static class PlaceholderImages
{
    public static string DataUri(string label, string c1, string c2, string c3, int seed)
    {
        c1 = ColorHelper.Normalize(c1) ?? "#334155";
        c2 = ColorHelper.Normalize(c2) ?? "#c9a24b";
        c3 = ColorHelper.Normalize(c3) ?? "#e2e8f0";
        var light = ColorHelper.Shade(c1, 0.35);
        var rnd = new Random(seed * 7919);
        var shapes = (seed % 4) switch
        {
            0 => $"<circle cx='{rnd.Next(200, 600)}' cy='{rnd.Next(100, 400)}' r='{rnd.Next(120, 260)}' fill='{c2}' opacity='.35'/>" +
                 $"<circle cx='{rnd.Next(100, 700)}' cy='{rnd.Next(100, 500)}' r='{rnd.Next(60, 160)}' fill='{c3}' opacity='.25'/>",
            1 => $"<path d='M0 {rnd.Next(320, 460)} Q 400 {rnd.Next(150, 350)} 800 {rnd.Next(300, 500)} V600 H0z' fill='{c2}' opacity='.4'/>" +
                 $"<path d='M0 {rnd.Next(420, 520)} Q 400 {rnd.Next(320, 440)} 800 {rnd.Next(420, 540)} V600 H0z' fill='{c3}' opacity='.3'/>",
            2 => $"<rect x='{rnd.Next(80, 300)}' y='{rnd.Next(60, 200)}' width='{rnd.Next(260, 420)}' height='{rnd.Next(220, 340)}' fill='{c3}' opacity='.18' transform='rotate({rnd.Next(-14, 14)} 400 300)'/>" +
                 $"<rect x='{rnd.Next(300, 500)}' y='{rnd.Next(200, 320)}' width='{rnd.Next(160, 280)}' height='{rnd.Next(140, 220)}' fill='{c2}' opacity='.4'/>",
            _ => string.Concat(Enumerable.Range(0, 6).Select(i =>
                     $"<line x1='{i * 160 - 200}' y1='600' x2='{i * 160 + 200}' y2='0' stroke='{c3}' stroke-opacity='.18' stroke-width='{rnd.Next(18, 60)}'/>")) +
                 $"<circle cx='{rnd.Next(500, 700)}' cy='{rnd.Next(100, 250)}' r='70' fill='{c2}' opacity='.5'/>"
        };

        var text = string.IsNullOrWhiteSpace(label)
            ? ""
            : $"<text x='400' y='300' text-anchor='middle' dominant-baseline='central' font-family='Georgia, serif' font-size='170' fill='#ffffff' fill-opacity='.85'>{WebUtility.HtmlEncode(label)}</text>";

        var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 600' preserveAspectRatio='xMidYMid slice'>" +
                  $"<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='{light}'/><stop offset='1' stop-color='{c1}'/></linearGradient></defs>" +
                  $"<rect width='800' height='600' fill='url(#g)'/>{shapes}{text}</svg>";

        return "data:image/svg+xml;charset=utf-8," + Uri.EscapeDataString(svg);
    }
}
