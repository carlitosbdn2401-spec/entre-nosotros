from PIL import Image, ImageDraw

# 1. Definir dimensiones de la tarjeta
width, height = 360, 520
image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)

# 2. Dibujar fondo borgoña con esquinas redondeadas
radius = 24
# Fondo degradado simulado o color sólido base (#3B101D)
draw.rounded_rectangle(
    [0, 0, width, height], 
    radius=radius, 
    fill=(59, 16, 29, 255)
)

# 3. Dibujar el marco dorado exterior (simulando el bisel)
# Haremos un bucle para simular el grosor y el degradado metálico del borde
for i in range(4):
    # Color que va cambiando de claro a oscuro para dar volumen
    r = 212 - (i * 20)
    g = 175 - (i * 20)
    b = 55 - (i * 5)
    draw.rounded_rectangle(
        [i, i, width - i, height - i], 
        radius=radius - i, 
        outline=(r, g, b, 255), 
        width=1
    )

# 4. Dibujar la barra / zócalo inferior macizo con relieve 3D
altura_barra = 45
y_inicio = height - altura_barra

# Fondo de la barra inferior (metálico oscuro a claro)
draw.rounded_rectangle(
    [4, y_inicio, width - 4, height - 4], 
    radius=radius, 
    fill=(122, 82, 29, 255)
)

# Línea de brillo superior en la barra inferior (efecto luz cenital)
draw.line(
    [(6, y_inicio), (width - 6, y_inicio)], 
    fill=(252, 238, 188, 255), 
    width=2
)

# Sombra inferior en la barra
draw.line(
    [(6, height - 5), (width - 6, height - 5)], 
    fill=(40, 15, 5, 255), 
    width=3
)

# 5. Guardar la imagen resultante
image.save("tarjeta_dorada.png")
print("¡Imagen generada con éxito como 'tarjeta_dorada.png'!")
