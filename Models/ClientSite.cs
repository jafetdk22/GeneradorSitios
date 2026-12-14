using System.ComponentModel.DataAnnotations;

namespace GeneradorSitios.Models;

/// <summary>
/// Toda la información capturada para un cliente. Es el único modelo que
/// persiste (como JSON) y el que consumen las plantillas al renderizar.
/// Cambiar de plantilla solo modifica <see cref="TemplateId"/>; el resto de la
/// información se conserva intacta.
/// </summary>
public class ClientSite
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];
    public DateTime CreatedAt { get; set; } = DateTime.Now;
    public DateTime UpdatedAt { get; set; } = DateTime.Now;

    // ---------- Perfil ----------
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(120)]
    [Display(Name = "Nombre del profesionista o empresa")]
    public string Name { get; set; } = "";

    [StringLength(120)]
    [Display(Name = "Nombre comercial")]
    public string? BrandName { get; set; }

    [Required(ErrorMessage = "La profesión es obligatoria.")]
    [StringLength(120)]
    [Display(Name = "Profesión o especialidad")]
    public string Profession { get; set; } = "";

    [StringLength(220)]
    [Display(Name = "Eslogan / frase principal")]
    public string? Tagline { get; set; }

    [Required(ErrorMessage = "La descripción profesional es obligatoria.")]
    [StringLength(600)]
    [Display(Name = "Descripción profesional")]
    public string Description { get; set; } = "";

    [StringLength(4000)]
    [Display(Name = "Biografía o presentación")]
    public string? Biography { get; set; }

    [Range(0, 80, ErrorMessage = "Años de experiencia entre 0 y 80.")]
    [Display(Name = "Años de experiencia")]
    public int? YearsOfExperience { get; set; }

    public List<ServiceItem> Services { get; set; } = new();
    public List<SkillItem> Skills { get; set; } = new();
    public List<ExperienceItem> Experience { get; set; } = new();

    // ---------- Contacto ----------
    [Phone(ErrorMessage = "Teléfono no válido.")]
    [Display(Name = "Teléfono")]
    public string? Phone { get; set; }

    [RegularExpression(@"^\+?[0-9 ]{8,18}$", ErrorMessage = "WhatsApp: solo dígitos, con lada (ej. 5215512345678).")]
    [Display(Name = "WhatsApp")]
    public string? WhatsApp { get; set; }

    [EmailAddress(ErrorMessage = "Correo no válido.")]
    [Display(Name = "Correo electrónico")]
    public string? Email { get; set; }

    [StringLength(250)]
    [Display(Name = "Dirección")]
    public string? Address { get; set; }

    [StringLength(120)]
    [Display(Name = "Ciudad / ubicación")]
    public string? City { get; set; }

    [Url(ErrorMessage = "URL de mapa no válida.")]
    [Display(Name = "Enlace a Google Maps (opcional)")]
    public string? MapUrl { get; set; }

    public List<SocialLink> SocialLinks { get; set; } = new();
    public List<OpeningHour> Hours { get; set; } = new();

    // ---------- Llamadas a la acción ----------
    public CallToAction Cta { get; set; } = new();

    // ---------- Diseño ----------
    public DesignSettings Design { get; set; } = new();

    [Display(Name = "Plantilla")]
    public string TemplateId { get; set; } = "t01";

    // ---------- Imágenes y pie de página ----------
    public List<SiteImage> Images { get; set; } = new();
    public FooterSettings Footer { get; set; } = new();

    // ---------- Sitio generado ----------
    /// <summary>Carpeta (con el nombre del cliente) dentro de SitiosGenerados/ donde se guardó el último sitio.</summary>
    public string? SiteFolder { get; set; }

    /// <summary>Fecha de la última generación.</summary>
    public DateTime? GeneratedAt { get; set; }

    /// <summary>Nombre que se muestra como marca: comercial si existe, si no el nombre.</summary>
    public string DisplayBrand => string.IsNullOrWhiteSpace(BrandName) ? Name : BrandName!;
}

public class ServiceItem
{
    [Required(ErrorMessage = "Título del servicio obligatorio.")]
    [StringLength(100)]
    public string Title { get; set; } = "";

    [StringLength(500)]
    public string? Description { get; set; }

    /// <summary>Clave de <see cref="Services.IconLibrary"/>.</summary>
    public string Icon { get; set; } = "briefcase";
}

public class SkillItem
{
    [Required(ErrorMessage = "Nombre de la habilidad obligatorio.")]
    [StringLength(80)]
    public string Name { get; set; } = "";

    [Range(0, 100, ErrorMessage = "Nivel entre 0 y 100.")]
    public int Level { get; set; } = 80;
}

public class ExperienceItem
{
    [StringLength(40)]
    public string? Period { get; set; }

    [Required(ErrorMessage = "Cargo / título obligatorio.")]
    [StringLength(120)]
    public string Role { get; set; } = "";

    [StringLength(120)]
    public string? Organization { get; set; }

    [StringLength(500)]
    public string? Description { get; set; }
}

public class SocialLink
{
    public string Network { get; set; } = "facebook";

    [Url(ErrorMessage = "URL de red social no válida.")]
    public string? Url { get; set; }
}

public class OpeningHour
{
    [StringLength(60)]
    public string Days { get; set; } = "";

    [StringLength(60)]
    public string Time { get; set; } = "";
}

public class CallToAction
{
    [StringLength(40)]
    [Display(Name = "Texto del botón principal")]
    public string PrimaryText { get; set; } = "Agendar cita";

    /// <summary>whatsapp | phone | email | contact | url</summary>
    [Display(Name = "Acción del botón principal")]
    public string PrimaryAction { get; set; } = "whatsapp";

    [Display(Name = "URL personalizada")]
    public string? PrimaryUrl { get; set; }

    [StringLength(40)]
    [Display(Name = "Texto del botón secundario")]
    public string SecondaryText { get; set; } = "Ver servicios";

    [StringLength(120)]
    [Display(Name = "Título de la franja CTA")]
    public string BandTitle { get; set; } = "¿Listo para dar el siguiente paso?";

    [StringLength(300)]
    [Display(Name = "Texto de la franja CTA")]
    public string? BandText { get; set; } = "Agenda una primera consulta y recibe orientación profesional.";

    [StringLength(200)]
    [Display(Name = "Mensaje predeterminado de WhatsApp")]
    public string WhatsAppMessage { get; set; } = "Hola, me gustaría solicitar información.";
}

public class DesignSettings
{
    private const string HexPattern = "^#[0-9a-fA-F]{6}$";

    [RegularExpression(HexPattern, ErrorMessage = "Color primario inválido (HEX o RGB).")]
    [Display(Name = "Color primario (60%)")]
    public string PrimaryColor { get; set; } = "#14304f";

    [RegularExpression(HexPattern, ErrorMessage = "Color secundario inválido (HEX o RGB).")]
    [Display(Name = "Color secundario (30%)")]
    public string SecondaryColor { get; set; } = "#eef1f5";

    [RegularExpression(HexPattern, ErrorMessage = "Color de acento inválido (HEX o RGB).")]
    [Display(Name = "Color de acento (10%)")]
    public string AccentColor { get; set; } = "#c9a24b";

    [Display(Name = "Usar tipografías sugeridas por la plantilla")]
    public bool UseTemplateFonts { get; set; } = true;

    [Display(Name = "Tipografía de títulos")]
    public string HeadingFont { get; set; } = "Playfair Display";

    [Display(Name = "Tipografía de texto")]
    public string BodyFont { get; set; } = "Source Sans 3";

    [Display(Name = "Cargar fuentes desde Google Fonts (requiere internet)")]
    public bool LoadWebFonts { get; set; } = true;
}

public class FooterSettings
{
    [StringLength(120)]
    [Display(Name = "Desarrollado por")]
    public string? DeveloperName { get; set; }

    [Url(ErrorMessage = "URL del desarrollador no válida.")]
    [Display(Name = "Sitio del desarrollador")]
    public string? DeveloperUrl { get; set; }

    [StringLength(160)]
    [Display(Name = "Texto de derechos reservados")]
    public string CopyrightText { get; set; } = "Todos los derechos reservados.";

    [Range(1990, 2200, ErrorMessage = "Año no válido.")]
    [Display(Name = "Año")]
    public int Year { get; set; } = DateTime.Now.Year;

    [Display(Name = "Mostrar información de contacto")]
    public bool ShowContact { get; set; } = true;

    [Display(Name = "Mostrar redes sociales")]
    public bool ShowSocial { get; set; } = true;

    [StringLength(300)]
    [Display(Name = "Texto adicional del pie")]
    public string? ExtraText { get; set; }

    public List<LegalLink> LegalLinks { get; set; } = new();

    [StringLength(12000)]
    [Display(Name = "Aviso de privacidad")]
    public string? PrivacyNotice { get; set; }
}

public class LegalLink
{
    [StringLength(60)]
    public string Text { get; set; } = "";

    public string? Url { get; set; }
}
