using GeneradorSitios.Services;
using Microsoft.AspNetCore.Http.Features;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllersWithViews();

// Servicios del generador (todo local, sin dependencias externas).
builder.Services.AddSingleton<IClientRepository, JsonClientRepository>();
builder.Services.AddSingleton<ITemplateCatalog, TemplateCatalog>();
builder.Services.AddSingleton<IImageStorage, ImageStorage>();
builder.Services.AddScoped<ISiteGenerator, SiteGenerator>();
builder.Services.AddSingleton<ISiteLibrary, SiteLibrary>();

builder.Services.Configure<FormOptions>(o => o.MultipartBodyLengthLimit = 64 * 1024 * 1024);

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Clients/Error");
}

app.UseStaticFiles();

// Sitios generados (una carpeta por cliente): /sitios/{nombre-del-cliente}/index.html
var generatedRoot = Path.Combine(app.Environment.ContentRootPath, SiteGenerator.OutputFolderName);
Directory.CreateDirectory(generatedRoot);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(generatedRoot),
    RequestPath = "/sitios"
});

app.UseRouting();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Clients}/{action=Index}/{id?}");

// Fuerza la carga (y validación) del catálogo al iniciar.
app.Services.GetRequiredService<ITemplateCatalog>();

app.Run();
