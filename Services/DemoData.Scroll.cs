using GeneradorSitios.Models;

namespace GeneradorSitios.Services;

/// <summary>
/// Negocios de ejemplo para la colección "Scroll inmersivo" (plantillas s01–s12):
/// los giros que aparecen en las landing pages cinematográficas de referencia y que
/// no existían en las demás colecciones. Marcas ficticias.
/// </summary>
public static partial class DemoData
{
    public static readonly IReadOnlyDictionary<string, string> ScrollNiches = new Dictionary<string, string>
    {
        ["pizzeria"] = "Ejemplo: pizzería",
        ["hamburgueseria"] = "Ejemplo: hamburguesería",
        ["petshop"] = "Ejemplo: pet shop",
        ["detallado"] = "Ejemplo: detallado automotriz",
    };

    private static ClientSite? ScrollNiche(string key) => key switch
    {
        "pizzeria" => Biz("Familia Bruno", "Forno Bruno", "Pizzería napolitana al horno de leña",
            "Masa de 48 horas, horno a 450 °C", "Pizza napolitana con masa de fermentación lenta, tomate San Marzano y mozzarella fresca, horneada en 90 segundos.",
            "Aprendimos el oficio en Nápoles y lo trajimos a la colonia: harina italiana, horno de leña y nada de prisas.\nCada masa reposa dos días antes de llegar a tu mesa.",
            11, "pedidos@fornobruno.mx", "Calle Tonalá 52, Roma Sur", "Ciudad de México",
            new[] { ("Pizzas napolitanas", "Margherita, diavola, cuatro quesos y especiales de temporada.", "star"), ("Antipasti", "Burrata, focaccia de la casa y embutidos italianos.", "leaf"), ("Pedidos a domicilio", "Caliente en tu puerta en menos de 40 minutos.", "home"), ("Clases de pizza", "Aprende a estirar la masa como en Nápoles.", "users") },
            new[] { ("Fermentación lenta", 100), ("Horno de leña", 100), ("Ingredientes italianos", 95), ("Recetas familiares", 90) },
            new[] { ("2013", "El primer horno", "Roma Sur", "Un local de seis mesas y un horno construido a mano."), ("2018", "Certificación napolitana", "Nápoles", "Reconocidos por la técnica tradicional."), ("2023", "Segunda sucursal", "Coyoacán", "Más mesas, el mismo horno de leña.") },
            "Pedir ahora", "La pizza perfecta sale en 90 segundos", "Pide por WhatsApp o reserva tu mesa.", "#1d0f0a", "#2a1810", "#ff5a36"),
        "hamburgueseria" => Biz("Equipo Smash", "Smash Club", "Hamburguesas smash y papas de la casa",
            "Smash, queso y nada más", "Hamburguesas smash con carne de res recién molida, pan brioche horneado diario y papas cortadas a mano.",
            "Empezamos como food truck un fin de semana y no paramos.\nPlancha caliente, carne fresca y salsas que preparamos cada mañana.",
            6, "hola@smashclub.mx", "Av. Coyoacán 1020, Del Valle", "Ciudad de México",
            new[] { ("Smash clásica", "Doble carne, doble queso americano y salsa de la casa.", "star"), ("Papas de la casa", "Cortadas a mano y fritas dos veces.", "heart"), ("Malteadas", "Vainilla, chocolate y la de temporada.", "leaf"), ("Combos para eventos", "Llevamos la plancha a tu fiesta u oficina.", "calendar") },
            new[] { ("Carne fresca", 100), ("Pan del día", 100), ("Salsas propias", 95), ("Servicio rápido", 90) },
            new[] { ("2019", "Food truck", "Mercados de fin de semana", "Cien hamburguesas el primer sábado."), ("2021", "Local propio", "Del Valle", "Una barra, una plancha y fila en la banqueta."), ("2024", "Smash a domicilio", "Toda la ciudad", "Cocina dedicada para pedidos en línea.") },
            "Ordenar ahora", "Tu smash favorita está a un mensaje", "Pide por WhatsApp y recoge sin filas.", "#120606", "#1c0b0b", "#ffd21f"),
        "petshop" => Biz("Paula y Diego Ríos", "Huellitas", "Pet shop, estética canina y spa felino",
            "Todo para los que te reciben moviendo la cola", "Alimento premium, accesorios, estética canina y spa para gatos con un equipo que ama a los animales.",
            "Abrimos Huellitas porque queríamos un lugar donde las mascotas se sintieran en casa.\nAsesoramos a cada familia según la edad, raza y necesidades de su compañero.",
            7, "hola@huellitas.mx", "Calle Pilares 410, Del Valle", "Ciudad de México",
            new[] { ("Estética canina", "Baño, corte de raza y deslanado sin estrés.", "heart"), ("Spa felino", "Manejo especializado y tiempos cortos.", "star"), ("Alimento premium", "Marcas recomendadas por veterinarios, a domicilio.", "leaf"), ("Accesorios", "Camas, juguetes y paseo para cada etapa.", "home") },
            new[] { ("Manejo amable", 100), ("Productos premium", 95), ("Estilistas certificados", 90), ("Entrega a domicilio", 92) },
            new[] { ("2018", "Primera tienda", "Del Valle", "Alimento, accesorios y mucho cariño."), ("2020", "Estética canina", "Ampliación", "Sala de baño y corte con citas en línea."), ("2023", "Spa felino", "Nuevo servicio", "Un espacio tranquilo solo para gatos.") },
            "Agendar estética", "Tu mejor amigo merece un día de spa", "Agenda por WhatsApp y recibe un 10 % en tu primera visita.", "#1a2b3c", "#f4efe7", "#ff7a59"),
        "detallado" => Biz("Equipo Brillo", "Brillo Detail", "Detallado automotriz y protección cerámica",
            "Del cofre a la cajuela, como de agencia", "Lavado de detalle, corrección de pintura, recubrimiento cerámico y limpieza profunda de interiores.",
            "Tratamos cada auto como si fuera nuestro: productos profesionales, luz de inspección y paciencia.\nTrabajamos con cita para dedicarle a tu auto el tiempo que necesita.",
            9, "citas@brillodetail.mx", "Av. Revolución 1500, San Ángel", "Ciudad de México",
            new[] { ("Detallado exterior", "Lavado a mano, descontaminado y encerado.", "star"), ("Corrección de pintura", "Pulido en etapas para eliminar rayones y hologramas.", "target"), ("Recubrimiento cerámico", "Protección y brillo hasta por tres años.", "shield"), ("Interiores", "Lavado de vestiduras, piel y eliminación de olores.", "home") },
            new[] { ("Corrección de pintura", 98), ("Cerámicos", 95), ("Interiores", 92), ("Atención al detalle", 100) },
            new[] { ("2015", "Lavado a domicilio", "Sur de la ciudad", "Una camioneta, una aspiradora y muchos clientes fieles."), ("2019", "Taller propio", "San Ángel", "Cabina iluminada para corrección de pintura."), ("2024", "Centro certificado", "Cerámicos", "Aplicadores certificados de recubrimiento cerámico.") },
            "Agendar cita", "Tu auto como recién salido de la agencia", "Cotiza por WhatsApp con fotos de tu auto.", "#0b0d12", "#151922", "#33d1ff"),
        _ => null
    };
}
