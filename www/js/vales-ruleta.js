const CLAVE_VALES_RULETA = "ruleta_vales_disponibles_v1";

function leerValesRuleta() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_VALES_RULETA));
    if (Array.isArray(datos)) {
      const imagenesNuevas = {
        "Puntos extra": "./assets/ruleta-amor/premios/E1.webp",
        "Vale romántico": "./assets/ruleta-amor/premios/R1.webp",
        "Cena o experiencia": "./assets/ruleta-amor/premios/C1.webp",
        "Premio picante normal": "./assets/ruleta-amor/premios/P1.webp",
        "Nuestro secreto ❤️‍🔥": "./assets/ruleta-amor/premios/S1.webp",
        "Premio exclusivo legendario": "./assets/ruleta-amor/premios/L1.webp"
      };

      return datos.map(vale => ({
        ...vale,
        imagen: imagenesNuevas[vale.nombre] || vale.imagen
      }));
    }
  } catch (error) {
    console.warn("No se pudo leer el almacén:", error);
  }
  return [];
}

function guardarValesRuleta(vales) {
  localStorage.setItem(CLAVE_VALES_RULETA, JSON.stringify(vales));
}

function registrarValeRuleta(vale) {
  if (!vale || !vale.id || !vale.imagen) {
    console.warn("No se registró el vale: falta su identificador o imagen.");
    return false;
  }

  const vales = leerValesRuleta();
  if (vales.some(item => item.id === vale.id)) return false;

  vales.push({
    id: String(vale.id),
    nombre: String(vale.nombre || ""),
    imagen: String(vale.imagen)
  });

  guardarValesRuleta(vales);
  pintarAlmacenVales();
  return true;
}

function usarValeRuleta(id) {
  const vales = leerValesRuleta();
  const vale = vales.find(item => item.id === id);
  if (!vale) return;

  if (!confirm("¿Quieres utilizar este vale?")) return;

  guardarValesRuleta(vales.filter(item => item.id !== id));
  pintarAlmacenVales();
}

function pintarAlmacenVales() {
  const lista = document.getElementById("vales-ruleta-lista");
  if (!lista) return;

  lista.replaceChildren();

  leerValesRuleta().forEach(vale => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "vale-ruleta-item";

    const imagen = document.createElement("img");
    imagen.src = vale.imagen;
    imagen.alt = vale.nombre || "Vale disponible";
    imagen.setAttribute("role", "button");
    imagen.setAttribute("tabindex", "0");
    imagen.setAttribute("aria-label", "Utilizar " + (vale.nombre || "vale"));

    imagen.addEventListener("click", () => usarValeRuleta(vale.id));
    imagen.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        usarValeRuleta(vale.id);
      }
    });

    tarjeta.appendChild(imagen);
    lista.appendChild(tarjeta);
  });
}

window.registrarValeRuleta = registrarValeRuleta;
window.pintarAlmacenVales = pintarAlmacenVales;
window.usarValeRuleta = usarValeRuleta;
