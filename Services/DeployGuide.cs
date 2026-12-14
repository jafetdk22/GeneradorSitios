namespace GeneradorSitios.Services;

/// <summary>Plataforma donde se puede publicar un sitio estático generado.</summary>
public record HostingOption(
    string Id, string Name, string Url, bool Free, string Cost, string BestFor,
    string[] Pros, string[] Cons, string Difficulty, bool Recommended = false);

/// <summary>Lugar donde se compra un dominio.</summary>
public record DomainRegistrar(string Name, string Url, string Com, string Mx, string Note);

/// <summary>Servicio externo que se puede conectar al sitio.</summary>
public record ExternalService(string Name, string Url, string What, string Cost);

/// <summary>
/// Contenido reutilizable de la guía «Publicar mi sitio web». Los costos son aproximados
/// (MXN, noviembre 2026) y pueden cambiar; la guía lo indica al usuario.
/// </summary>
public static class DeployGuide
{
    public const string PricesUpdated = "noviembre de 2026";

    public static readonly IReadOnlyList<HostingOption> Hosting = new[]
    {
        new HostingOption("netlify", "Netlify (Drop)", "https://app.netlify.com/drop", true,
            "Gratis · dominio aparte", "Publicar en 2 minutos arrastrando la carpeta",
            new[] { "Solo arrastras la carpeta del sitio, sin instalar nada", "HTTPS automático y gratuito", "Dirección gratuita tusitio.netlify.app" },
            new[] { "Hay que crear cuenta para que el sitio no se borre", "El plan gratuito tiene un límite mensual de uso (suficiente para un negocio pequeño)" },
            "Muy fácil", Recommended: true),
        new HostingOption("cloudflare", "Cloudflare Pages", "https://pages.cloudflare.com", true,
            "Gratis · dominio a precio de costo", "Sitios con mucho tráfico y dominio comprado en Cloudflare",
            new[] { "Tráfico ilimitado y muy rápido en México", "Puedes comprar el dominio ahí mismo sin sobreprecio", "HTTPS automático" },
            new[] { "El panel tiene más opciones y puede confundir al inicio", "Para usar tu dominio principal conviene que el DNS esté en Cloudflare" },
            "Fácil"),
        new HostingOption("github", "GitHub Pages", "https://pages.github.com", true,
            "Gratis · dominio aparte", "Quien ya usa GitHub o quiere historial de cambios",
            new[] { "Gratis y estable", "Guarda el historial de cada versión del sitio", "HTTPS automático" },
            new[] { "Hay que aprender lo básico de GitHub", "Pensado para sitios no comerciales de bajo tráfico" },
            "Media"),
        new HostingOption("hostinger", "Hostinger", "https://www.hostinger.mx", false,
            "Aprox. $50–$150 MXN/mes (pago anual)", "Quien quiere dominio, correo y hosting en un solo lugar",
            new[] { "Suele incluir el dominio gratis el primer año", "Correos @tunegocio.com incluidos", "Soporte en español 24/7" },
            new[] { "El precio sube al renovar", "Costo mensual aunque el sitio sea pequeño" },
            "Fácil"),
        new HostingOption("neubox", "Neubox", "https://neubox.com", false,
            "Aprox. $70–$200 MXN/mes", "Negocios que prefieren un proveedor mexicano y facturación en México",
            new[] { "Empresa mexicana, factura CFDI", "Soporte local en español", "Vende dominios .mx" },
            new[] { "Panel cPanel más técnico", "Más caro que las opciones gratuitas" },
            "Media"),
    };

    public static readonly IReadOnlyList<DomainRegistrar> Registrars = new[]
    {
        new DomainRegistrar("Cloudflare Registrar", "https://www.cloudflare.com/products/registrar/", "≈ $200–$250 /año", "No vende .mx", "Precio de costo, sin sobreprecio al renovar. Necesita tarjeta."),
        new DomainRegistrar("Namecheap", "https://www.namecheap.com", "≈ $200–$320 /año", "No vende .mx", "Privacidad WHOIS gratis. Panel sencillo, en inglés."),
        new DomainRegistrar("Akky", "https://www.akky.mx", "≈ $350–$450 /año", "≈ $450–$600 /año", "Registrador mexicano oficial del .mx. Acepta OXXO y factura."),
        new DomainRegistrar("Hostinger", "https://www.hostinger.mx", "Gratis el 1.er año con hosting", "≈ $500–$700 /año", "Conveniente si también contratas hosting ahí."),
        new DomainRegistrar("GoDaddy", "https://mx.godaddy.com", "Promo el 1.er año, ≈ $400–$500 al renovar", "≈ $500–$700 /año", "Muy conocido, pero ofrece muchos extras que no necesitas."),
    };

    public static readonly IReadOnlyList<ExternalService> Services = new[]
    {
        new ExternalService("WhatsApp Business", "https://www.whatsapp.com/business", "Los formularios del sitio ya envían el mensaje a WhatsApp. Usa la app Business para respuestas rápidas y horario.", "Gratis"),
        new ExternalService("Formspree", "https://formspree.io", "Recibir los formularios en tu correo sin abrir WhatsApp ni el cliente de correo.", "Gratis hasta 50 envíos/mes"),
        new ExternalService("Web3Forms", "https://web3forms.com", "Alternativa a Formspree: solo pegas una clave en el formulario.", "Gratis hasta 250 envíos/mes"),
        new ExternalService("Google Business Profile", "https://www.google.com/business/", "Que el negocio aparezca en Google Maps con el enlace al sitio.", "Gratis"),
        new ExternalService("Google Search Console", "https://search.google.com/search-console", "Avisar a Google que el sitio existe y ver cómo te encuentran.", "Gratis"),
        new ExternalService("Google Analytics", "https://analytics.google.com", "Saber cuántas personas visitan el sitio y desde dónde.", "Gratis"),
        new ExternalService("Calendly", "https://calendly.com", "Agenda en línea conectada a tu calendario (complementa la agenda del sitio).", "Gratis / desde ≈ $200 MXN/mes"),
        new ExternalService("Mercado Pago", "https://www.mercadopago.com.mx/herramientas-para-vender/link-de-pago", "Liga de pago para cobrar anticipos o productos desde un botón.", "Comisión por venta"),
    };

    /// <summary>Pasos de la guía (ancla, título corto).</summary>
    public static readonly IReadOnlyList<(string Id, string Title)> Steps = new[]
    {
        ("archivos", "Prepara los archivos"),
        ("plataforma", "Elige dónde publicar"),
        ("dominio", "Consigue tu dominio"),
        ("subir", "Sube el sitio"),
        ("conectar", "Conecta el dominio"),
        ("https", "Activa HTTPS (SSL)"),
        ("servicios", "Formularios y servicios"),
        ("verificar", "Verifica que todo funcione"),
    };
}
