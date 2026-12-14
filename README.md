# Generador de Sitios para Profesionistas

Aplicación web local en **ASP.NET Core MVC (.NET 8)** que genera landing pages
profesionales para abogados, contadores, médicos, consultores y otros
profesionistas a partir de un formulario. Incluye **100 plantillas** con
estructura distinta, colores 60/30/10, selector de tipografías, administración
de imágenes, vista previa en vivo y descarga del sitio en ZIP.

Funciona 100 % local: no usa base de datos, CDN ni suscripciones. Bootstrap 5
se sirve desde `wwwroot/lib`. Las fuentes de Google se cargan solo si hay
conexión; sin ella se usan fuentes de respaldo del sistema.

## Ejecutar

```powershell
cd GeneradorSitios
dotnet run
```

Abrir <http://localhost:5009>.

> El proyecto apunta a `net8.0` e incluye `RollForward=Major`, por lo que también
> se ejecuta en equipos que solo tienen un runtime más nuevo (.NET 9/10).

## Flujo de uso

1. **Clientes → Nuevo cliente** (o «Nuevo con datos de ejemplo»).
2. Capturar perfil, servicios, skills, experiencia, contacto, horarios, redes y CTA.
3. **Colores y plantilla**: colores en HEX, RGB o selector visual, paletas
   predefinidas, tipografías y plantilla (anterior/siguiente/aleatoria).
   La vista previa de la derecha se actualiza sin guardar.
4. **Imágenes**: cargar entre 5 y 10 imágenes y asignarles un uso (perfil,
   portada, servicios, instalaciones, galería, complementaria). Se pueden
   reordenar, reemplazar y eliminar.
5. **Pie de página**: desarrollador, derechos, año, enlaces legales y aviso de privacidad.
6. **Guardar y generar sitio**: valida, aplica todo y muestra el resultado
   con el botón **Descargar ZIP**.

La galería **50 plantillas** muestra todas las plantillas con datos de ejemplo
o con los datos de un cliente (`/Templates?clientId=...`). Cambiar de plantilla
nunca borra la información capturada.

## Arquitectura

```
Controllers/
  ClientsController.cs     Alta/edición, imágenes (AJAX), vista previa, generación y descarga
  TemplatesController.cs   Galería, vista previa de plantillas, plantilla aleatoria
Models/
  ClientSite.cs            Datos del cliente (con validaciones DataAnnotations)
  TemplateDefinition.cs    Definición declarativa de plantilla (layout + tema + fuentes)
  SiteRenderModel.cs       Modelo de las vistas del sitio: imágenes, enlaces, íconos, componentes
Services/
  JsonClientRepository     Persistencia en App_Data/clients/*.json
  TemplateCatalog          Carga Templates/*.json y valida que existan las secciones
  ImageStorage             wwwroot/uploads/{cliente}/
  SiteGenerator            Renderiza Razor → HTML, empaqueta assets y crea el ZIP
  ColorHelper, FontCatalog, IconLibrary, PlaceholderImages, DemoData
Templates/
  plantillas-base.json     Las 50 plantillas
Views/Site/
  Page.cshtml              Vista base genérica: solo compone bloques
  Sections/{tipo}/{variante}.cshtml   75 variantes de sección reutilizables
  Shared/                  Componentes comunes (marca, contacto, horarios, formulario, pie)
wwwroot/site-assets/
  templates.css            Estilos de todas las variantes + tokens de tema
  site.js                  Menús, visor de galería, carruseles, formulario → WhatsApp/correo
```

### Cómo se logran 50 diseños realmente distintos

Cada plantilla es una **composición** de bloques, no una copia de la misma estructura:

| Tipo        | Variantes |
|-------------|-----------|
| header      | classic, centered, split, topbar, transparent, sidebar, minimal, floating, bar, stacked |
| hero        | split, fullbg, centered, card, portrait, editorial, diagonal, stats, panels, framed, collage, minimal |
| about       | side, quote, columns, card, stats, split, letter |
| services    | cards, iconlist, numbered, accordion, tabs, zigzag, tiles, scroller, bordered, featured |
| skills      | bars, tags, circles, checklist, meter, split |
| experience  | timeline, alternating, cards, table, steps |
| gallery     | grid, masonry, carousel, mosaic, strip, polaroid, split |
| cta         | band, split, card, image, minimal, quick |
| contact     | split, cards, centered, dark, hours, minimal |
| footer      | columns, centered, minimal, big, split, stacked |

Además, cada plantilla define **tokens de tema**: superficie (light/paper/tinted/dark),
estilo de botones (solid/pill/outline/sharp/underline/gradient), tarjetas
(shadow/border/flat/glass/accentbar/lifted), títulos (normal/upper/rule/eyebrow/italic/numbered),
densidad, separadores (wave/slant/line/curve), patrones de fondo, radio y tipografías.
No hay dos plantillas con la misma combinación de encabezado y portada.

#### Ampliación: plantillas t51–t100

`Templates/plantillas-extra.json` agrega 50 plantillas más **sin modificar código**, usando 30 variantes
de sección nuevas y tokens adicionales:

| Tipo | Variantes nuevas |
|------|------------------|
| header | boxed, announce |
| hero | bento, mockup, spotlight, stack, band |
| about | values, interview, bento |
| services | columns, thumbs, overlay, quadrants |
| skills | numbers, ribbons |
| experience | ribbon, badges |
| gallery | fullwidth, thumbs, duo |
| cta | ribbon, form, stripe |
| contact | chat, mapcard, photo |
| footer | ctacard, grid, bar |

Tokens nuevos: botones `soft` y `brutal`, tarjetas `offset`, títulos `highlight`.
Cada plantilla nueva usa al menos 2 variantes nuevas y ninguna de las 100 repite la combinación
encabezado + portada.

## Regla de color 60 / 30 / 10

* **Primario (60 %)**: encabezados, portadas, franjas, pies y títulos.
* **Secundario (30 %)**: fondos de secciones alternas y tarjetas.
* **Acento (10 %)**: botones, íconos, enlaces y detalles.

`ColorHelper` calcula automáticamente el color de texto con contraste suficiente
(WCAG) y ajusta el tono si el color elegido no se lee sobre su fondo.

## Agregar una plantilla nueva (sin tocar la lógica)

Crear un archivo `Templates/mis-plantillas.json` con un objeto o un arreglo:

```json
{
  "id": "t51",
  "name": "Mi plantilla",
  "style": "Moderno",
  "description": "Descripción corta.",
  "recommendedFor": ["Abogados"],
  "layout": ["header:floating", "hero:editorial", "services:tabs", "about:quote",
             "gallery:polaroid", "cta:card@alt", "contact:split", "footer:big"],
  "theme": { "radius": 12, "button": "pill", "card": "glass", "surface": "tinted",
             "heading": "eyebrow", "density": "normal", "divider": "curve", "pattern": "dots" },
  "fonts": { "heading": "Fraunces", "body": "Inter" }
}
```

* El orden de `layout` es el orden de las secciones. `@alt` / `@plain` fuerzan el fondo.
* Para una **variante de sección nueva**, crea `Views/Site/Sections/{tipo}/{variante}.cshtml`
  (modelo `SiteRenderModel`) y sus estilos en `templates.css`. Al iniciar, el catálogo
  avisa en el log si una plantilla referencia una sección inexistente.

## Video promocional para redes sociales

Botón **🎬 Video** en cada una de las **50 plantillas** (`/Templates`, ruta `/Templates/Video/t01`…`t50`)
y **🎬 Video para redes** en la edición del cliente, la lista de clientes, la pantalla de resultado
y «Sitios generados».

* Desde la galería el video usa datos de ejemplo (abogado, contador, médico o consultor) con la paleta
  y tipografías de la plantilla; en el estudio puedes cambiar a uno de tus clientes o a otra plantilla
  (selector y botones ‹ ›) sin perder el formato ni la duración elegidos.

* Anima automáticamente portada, perfil, titular, servicios, galería y llamada a la acción
  con los colores, imágenes y tipografías del cliente.
* Formatos: **9:16** (Reels, TikTok, Historias), **1:1** y **4:5** (feed), **16:9** (YouTube, Facebook).
* Duración de 10, 15, 20 o 30 s; animación **elegante**, **dinámica** o **corporativa**
  (por defecto según el estilo de la plantilla; en la galería se puede crear con el estilo de cualquiera de las 50).
* Textos editables (titular, mensaje final, botón, contacto, ubicación) y música de fondo
  generada en el navegador (sin archivos ni derechos de autor).
* Se graba en el navegador (Canvas + MediaRecorder) y se descarga como
  `nombre-del-cliente-9x16-15s.mp4`. Chrome y Edge recientes generan **MP4**; otros navegadores
  pueden generar **WebM**. La grabación es en tiempo real: hay que mantener la pestaña visible.

Código: `Services/VideoStudio.cs`, `Views/Shared/VideoStudio.cshtml` y `wwwroot/js/promo-video.js`.

## Sitios generados (con el nombre del cliente) y reedición

Cada sitio se guarda en `SitiosGenerados/{nombre-del-cliente}/` junto con
`SitiosGenerados/{nombre-del-cliente}.zip` (por ejemplo `martinez-consultoria-legal/`).
Si dos clientes tienen el mismo nombre se agrega un sufijo (`-2`, `-3`...). Si cambias
el nombre comercial y vuelves a generar, la carpeta anterior se reemplaza por la nueva.

Para **volver a editar** un sitio:

* **Clientes → Editar** y luego «Guardar y generar sitio»: se sobrescribe la misma carpeta.
* **Sitios generados → Editar**: abre al cliente de ese sitio. Si el cliente fue borrado,
  «Recuperar y editar» lo reconstruye desde la carpeta (datos e imágenes).
* **Sitios generados → Importar ZIP**: restaura un sitio descargado en otro equipo.
  Si ese cliente ya existe, se importa como copia para no sobrescribir nada.

Esto funciona porque cada sitio incluye `proyecto/cliente.json` con toda la información editable.

```
index.html
assets/css/bootstrap.min.css
assets/css/site.css
assets/js/bootstrap.bundle.min.js
assets/js/site.js
assets/img/...
proyecto/cliente.json   (datos para volver a editar; no hace falta publicarlo)
LEEME.txt
```

Es HTML estático: se puede abrir directamente o subir a cualquier hosting.

## Colección «Scroll inmersivo» (s01–s12)

Landing pages del motor `cinema` inspiradas en sitios cinematográficos guiados por el scroll
(`Templates/plantillas-scroll.json`, filtro **🌀 Scroll inmersivo** en la galería). Escenas nuevas en
`Views/Site/Cinema` y su coreografía en `wwwroot/site-assets/cinema.js`:

| Escena | Efecto |
|--------|--------|
| `hero:dive` | Inmersión: la cámara atraviesa tres fotos con el scroll (exterior → plano inclinado en 3D → interior que se abre en círculo). |
| `hero:lockup` | Logotipo con producto («Marca ☕ Nombre»): las palabras se separan y la foto viaja al centro hasta llenar la pantalla. |
| `about:focus` | Líneas gigantes que pasan de desenfocadas a nítidas; la segunda brilla con el color de acento. |
| `gallery:zoom` | Zoom de profundidad: la foto central crece hasta pantalla completa mientras las demás se alejan. |
| `cta:steps` | Tres pasos que se marcan solos al bajar y botón final luminoso. |

Tono nuevo `world: "aurora"` (resplandor del color de acento sobre fondo oscuro) y negocios de ejemplo
nuevos: pizzería, hamburguesería, pet shop y detallado automotriz.
Sin JavaScript, con movimiento reducido o con `?static=1` todo el contenido se muestra completo.

### Fotos de ejemplo

Los 12 negocios de la colección «Scroll inmersivo» tienen fotografías de ejemplo generadas con IA
en `wwwroot/img/demo/{negocio}/` (`amplia-1/2.jpg` = exterior o ambiente, `detalle-1/2.jpg` = producto o persona).
Solo se usan en las vistas previas de la galería y en el estudio de video (`Services/DemoData.Photos.cs`);
los sitios de clientes reales siempre usan las fotos que se cargan en su ficha.
