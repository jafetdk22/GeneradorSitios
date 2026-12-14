using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

/// <summary>Concepto que suma (o ajusta) el precio sugerido.</summary>
public record PriceFactor(string Label, string Detail, int Amount);

/// <summary>Personalización opcional que eleva el valor del proyecto.</summary>
public record PriceUpsell(string Name, string Detail, int Min, int Max, bool Monthly = false);

/// <summary>Precio de venta sugerido (MXN) para una plantilla.</summary>
public record PriceSuggestion(
    int Suggested, int Min, int Max, string Tier, string TierColor,
    IReadOnlyList<PriceFactor> Factors, string Justification, IReadOnlyList<PriceUpsell> Upsells,
    string Delivery)
{
    public static string Mxn(int n) => "$" + n.ToString("N0", System.Globalization.CultureInfo.GetCultureInfo("es-MX"));
    public string Range => $"{Mxn(Min)} – {Mxn(Max)}";
}

/// <summary>
/// Calcula una sugerencia de precio de venta para cualquier plantilla, a partir de su
/// motor (clásica, cinematográfica o funcional), número de secciones, widgets, efectos,
/// dirección de arte y tipo de negocio al que está orientada. No modifica la plantilla.
///
/// Referencia de mercado (México, freelance / estudio pequeño, 2026, sin IVA):
///  landing informativa $3,500–8,000 · landing premium con animación $8,000–15,000 ·
///  sitio con reservas, catálogo o cotizador $9,000–20,000 · experiencia inmersiva 3D $15,000–35,000.
/// </summary>
public static class PriceAdvisor
{
    private const int SectionPrice = 450;

    // Giros de ticket alto: el sitio ayuda a cerrar ventas de mayor valor.
    private static readonly string[] HighTicket =
    {
        "abogad", "notari", "inmobiliari", "bienes raíces", "auto", "agencia de autos", "joyer", "solar", "boda", "hotel",
        "clínica", "clinica", "dental", "ortodonc", "cirug", "arquitect", "constructor", "eventos", "spa", "estética médica",
        "despacho", "consultor", "financ", "seguros", "yate", "concesionari", "mobiliario", "catering"
    };

    // Negocios locales pequeños: precio más accesible para cerrar la venta.
    private static readonly string[] Local =
    {
        "barber", "guarder", "limpieza", "fumigac", "tintorer", "lavander", "papeler", "estudiante", "freelance",
        "tutor", "manicur", "uñas", "taquer", "fonda", "panader", "mudanza", "cerrajer", "plomer"
    };

    public static PriceSuggestion For(TemplateDefinition t)
    {
        var factors = new List<PriceFactor>();
        var blocks = t.Blocks.ToList();
        var content = blocks.Count(b => b.Kind is not ("header" or "footer" or "nav" or "intro"));

        // 1) Base por motor y colección.
        string tier, tierColor;
        if (t.IsKit)
        {
            factors.Add(new("Sitio funcional", "Diseño propio con interfaz interactiva y lógica en JavaScript", 7500));
            tier = "Funcional"; tierColor = "#0e7490";
        }
        else if (t.IsCinema && t.Collection == "negocios")
        {
            factors.Add(new("Experiencia de marca interactiva", "Animación por scroll (GSAP + Lenis) con efectos del giro", 10500));
            tier = "Premium interactivo"; tierColor = "#b45309";
        }
        else if (t.IsCinema)
        {
            factors.Add(new("Experiencia cinematográfica", "Escenas encadenadas, scroll suave y transiciones animadas", 9500));
            tier = "Premium cinematográfico"; tierColor = "#7c2d12";
        }
        else if (t.MadeWithSkills)
        {
            factors.Add(new("Landing de diseño avanzado", "Dirección de arte cuidada, tipografía y microinteracciones", 5500));
            tier = "Profesional+"; tierColor = "#5b21b6";
        }
        else
        {
            factors.Add(new("Landing profesional", "Sitio de una página, adaptable a celular, con formulario de contacto", 4000));
            tier = "Esencial"; tierColor = "#334155";
        }

        // 2) Secciones de contenido (las primeras 5 van incluidas en la base).
        var extra = Math.Max(0, content - 5);
        if (extra > 0)
            factors.Add(new($"{content} secciones", $"{extra} secciones adicionales a las 5 incluidas", extra * SectionPrice));

        // 3) Funcionalidad principal.
        var widget = t.Kit switch
        {
            "booking" => ("Agenda de citas", "Calendario con horarios del negocio y confirmación por WhatsApp", 2800),
            "quote" => ("Cotizador por pasos", "Formulario guiado que calcula y envía la cotización", 3200),
            "catalog" => ("Catálogo con buscador", "Filtros, búsqueda, favoritos y consulta por producto", 3000),
            "events" => ("Paquetes y eventos", "Selector de paquete, fecha e invitados con resumen", 2500),
            "academy" => ("Buscador de cursos e inscripción", "Recomendador de curso y formulario de inscripción", 2500),
            _ => ((string, string, int)?)null,
        };
        if (widget is { } w) factors.Add(new(w.Item1, w.Item2, w.Item3));

        // 4) Efectos especiales.
        if (blocks.Any(b => b.Kind == "hero" && b.Variant is "particles" or "orbit"))
            factors.Add(new("Escena 3D en tiempo real", "Three.js / WebGL en la portada", 3500));
        else if (blocks.Any(b => b.Kind == "hero" && b.Variant is "fizz" or "steam" or "embers" or "petals" or "dust"))
            factors.Add(new("Efecto de partículas", "Animación en canvas propia del giro (burbujas, vapor, chispas…)", 2000));
        if (blocks.Any(b => b.Kind == "intro"))
            factors.Add(new("Intro animada", "Pantalla de entrada con animación", 700));
        if (t.Collection == "funcionales" && blocks.Any(b => b.Variant == t.Id))
            factors.Add(new("Concepto visual exclusivo", "Composición y navegación diseñadas solo para esta plantilla", 1500));
        else if (t.Theme.World is { Length: > 0 } world && world != "none")
            factors.Add(new("Dirección de arte", $"Mundo visual «{world}» que reestiliza todo el sitio", 900));

        // 5) Tipo de negocio.
        var target = string.Join(" ", t.RecommendedFor.Append(t.DemoProfile ?? "")).ToLowerInvariant();
        var subtotal = factors.Sum(f => f.Amount);
        if (HighTicket.Any(target.Contains))
            factors.Add(new("Giro de ticket alto", "El sitio ayuda a vender servicios de mayor valor (+15 %)", (int)(subtotal * .15)));
        else if (Local.Any(target.Contains))
            factors.Add(new("Negocio local", "Precio accesible para cerrar la venta más rápido (−10 %)", -(int)(subtotal * .10)));

        var suggested = Round(factors.Sum(f => f.Amount));
        var min = Round(suggested * .85);
        var max = Round(suggested * 1.3);

        var who = t.RecommendedFor.Count > 0 ? string.Join(", ", t.RecommendedFor.Take(2)).ToLowerInvariant() : "negocios";
        var main = widget is { } ww ? $"incluye {ww.Item1.ToLowerInvariant()}, que reemplaza llamadas y mensajes manuales"
                 : t.IsCinema ? "su animación cinematográfica la coloca en la gama alta del mercado"
                 : "es un sitio informativo listo para publicarse";
        var justification =
            $"Plantilla {tier.ToLowerInvariant()} con {content} secciones de contenido; {main}. " +
            $"Pensada para {who}. El rango baja si el cliente entrega todos sus textos y fotos, " +
            $"y sube con la personalización, el número de revisiones y la urgencia.";

        var delivery = t.IsCinema || t.IsKit ? "5 a 10 días hábiles" : "3 a 5 días hábiles";

        return new PriceSuggestion(suggested, min, max, tier, tierColor, factors, justification, Upsells(t), delivery);
    }

    private static IReadOnlyList<PriceUpsell> Upsells(TemplateDefinition t)
    {
        var list = new List<PriceUpsell>
        {
            new("Publicación con dominio propio", "Compra del dominio, hosting, HTTPS y correo configurados", 1200, 2500),
            new("Textos y SEO local", "Redacción persuasiva, Google Business Profile y Search Console", 1500, 3500),
            new("Fotografía o banco de imágenes", "Sesión corta o selección de imágenes con licencia", 1500, 5000),
        };
        switch (t.Kit)
        {
            case "booking":
                list.Add(new("Agenda conectada", "Calendly, Google Calendar o recordatorios automáticos", 2000, 4500)); break;
            case "catalog":
                list.Add(new("Pagos en línea", "Botones de pago con Mercado Pago, Stripe o PayPal", 3000, 6000));
                list.Add(new("Carga de productos", "Alta de inventario por cada 20 productos", 800, 1500)); break;
            case "quote":
                list.Add(new("Cotizaciones a hoja de cálculo", "Cada solicitud llega a Google Sheets y al correo", 1500, 3000)); break;
            case "events":
                list.Add(new("Anticipos en línea", "Cobro de apartado con liga de pago", 2500, 5000)); break;
            case "academy":
                list.Add(new("Inscripciones con pago", "Formulario de inscripción con cobro y lista de alumnos", 2500, 5500)); break;
        }
        if (t.IsCinema)
            list.Add(new("Escena o animación extra", "Sección cinematográfica adicional a la medida", 2500, 6000));
        list.Add(new("Página adicional", "Aviso de privacidad, blog o página de servicio", 900, 1800));
        list.Add(new("Versión en inglés", "Traducción y selector de idioma", 2000, 4000));
        list.Add(new("Mantenimiento mensual", "Cambios menores, respaldos y revisión del sitio", 350, 900, Monthly: true));
        return list;
    }

    private static int Round(double n) => (int)(Math.Round(n / 500.0) * 500);
}
