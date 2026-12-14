using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

/// <summary>
/// Perfiles de ejemplo (abogado, contador, médico, consultor) usados para la
/// galería de plantillas y para precargar un cliente nuevo con datos de muestra.
/// </summary>
public static partial class DemoData
{
    public static readonly string[] Professions = { "abogado", "contador", "medico", "consultor" };

    public static ClientSite Create(string profession = "abogado")
    {
        var niche = Niche(profession);
        var c = niche ?? profession switch
        {
            "contador" => Contador(),
            "medico" => Medico(),
            "consultor" => Consultor(),
            _ => Abogado()
        };
        c.Id = "demo" + profession;
        c.Images = DemoPhotos(profession);
        c.Hours = niche != null
            ? new()
            {
                new() { Days = "Lunes a sábado", Time = "9:00 – 22:00" },
                new() { Days = "Domingo", Time = "10:00 – 20:00" },
            }
            : new()
            {
                new() { Days = "Lunes a viernes", Time = "9:00 – 18:00" },
                new() { Days = "Sábado", Time = "10:00 – 14:00" },
            };
        c.SocialLinks = niche != null
            ? new()
            {
                new() { Network = "instagram", Url = "https://www.instagram.com/" },
                new() { Network = "tiktok", Url = "https://www.tiktok.com/" },
                new() { Network = "facebook", Url = "https://www.facebook.com/" },
            }
            : new()
            {
                new() { Network = "linkedin", Url = "https://www.linkedin.com/" },
                new() { Network = "facebook", Url = "https://www.facebook.com/" },
                new() { Network = "instagram", Url = "https://www.instagram.com/" },
            };
        c.Phone ??= "55 1234 5678";
        c.WhatsApp ??= "5215512345678";
        c.Footer.DeveloperName = "Estudio Web Local";
        c.Footer.LegalLinks = new() { new() { Text = "Términos y condiciones", Url = "#" } };
        c.Footer.PrivacyNotice = $"{c.DisplayBrand}, con domicilio en {c.Address}, es responsable del tratamiento de sus datos personales. " +
                                 "Los datos que nos proporcione serán utilizados únicamente para atender sus solicitudes, dar seguimiento a los servicios contratados y mantener comunicación con usted.\n" +
                                 "Usted puede ejercer sus derechos de acceso, rectificación, cancelación u oposición enviando una solicitud al correo de contacto.";
        return c;
    }

    private static ClientSite Abogado() => new()
    {
        Name = "Lic. Mariana Robles Ortega",
        BrandName = "Robles & Asociados",
        Profession = "Abogada corporativa y litigante",
        Tagline = "Defensa legal estratégica con trato cercano",
        Description = "Asesoría jurídica integral para empresas y particulares en materia civil, mercantil y laboral.",
        Biography = "Con más de 15 años de práctica, he acompañado a empresas familiares, emprendedores y particulares en la protección de su patrimonio y la resolución de conflictos.\nMi enfoque combina rigor técnico, comunicación clara y estrategias orientadas a soluciones, privilegiando la negociación sin descuidar la defensa en tribunales.",
        YearsOfExperience = 15,
        Email = "contacto@roblesasociados.mx",
        Address = "Av. Reforma 222, piso 8, Col. Juárez",
        City = "Ciudad de México",
        Services = new()
        {
            new() { Title = "Derecho corporativo", Icon = "building", Description = "Constitución de sociedades, contratos, gobierno corporativo y cumplimiento." },
            new() { Title = "Litigio civil y mercantil", Icon = "gavel", Description = "Representación en juicios, cobranza judicial y medios alternativos." },
            new() { Title = "Derecho laboral", Icon = "users", Description = "Prevención de conflictos, auditorías laborales y defensa patronal." },
            new() { Title = "Contratos", Icon = "contract", Description = "Redacción y revisión de contratos con enfoque preventivo." },
        },
        Skills = new()
        {
            new() { Name = "Litigio", Level = 95 }, new() { Name = "Negociación", Level = 90 },
            new() { Name = "Derecho mercantil", Level = 88 }, new() { Name = "Arbitraje", Level = 75 },
        },
        Experience = new()
        {
            new() { Period = "2016 – hoy", Role = "Socia fundadora", Organization = "Robles & Asociados", Description = "Dirección del área corporativa y litigio estratégico." },
            new() { Period = "2011 – 2016", Role = "Asociada senior", Organization = "Despacho Hernández Legal", Description = "Litigio mercantil y asesoría a empresas medianas." },
            new() { Period = "2009 – 2011", Role = "Abogada", Organization = "Poder Judicial", Description = "Proyectista en juzgado civil." },
        },
        Cta = new() { PrimaryText = "Agendar asesoría", BandTitle = "Proteja su patrimonio y su empresa", BandText = "Primera consulta de diagnóstico sin compromiso." },
        Design = new() { PrimaryColor = "#14304f", SecondaryColor = "#eef1f5", AccentColor = "#c9a24b" }
    };

    private static ClientSite Contador() => new()
    {
        Name = "C.P. Jorge Méndez Salas",
        BrandName = "Méndez Contadores",
        Profession = "Contador público certificado",
        Tagline = "Finanzas en orden, decisiones con certeza",
        Description = "Contabilidad, impuestos y asesoría financiera para PyMEs y personas físicas con actividad empresarial.",
        Biography = "Ayudo a negocios a cumplir con sus obligaciones fiscales sin sobresaltos y a convertir sus números en decisiones.\nTrabajo con procesos digitales, reportes mensuales claros y atención personalizada.",
        YearsOfExperience = 12,
        Email = "hola@mendezcontadores.mx",
        Address = "Calle Hidalgo 145, Centro",
        City = "Guadalajara, Jalisco",
        Services = new()
        {
            new() { Title = "Contabilidad mensual", Icon = "calculator", Description = "Registro contable, conciliaciones y estados financieros." },
            new() { Title = "Declaraciones fiscales", Icon = "file", Description = "Mensuales y anuales para personas físicas y morales." },
            new() { Title = "Nómina", Icon = "users", Description = "Cálculo de nómina, IMSS e INFONAVIT." },
            new() { Title = "Planeación financiera", Icon = "chart", Description = "Presupuestos, flujo de efectivo y análisis de rentabilidad." },
            new() { Title = "Auditoría", Icon = "check", Description = "Revisión de procesos y cumplimiento." },
        },
        Skills = new()
        {
            new() { Name = "Fiscal", Level = 95 }, new() { Name = "Contabilidad", Level = 92 },
            new() { Name = "Finanzas", Level = 85 }, new() { Name = "Auditoría", Level = 80 },
        },
        Experience = new()
        {
            new() { Period = "2018 – hoy", Role = "Director", Organization = "Méndez Contadores" },
            new() { Period = "2013 – 2018", Role = "Gerente de impuestos", Organization = "Firma Big Four" },
        },
        Cta = new() { PrimaryText = "Solicitar cotización", BandTitle = "Deja tus impuestos en manos expertas", BandText = "Diagnóstico fiscal gratuito para tu negocio." },
        Design = new() { PrimaryColor = "#0f3d3e", SecondaryColor = "#f1f5f2", AccentColor = "#e0a526" }
    };

    private static ClientSite Medico() => new()
    {
        Name = "Dra. Lucía Fernández",
        BrandName = "Dra. Lucía Fernández · Cardiología",
        Profession = "Médica cardióloga",
        Tagline = "Cuidamos tu corazón con ciencia y calidez",
        Description = "Consulta de cardiología, prevención cardiovascular y estudios diagnósticos en consultorio.",
        Biography = "Especialista en cardiología clínica con certificación del consejo y subespecialidad en ecocardiografía.\nCreo en una medicina preventiva, explicada con claridad y centrada en cada paciente.",
        YearsOfExperience = 10,
        Email = "citas@draluciafernandez.mx",
        Address = "Torre Médica, consultorio 512",
        City = "Monterrey, N.L.",
        Services = new()
        {
            new() { Title = "Consulta cardiológica", Icon = "stethoscope", Description = "Valoración integral del corazón y factores de riesgo." },
            new() { Title = "Electrocardiograma", Icon = "heart", Description = "Estudio en consultorio con interpretación inmediata." },
            new() { Title = "Ecocardiograma", Icon = "chart", Description = "Imagen del corazón para diagnóstico preciso." },
            new() { Title = "Chequeo preventivo", Icon = "shield", Description = "Programa de prevención para adultos y deportistas." },
        },
        Skills = new()
        {
            new() { Name = "Cardiología clínica", Level = 96 }, new() { Name = "Ecocardiografía", Level = 90 },
            new() { Name = "Prevención", Level = 92 },
        },
        Experience = new()
        {
            new() { Period = "2017 – hoy", Role = "Cardióloga", Organization = "Hospital San José" },
            new() { Period = "2014 – 2017", Role = "Residencia en cardiología", Organization = "Instituto Nacional de Cardiología" },
        },
        Cta = new() { PrimaryText = "Agendar cita", BandTitle = "Tu salud cardiovascular, primero", BandText = "Agenda tu valoración y recibe un plan de prevención personalizado." },
        Design = new() { PrimaryColor = "#0b5c7a", SecondaryColor = "#eef7fa", AccentColor = "#e4574c" }
    };

    private static ClientSite Consultor() => new()
    {
        Name = "Andrés Villalobos",
        BrandName = "Villalobos Consulting",
        Profession = "Consultor en estrategia y transformación",
        Tagline = "Estrategia que se convierte en resultados",
        Description = "Consultoría en estrategia, procesos y transformación digital para empresas en crecimiento.",
        Biography = "Acompaño a equipos directivos a definir prioridades, rediseñar procesos y adoptar tecnología con impacto medible.\nHe trabajado con más de 60 empresas de servicios, manufactura y retail.",
        YearsOfExperience = 18,
        Email = "andres@villalobos.consulting",
        Address = "Blvd. Kukulcán km 12",
        City = "Querétaro, Qro.",
        Services = new()
        {
            new() { Title = "Planeación estratégica", Icon = "target", Description = "Talleres directivos, OKRs y hoja de ruta." },
            new() { Title = "Mejora de procesos", Icon = "lightbulb", Description = "Diagnóstico, rediseño y medición." },
            new() { Title = "Transformación digital", Icon = "laptop", Description = "Selección e implantación de tecnología." },
            new() { Title = "Mentoría ejecutiva", Icon = "handshake", Description = "Acompañamiento a líderes y equipos." },
        },
        Skills = new()
        {
            new() { Name = "Estrategia", Level = 95 }, new() { Name = "Procesos", Level = 90 },
            new() { Name = "Liderazgo", Level = 88 }, new() { Name = "Tecnología", Level = 82 },
        },
        Experience = new()
        {
            new() { Period = "2015 – hoy", Role = "Consultor independiente", Organization = "Villalobos Consulting" },
            new() { Period = "2008 – 2015", Role = "Gerente de consultoría", Organization = "Consultora internacional" },
        },
        Cta = new() { PrimaryText = "Agendar llamada", BandTitle = "Hagamos crecer tu empresa", BandText = "Sesión de diagnóstico de 30 minutos sin costo." },
        Design = new() { PrimaryColor = "#1f2340", SecondaryColor = "#f3f2f8", AccentColor = "#6c5ce7" }
    };
}
