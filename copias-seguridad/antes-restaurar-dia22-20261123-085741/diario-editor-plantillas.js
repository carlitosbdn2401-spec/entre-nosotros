const ANCHO = 848;
const ALTO = 1264;
const PLANTILLAS = ["foto", "fotoVertical", "recuerdo", "recuerdoVertical"];
const CLAVE = "diario-editor-plantilla-v1";

const DEFINICIONES = [
  { id: "no-me-gusta", texto: "No me gusta", x: 20, y: 1030, ancho: 190, alto: 48 },
  { id: "me-encanta", texto: "Me encanta", x: 226, y: 1030, ancho: 190, alto: 48 },
  { id: "me-emociona", texto: "Me emociona", x: 432, y: 1030, ancho: 190, alto: 48 },
  { id: "me-hace-reir", texto: "Me hace reír", x: 638, y: 1030, ancho: 190, alto: 48 },
  { id: "me-calienta", texto: "Me calienta", x: 20, y: 1090, ancho: 190, alto: 48 },
  { id: "indice", texto: "Índice", x: 226, y: 1090, ancho: 190, alto: 48 },
  { id: "eliminar", texto: "Eliminar", x: 432, y: 1090, ancho: 190, alto: 48 },
  { id: "galeria", texto: "Galería", x: 752, y: 1074, ancho: 76, alto: 76 }
];

const paginasRegistradas = new Map();
let paginaActiva = -1;
let panelEditor = null;
let selectorElemento = null;
let selectorModo = null;
let selectorPaso = null;

function copiar(objeto) {
  return JSON.parse(JSON.stringify(objeto));
}

function leerConfiguracion(plantilla) {
  const base = Object.fromEntries(
    DEFINICIONES.map(item => [item.id, {
      x: item.x, y: item.y, ancho: item.ancho, alto: item.alto
    }])
  );
  base.fotografia = { x: 0, y: 0, ancho: 0, alto: 0 };

  if (plantilla === "foto" || plantilla === "recuerdo") {
    Object.assign(base, {
      "no-me-gusta": { x: 154, y: 757, ancho: 511, alto: 66 },
      "me-encanta": { x: 151, y: 660, ancho: 515, alto: 68 },
      "me-emociona": { x: 151, y: 851, ancho: 510, alto: 68 },
      "me-hace-reir": { x: 153, y: 945, ancho: 515, alto: 68 },
      "me-calienta": { x: 150, y: 1040, ancho: 515, alto: 73 },
      "indice": { x: 46, y: 1159, ancho: 223, alto: 75 },
      "eliminar": { x: 539, y: 1155, ancho: 255, alto: 73 },
      "galeria": { x: 137, y: 84, ancho: 536, alto: 276 },
      "fotografia": { x: 7, y: 5, ancho: 0, alto: 0 }
    });

    const marca = `${CLAVE}-${plantilla}-json-horizontal-aplicado`;
    if (localStorage.getItem(marca) !== "1") {
      localStorage.removeItem(`${CLAVE}-${plantilla}`);
      localStorage.setItem(marca, "1");
    }
  }

  if (plantilla === "fotoVertical" || plantilla === "recuerdoVertical") {
    Object.assign(base, {
      "no-me-gusta": { x: 150, y: 759, ancho: 505, alto: 68 },
      "me-encanta": { x: 151, y: 660, ancho: 505, alto: 73 },
      "me-emociona": { x: 152, y: 855, ancho: 510, alto: 68 },
      "me-hace-reir": { x: 158, y: 950, ancho: 500, alto: 68 },
      "me-calienta": { x: 150, y: 1050, ancho: 505, alto: 68 },
      "indice": { x: 51, y: 1165, ancho: 215, alto: 73 },
      "eliminar": { x: 547, y: 1160, ancho: 235, alto: 68 },
      "galeria": { x: 142, y: 79, ancho: 281, alto: 451 },
      "fotografia": { x: 6, y: 0, ancho: 0, alto: 5 }
    });

    const marca = `${CLAVE}-${plantilla}-json-vertical-aplicado`;
    if (localStorage.getItem(marca) !== "1") {
      localStorage.removeItem(`${CLAVE}-${plantilla}`);
      localStorage.setItem(marca, "1");
    }
  }


  try {
    const guardada = JSON.parse(
      localStorage.getItem(`${CLAVE}-${plantilla}`) || "{}"
    );

    for (const id of Object.keys(base)) {
      const p = guardada[id];
      if (!p) continue;
      for (const propiedad of ["x", "y", "ancho", "alto"]) {
        const valor = Number(p[propiedad]);
        if (Number.isFinite(valor)) base[id][propiedad] = valor;
      }
    }
  } catch (error) {
    console.warn("No se pudo leer la configuración del editor:", error);
  }

  return base;
}

function guardarConfiguracion(plantilla, configuracion) {
  localStorage.setItem(
    `${CLAVE}-${plantilla}`,
    JSON.stringify(configuracion)
  );
}

function aplicarPosicion(boton, posicion) {
  boton.style.left = `${posicion.x / ANCHO * 100}%`;
  boton.style.top = `${posicion.y / ALTO * 100}%`;
  boton.style.width = `${posicion.ancho / ANCHO * 100}%`;
  boton.style.height = `${posicion.alto / ALTO * 100}%`;
}

function actualizarSeleccion() {
  const pagina = paginasRegistradas.get(paginaActiva);
  if (!pagina || !selectorElemento) return;

  pagina.botones.forEach(boton => {
    const seleccionado = boton.dataset.editorElemento === selectorElemento.value;
    boton.classList.toggle("diario-editor-seleccionado", seleccionado);
  });

  if (pagina.fotografia) {
    pagina.fotografia.classList.toggle(
      "diario-editor-foto-seleccionada",
      selectorElemento.value === "fotografia"
    );
  }
}

function mostrarGaleria(entrada) {
  const fuente = entrada?.fotoData || entrada?.foto;
  if (!fuente) {
    alert("Esta entrada no tiene ninguna fotografía.");
    return;
  }

  let src = fuente;
  let temporal = false;

  if (fuente instanceof Blob) {
    src = URL.createObjectURL(fuente);
    temporal = true;
  }

  const fondo = document.createElement("div");
  fondo.className = "diario-galeria-nueva";

  const cerrar = document.createElement("button");
  cerrar.type = "button";
  cerrar.className = "diario-galeria-cerrar";
  cerrar.textContent = "×";
  cerrar.setAttribute("aria-label", "Cerrar galería");

  const imagen = document.createElement("img");
  imagen.src = src;
  imagen.alt = "Fotografía de esta entrada";

  const terminar = () => {
    fondo.remove();
    if (temporal) URL.revokeObjectURL(src);
  };

  cerrar.addEventListener("click", terminar);
  fondo.addEventListener("click", evento => {
    if (evento.target === fondo) terminar();
  });

  fondo.append(imagen, cerrar);
  document.body.append(fondo);
}

export function reiniciarEditorPlantillas() {
  paginasRegistradas.clear();
  paginaActiva = -1;
  if (panelEditor) panelEditor.hidden = true;
}

export function crearBotonesPlantilla(pagina, plantilla, entrada, acciones, indice) {
  if (!PLANTILLAS.includes(plantilla)) return;

  const configuracion = leerConfiguracion(plantilla);
  const botones = [];

  for (const definicion of DEFINICIONES) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "diario-boton-nuevo";
    boton.dataset.editorElemento = definicion.id;
    boton.dataset.plantilla = plantilla;
    boton.textContent = "";
    boton.setAttribute("aria-label", definicion.texto);

    if (definicion.id === "galeria") {
      boton.classList.add("diario-boton-nueva-galeria");
    }

    aplicarPosicion(boton, configuracion[definicion.id]);

    boton.addEventListener("click", async evento => {
      evento.stopPropagation();

      if (definicion.id === "galeria") {
        mostrarGaleria(entrada);
        return;
      }

      try {
        const accion = acciones?.[definicion.id];
        if (accion) await accion();
      } catch (error) {
        console.error(`No se pudo ejecutar ${definicion.texto}:`, error);
        alert(error?.message || `No se pudo completar: ${definicion.texto}.`);
      }
    });

    pagina.append(boton);
    botones.push(boton);
  }

  paginasRegistradas.set(indice, { pagina, plantilla, botones, fotografia: null });
}

export function registrarFotoPlantilla(pagina, fotografia) {
  if (!pagina || !fotografia) return;

  const indice = [...paginasRegistradas.entries()]
    .find(([, registro]) => registro.pagina === pagina)?.[0];

  if (indice === undefined) return;

  const registro = paginasRegistradas.get(indice);
  registro.fotografia = fotografia;

  const configuracion = leerConfiguracion(registro.plantilla);
  const desplazamiento = configuracion.fotografia || { x: 0, y: 0 };

  fotografia.style.translate = `${desplazamiento.x}px ${desplazamiento.y}px`;
  fotografia.style.transformOrigin = "top left";

  const aplicarEscala = () => {
    const ancho = fotografia.offsetWidth;
    const alto = fotografia.offsetHeight;

    if (ancho <= 0 || alto <= 0) return false;

    const escalaX = 1 + (desplazamiento.ancho || 0) / ancho;
    const escalaY = 1 + (desplazamiento.alto || 0) / alto;

    fotografia.style.scale =
      `${Math.max(0.05, escalaX)} ${Math.max(0.05, escalaY)}`;

    return true;
  };

  if (aplicarEscala()) return;

  if (typeof ResizeObserver !== "undefined") {
    const observador = new ResizeObserver(() => {
      if (aplicarEscala()) observador.disconnect();
    });

    observador.observe(fotografia);
    observador.observe(pagina);
  } else {
    let intentos = 0;

    const esperarMedidas = () => {
      if (aplicarEscala() || ++intentos >= 300) return;
      requestAnimationFrame(esperarMedidas);
    };

    requestAnimationFrame(esperarMedidas);
  }
}

function aplicarCambio(direccion) {
  const registro = paginasRegistradas.get(paginaActiva);
  if (!registro || !selectorElemento || !selectorModo || !selectorPaso) return;

  const id = selectorElemento.value;
  const modo = selectorModo.value;
  const paso = Number(selectorPaso.value);
  const configuracion = leerConfiguracion(registro.plantilla);

  if (id === "fotografia") {
    if (!registro.fotografia) return;

    const p = configuracion.fotografia;
    const foto = registro.fotografia;

    if (modo === "mover") {
      if (direccion === "arriba") p.y -= paso;
      if (direccion === "abajo") p.y += paso;
      if (direccion === "izquierda") p.x -= paso;
      if (direccion === "derecha") p.x += paso;
    } else {
      const signo = modo === "aumentar" ? 1 : -1;

      if (direccion === "arriba") {
        p.y -= paso * signo;
        p.alto += paso * signo;
      } else if (direccion === "abajo") {
        p.alto += paso * signo;
      } else if (direccion === "izquierda") {
        p.x -= paso * signo;
        p.ancho += paso * signo;
      } else if (direccion === "derecha") {
        p.ancho += paso * signo;
      }
    }

    const escalaX = 1 + p.ancho / Math.max(1, foto.offsetWidth);
    const escalaY = 1 + p.alto / Math.max(1, foto.offsetHeight);

    if (escalaX <= 0.05 || escalaY <= 0.05) {
      p.ancho = Math.max(p.ancho, -foto.offsetWidth * 0.95);
      p.alto = Math.max(p.alto, -foto.offsetHeight * 0.95);
    }

    guardarConfiguracion(registro.plantilla, configuracion);

    for (const hoja of paginasRegistradas.values()) {
      if (hoja.plantilla !== registro.plantilla || !hoja.fotografia) continue;

      const imagen = hoja.fotografia;
      imagen.style.transformOrigin = "top left";
      imagen.style.translate = `${p.x}px ${p.y}px`;
      imagen.style.scale =
        `${Math.max(0.05, 1 + p.ancho / Math.max(1, imagen.offsetWidth))} ` +
        `${Math.max(0.05, 1 + p.alto / Math.max(1, imagen.offsetHeight))}`;
    }
    return;
  }

  const p = configuracion[id];
  if (!p) return;

  const original = { ...p };

  if (modo === "mover") {
    if (direccion === "arriba") p.y -= paso;
    if (direccion === "abajo") p.y += paso;
    if (direccion === "izquierda") p.x -= paso;
    if (direccion === "derecha") p.x += paso;
  } else {
    const signo = modo === "aumentar" ? 1 : -1;

    if (direccion === "arriba") {
      p.y -= paso * signo;
      p.alto += paso * signo;
    } else if (direccion === "abajo") {
      p.alto += paso * signo;
    } else if (direccion === "izquierda") {
      p.x -= paso * signo;
      p.ancho += paso * signo;
    } else if (direccion === "derecha") {
      p.ancho += paso * signo;
    }
  }

  p.ancho = Math.max(12, p.ancho);
  p.alto = Math.max(12, p.alto);
  p.x = Math.max(0, Math.min(ANCHO - p.ancho, p.x));
  p.y = Math.max(0, Math.min(ALTO - p.alto, p.y));

  if (p.ancho < 12 || p.alto < 12) {
    configuracion[id] = original;
    return;
  }

  guardarConfiguracion(registro.plantilla, configuracion);

  for (const hoja of paginasRegistradas.values()) {
    if (hoja.plantilla !== registro.plantilla) continue;
    const boton = hoja.botones.find(item => item.dataset.editorElemento === id);
    if (boton) aplicarPosicion(boton, p);
  }
}

function descargarJSON() {
  const registro = paginasRegistradas.get(paginaActiva);
  if (!registro) return;

  const plantilla = registro.plantilla;
  const datos = {
    version: 1,
    plantilla,
    anchoBase: ANCHO,
    altoBase: ALTO,
    elementos: leerConfiguracion(plantilla)
  };

  const url = URL.createObjectURL(new Blob(
    [JSON.stringify(datos, null, 2)],
    { type: "application/json" }
  ));

  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `diario-${plantilla}.json`;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function construirEditor(contenedor) {
  const enlaceCSS = document.createElement("link");
  enlaceCSS.rel = "stylesheet";
  enlaceCSS.href = "/css/diario-editor-plantillas.css";
  if (!document.querySelector('link[href="/css/diario-editor-plantillas.css"]')) {
    document.head.append(enlaceCSS);
  }

  panelEditor = document.createElement("section");
  panelEditor.id = "diario-editor-plantillas";
  panelEditor.hidden = true;
  panelEditor.innerHTML = `
    <div class="diario-editor-fila">
      <select data-modo aria-label="Modo de edición">
        <option value="mover">Mover</option>
        <option value="aumentar">Aumentar</option>
        <option value="disminuir">Disminuir</option>
      </select>
      <select data-paso aria-label="Incremento">
        <option value="1">1 px</option>
        <option value="3" selected>3 px</option>
        <option value="5">5 px</option>
      </select>
      <select data-elemento aria-label="Elemento que editar"></select>
      <button type="button" data-descargar>Descargar JSON</button>
    </div>
    <div class="diario-editor-fila diario-editor-flechas">
      <button type="button" data-dir="arriba" aria-label="Arriba">↑</button>
      <button type="button" data-dir="abajo" aria-label="Abajo">↓</button>
      <button type="button" data-dir="izquierda" aria-label="Izquierda">←</button>
      <button type="button" data-dir="derecha" aria-label="Derecha">→</button>
    </div>
  `;

  selectorModo = panelEditor.querySelector("[data-modo]");
  selectorPaso = panelEditor.querySelector("[data-paso]");
  selectorElemento = panelEditor.querySelector("[data-elemento]");

  DEFINICIONES.forEach(item => {
    const opcion = document.createElement("option");
    opcion.value = item.id;
    opcion.textContent = item.texto;
    selectorElemento.append(opcion);
  });

  const opcionFoto = document.createElement("option");
  opcionFoto.value = "fotografia";
  opcionFoto.textContent = "Fotografía";
  selectorElemento.append(opcionFoto);

  selectorElemento.addEventListener("change", actualizarSeleccion);

  panelEditor.querySelectorAll("[data-dir]").forEach(boton => {
    boton.addEventListener("click", () => aplicarCambio(boton.dataset.dir));
  });

  panelEditor.querySelector("[data-descargar]").addEventListener("click", descargarJSON);

  contenedor.append(panelEditor);
}

export function iniciarEditorPlantillas(contenedor) {
  if (panelEditor) {
    panelEditor.remove();
    panelEditor = null;
  }
}

export function seleccionarPaginaEditorPlantillas(indice) {
  paginaActiva = Number(indice);
}
