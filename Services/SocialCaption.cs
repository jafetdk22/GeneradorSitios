using System.Globalization;
using System.Text;
using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

/// <summary>
/// Redacta el texto para redes sociales (Instagram, Facebook) de una plantilla:
/// para quién es perfecta, qué incluye, llamada a la acción y hashtags.
/// Con un cliente, el texto habla de su sitio en lugar de la plantilla.
/// </summary>
public static class SocialCaption
{
    private static readonly Dictionary<string, (string Hook, string Feel)> Styles = new()
    {
        ["Clásico"] = ("Un diseño atemporal que inspira confianza desde el primer vistazo.", "transmite tradición, seriedad y trayectoria"),
        ["Corporativo"] = ("Tu firma merece una presencia digital a la altura de su reputación.", "proyecta solidez, orden y profesionalismo"),
        ["Creativo"] = ("Destaca entre la competencia con un sitio que no pasa desapercibido.", "comunica personalidad, frescura y cercanía"),
        ["Editorial"] = ("Cuenta tu historia profesional como en una revista.", "pone tus textos y tu experiencia en primer plano"),
        ["Ejecutivo"] = ("Directo al punto: un sitio pensado para quien valora su tiempo.", "refleja liderazgo, claridad y resultados"),
        ["Elegante"] = ("Distinción en cada detalle de tu sitio web.", "transmite exclusividad, cuidado y buen gusto"),
        ["Institucional"] = ("Una imagen formal y confiable para tu organización.", "inspira credibilidad, orden y compromiso"),
        ["Minimalista"] = ("Menos es más: tu información, clara y sin distracciones.", "deja respirar el contenido y facilita la lectura"),
        ["Moderno"] = ("Un sitio actual, ágil y con la energía de tu marca.", "se siente fresco, dinámico y al día"),
        ["Premium"] = ("Lleva tu marca personal al siguiente nivel.", "proyecta alto valor, exclusividad y confianza"),
        ["Profesional"] = ("Todo lo que tus clientes necesitan saber de ti, en un solo lugar.", "equilibra cercanía y profesionalismo"),
        ["Tecnológico"] = ("Innovación desde la primera impresión.", "comunica vanguardia, precisión y eficiencia"),
    };

    private static readonly Dictionary<string, string> Blocks = new()
    {
        ["about"] = "Sección de perfil para presentarte y generar confianza",
        ["services"] = "Servicios explicados de forma clara",
        ["skills"] = "Especialidades y fortalezas destacadas",
        ["experience"] = "Trayectoria y experiencia profesional",
        ["gallery"] = "Galería de fotos de tu espacio y tu trabajo",
        ["cta"] = "Llamadas a la acción para agendar citas",
        ["contact"] = "Datos de contacto, horarios y mapa",
    };

    public static string For(TemplateDefinition t, ClientSite? client = null)
    {
        var (hook, feel) = Styles.TryGetValue(t.Style, out var s)
            ? s
            : ("Tu sitio web profesional, listo para recibir clientes.", "se adapta a tu marca");
        var forWhom = JoinNatural(t.RecommendedFor.Select(r => r.ToLower(CultureInfo.GetCultureInfo("es-MX"))));
        var sb = new StringBuilder();

        if (client != null)
        {
            sb.AppendLine($"✨ {client.DisplayBrand} estrena sitio web.");
            sb.AppendLine();
            if (!string.IsNullOrWhiteSpace(client.Tagline)) sb.AppendLine(client.Tagline!.Trim()).AppendLine();
            sb.AppendLine($"Un diseño {t.Style.ToLower()} que {feel}, pensado para que conozcas nuestros servicios y nos contactes en un clic.");
        }
        else
        {
            sb.AppendLine($"✨ {hook}");
            sb.AppendLine();
            sb.AppendLine($"Plantilla «{t.Name}» · estilo {t.Style}. Un diseño que {feel}.");
            sb.AppendLine();
            sb.AppendLine($"🎯 Perfecta para: {forWhom}" + (t.RecommendedFor.Count > 0 ? ", y para todo profesional que quiera verse confiable en internet." : "."));
        }

        sb.AppendLine();
        sb.AppendLine("✅ Incluye:");
        var kinds = t.Blocks.Select(b => b.Kind).Distinct().Where(Blocks.ContainsKey).Take(5);
        foreach (var k in kinds) sb.AppendLine($"• {Blocks[k]}");
        sb.AppendLine("• Botón de WhatsApp siempre visible");
        sb.AppendLine("• Se ve perfecto en celular, tableta y computadora");
        sb.AppendLine();

        if (client != null)
        {
            var contact = new[] { client.Phone, client.Email }.Where(x => !string.IsNullOrWhiteSpace(x)).ToList();
            sb.AppendLine("📲 Visítanos y agenda tu cita" + (contact.Count > 0 ? $": {string.Join(" · ", contact)}" : "."));
        }
        else
        {
            sb.AppendLine("📲 ¿Quieres tu sitio con este diseño? Escríbenos por mensaje directo y lo personalizamos con tu información, colores y fotos.");
        }

        sb.AppendLine();
        var tags = new List<string> { "#SitioWeb", "#PaginaWeb", "#DiseñoWeb", "#MarcaPersonal", "#" + Tag(t.Style) };
        tags.AddRange(t.RecommendedFor.Select(Tag).Where(x => x.Length > 0).Select(x => "#" + x));
        if (client != null && !string.IsNullOrWhiteSpace(client.City)) tags.Add("#" + Tag(client.City!));
        sb.Append(string.Join(" ", tags.Distinct(StringComparer.OrdinalIgnoreCase)));
        return sb.ToString();
    }

    private static string JoinNatural(IEnumerable<string> items)
    {
        var list = items.ToList();
        return list.Count switch
        {
            0 => "profesionales independientes",
            1 => list[0],
            _ => string.Join(", ", list.Take(list.Count - 1)) + " y " + list[^1]
        };
    }

    /// <summary>Convierte un texto en hashtag: sin espacios ni signos, cada palabra con mayúscula.</summary>
    private static string Tag(string text)
    {
        var sb = new StringBuilder();
        foreach (var word in text.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var clean = new string(word.Where(char.IsLetterOrDigit).ToArray());
            if (clean.Length > 0) sb.Append(char.ToUpper(clean[0])).Append(clean[1..]);
        }
        return sb.ToString();
    }
}
