const CLAVE = "diario-ajustes-presentacion-v2";
const CLAVE_PLANTILLA = "diario-plantilla-pagina-v1";
let paginaActiva = null;

function plantillaPermitida(tipo, valor) {
  const permitidas = {
    recuerdo: ["recuerdo", "recuerdoVertical"],
    foto: ["foto", "fotoVertical"]
  };
  return (permitidas[tipo] || [tipo]).includes(valor);
}

const PLANTILLAS_DIARIO = {
  recuerdo: "/assets/diario/Rgh.webp?v=20261124-7",
  recuerdoVertical: "/assets/diario/Rgv.webp?v=20261124-8",
  foto: "/assets/diario/Fgh.webp?v=20261124-8",
  fotoVertical: "/assets/diario/Fgv.webp?v=20261124-8",
  mensaje: "/assets/diario/Mensaje-formulario.webp?v=20261124-1",
  dedicatoria: "/assets/diario/Dedi.webp?v=20261124-1"
};;

function aplicarPlantillaSeleccionada(valor) {
  if (valor === "indice") {
    const botones = [...document.querySelectorAll(
      "button,a,[role='button'],.diario-zona"
    )];
    const indice = botones.find(b =>
      (b.getAttribute("aria-label") || "").trim().toLowerCase() === "índice" ||
      (b.textContent || "").trim().toLowerCase() === "índice"
    );
    if (indice) indice.click();
    return;
  }

  if (!paginaActiva || !PLANTILLAS_DIARIO[valor] || !plantillaPermitida(paginaActiva.dataset.diarioTipo, valor)) return;

  const p = paginaActiva;
  p.style.backgroundImage = `url("${PLANTILLAS_DIARIO[valor]}")`;
  p.style.backgroundSize = "100% 100%";
  p.style.backgroundRepeat = "no-repeat";
  p.dataset.plantillaSeleccionada = valor;

  try {
    const guardadas = JSON.parse(
      localStorage.getItem(CLAVE_PLANTILLA) || "{}"
    );
    guardadas[p.dataset.diarioTipo] = valor;
    localStorage.setItem(CLAVE_PLANTILLA, JSON.stringify(guardadas));
  } catch {}
}

const crearAjustes = () => ({
  foto: { izquierda: 0, derecha: 0, arriba: 0, abajo: 0, x: 0, y: 0 },
  marco: { izquierda: 0, derecha: 0, arriba: 0, abajo: 0, x: 0, y: 0 }
});

function leerAjustes() {
  const resultado = crearAjustes();
  try {
    const guardados = JSON.parse(localStorage.getItem(CLAVE));
    for (const nombre of ["foto", "marco"]) {
      for (const propiedad of Object.keys(resultado[nombre])) {
        const valor = Number(guardados?.[nombre]?.[propiedad]);
        if (Number.isFinite(valor)) resultado[nombre][propiedad] = valor;
      }
    }
  } catch {}
  return resultado;
}

// Aplicación de plantillas desde el editor único.
export function cambiarPlantillaFormulario(p, seleccion) {
  if (!p || !PLANTILLAS_DIARIO[seleccion]) return false;

  p.style.backgroundImage = `url("${PLANTILLAS_DIARIO[seleccion]}")`;
  p.style.backgroundSize = "100% 100%";
  p.style.backgroundRepeat = "no-repeat";
  p.dataset.plantillaSeleccionada = seleccion;

  return true;
}

export function aplicarAjustePlantilla(p, tipo) {
  if (!p || p.dataset.diarioFormulario !== "true") return;

  paginaActiva = p;
  p.dataset.diarioTipo = tipo;
  p.style.position = "relative";

  let seleccion = tipo;

  try {
    const guardadas = JSON.parse(
      localStorage.getItem(CLAVE_PLANTILLA) || "{}"
    );
    if (PLANTILLAS_DIARIO[guardadas[tipo]] && plantillaPermitida(tipo, guardadas[tipo])) {
      seleccion = guardadas[tipo];
    }
  } catch {}

  if (PLANTILLAS_DIARIO[seleccion]) {
    p.style.backgroundImage = `url("${PLANTILLAS_DIARIO[seleccion]}")`;
    p.style.backgroundSize = "100% 100%";
    p.style.backgroundRepeat = "no-repeat";
    p.dataset.plantillaSeleccionada = seleccion;
  }

  const selector = document.querySelector(
    "#diario-editor-presentacion .dep-plantilla"
  );
  if (selector) selector.value = seleccion;
}


const CLAVE_AJUSTES_PLANTILLAS = "diario-ajustes-plantillas-v1";
const crearAjustesPlantilla = () => ({
  izquierda: 0, derecha: 0, arriba: 0, abajo: 0, x: 0, y: 0
});
const ajustesPlantillas = Object.fromEntries(
  Object.keys(PLANTILLAS_DIARIO).map(k => [k, crearAjustesPlantilla()])
);
try {
  const guardados = JSON.parse(localStorage.getItem(CLAVE_AJUSTES_PLANTILLAS) || "{}");
  for (const tipo of Object.keys(PLANTILLAS_DIARIO)) {
    for (const propiedad of Object.keys(ajustesPlantillas[tipo])) {
      const valor = Number(guardados?.[tipo]?.[propiedad]);
      if (Number.isFinite(valor)) ajustesPlantillas[tipo][propiedad] = valor;
    }
  }
} catch {}

let plantillaCalibracionActiva = "foto";

let calibradorCreado = false;
let calibradorCerrado = false;
let paginaFotoActiva = null;


let estilosPlantillasAplicados = false;

export function actualizarEditorCalibracionFoto(pagina) {
  if (!pagina ||
      pagina.dataset.diarioFormulario !== "true" ||
      !PLANTILLAS_DIARIO[pagina.dataset.diarioTipo]) return;

  if (!estilosPlantillasAplicados) {
    const css = document.createElement("style");
    css.textContent = `
      #diario-paginas-estaticas .page.diario-pagina {
        clip-path: none !important;
        -webkit-clip-path: none !important;
      }
      #diario-paginas-estaticas .diario-calibracion-fondo {
        position: absolute;
        z-index: 0;
        display: block;
        max-width: none;
        pointer-events: none;
        object-fit: fill;
      }
    `;
    document.head.append(css);
    estilosPlantillasAplicados = true;
  }

  const seleccion = PLANTILLAS_DIARIO[pagina.dataset.plantillaSeleccionada]
    ? pagina.dataset.plantillaSeleccionada
    : pagina.dataset.diarioTipo;

  pagina.dataset.plantillaSeleccionada = seleccion;

  let img = pagina.querySelector(".diario-calibracion-fondo");

  if (!img) {
    img = document.createElement("img");
    img.className = "diario-calibracion-fondo";
    img.alt = "";
    img.draggable = false;
    pagina.prepend(img);
  }

  img.src = PLANTILLAS_DIARIO[seleccion];

  const a = ajustesPlantillas[seleccion];
  img.style.left = `calc(0px - ${a.izquierda}px)`;
  img.style.top = `calc(0px - ${a.arriba}px)`;
  img.style.width = `calc(100% + ${a.izquierda + a.derecha}px)`;
  img.style.height = `calc(100% + ${a.arriba + a.abajo}px)`;
  img.style.transform = `translate(${a.x}px, ${a.y}px)`;
}
