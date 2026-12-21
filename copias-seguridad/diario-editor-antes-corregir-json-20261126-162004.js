import "../css/diario-editor-plantillas.css";
import { guardarPosicionGaleria } from "./diario-sync.js";
import { auth } from "./firebase.js";
import { onAuthStateChanged } from "firebase/auth";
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

const CORREO_EDITOR_GALERIA = "carlitos.bdn2401@gmail.com";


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
      "no-me-gusta": { x: 154, y: 782, ancho: 511, alto: 66 },
      "me-encanta": { x: 151, y: 685, ancho: 515, alto: 68 },
      "me-emociona": { x: 151, y: 876, ancho: 510, alto: 68 },
      "me-hace-reir": { x: 153, y: 970, ancho: 515, alto: 68 },
      "me-calienta": { x: 150, y: 1065, ancho: 515, alto: 73 },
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

function fechaOrdenGaleria(entrada) {
  if (Number.isFinite(entrada.creadoMs)) return entrada.creadoMs;
  if (entrada.creado?.toMillis) return entrada.creado.toMillis();

  if (entrada.fecha) {
    const partes = entrada.fecha.split("/");
    if (partes.length === 3) {
      return new Date(+partes[2], +partes[1] - 1, +partes[0]).getTime() || 0;
    }
  }

  return 0;
}

async function cargarFotosGaleria(recuperarEntradas, tipo) {
  if (typeof recuperarEntradas !== "function") return [];

  const todas = await recuperarEntradas();

  const candidatas = todas
    .filter(entrada =>
      entrada.tipo === tipo && (entrada.fotoData || entrada.foto)
    )
    .sort((a, b) => fechaOrdenGaleria(a) - fechaOrdenGaleria(b));

  const fotos = [];

  for (const entrada of candidatas) {
    const fuente = entrada.fotoData || entrada.foto;
    let src = fuente;
    let temporal = false;

    if (fuente instanceof Blob) {
      src = URL.createObjectURL(fuente);
      temporal = true;
    }

    try {
      const medidas = await new Promise((resolve, reject) => {
        const imagen = new Image();
        imagen.onload = () => resolve({
          ancho: imagen.naturalWidth,
          alto: imagen.naturalHeight
        });
        imagen.onerror = reject;
        imagen.src = src;
      });

      if (medidas.ancho && medidas.alto) {
        fotos.push({
          entrada,
          src,
          temporal,
          orden: fotos.length,
          anchoOriginal: medidas.ancho,
          altoOriginal: medidas.alto,
          galeriaPosicion: entrada.galeriaPosicion || null
        });
      } else if (temporal) {
        URL.revokeObjectURL(src);
      }
    } catch {
      if (temporal) URL.revokeObjectURL(src);
    }
  }

  return fotos;
}

function cajaGaleria(foto, escala) {
  const anchoOriginal = Number(foto.anchoOriginal || 0);
  const altoOriginal = Number(foto.altoOriginal || 0);

  const proporcion = anchoOriginal > 0 && altoOriginal > 0
    ? anchoOriginal / altoOriginal
    : 1;

  const incremento = Math.round(20 * escala);

  if (proporcion > 1.05) {
    return {
      w: 446 + incremento,
      h: 236 + incremento
    };
  }

  if (proporcion < 0.95) {
    return {
      w: 236 + incremento,
      h: 446 + incremento
    };
  }

  return {
    w: 236 + incremento,
    h: 236 + incremento
  };
}

function seSolapan(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
}

function contieneRectangulo(a, b) {
  return b.x >= a.x &&
    b.y >= a.y &&
    b.x + b.w <= a.x + a.w &&
    b.y + b.h <= a.y + a.h;
}

function empaquetarGaleria(fotos, escala, altoDisponible) {
  const libres = [{ x: 0, y: 0, w: 618, h: altoDisponible }];
  const colocadas = [];
  const pendientes = [];

  const ordenadas = [...fotos].map(foto => ({
    foto,
    ...cajaGaleria(foto, escala)
  })).sort((a, b) => (b.w * b.h) - (a.w * a.h));

  for (const elemento of ordenadas) {
    let mejor = null;
    let mejorCorto = Infinity;
    let mejorLargo = Infinity;

    for (const hueco of libres) {
      if (elemento.w + 10 > hueco.w || elemento.h + 10 > hueco.h) continue;

      const restoW = hueco.w - elemento.w - 10;
      const restoH = hueco.h - elemento.h - 10;
      const corto = Math.min(restoW, restoH);
      const largo = Math.max(restoW, restoH);

      if (corto < mejorCorto ||
          (corto === mejorCorto && largo < mejorLargo)) {
        mejor = hueco;
        mejorCorto = corto;
        mejorLargo = largo;
      }
    }

    if (!mejor) {
      pendientes.push(elemento.foto);
      continue;
    }

    const usado = {
      x: mejor.x,
      y: mejor.y,
      w: elemento.w + 10,
      h: elemento.h + 10
    };

    colocadas.push({
      foto: elemento.foto,
      x: usado.x + 5,
      y: usado.y + 5,
      w: elemento.w,
      h: elemento.h
    });

    const nuevos = [];

    for (const libre of libres) {
      if (!seSolapan(libre, usado)) {
        nuevos.push(libre);
        continue;
      }

      if (usado.x > libre.x) {
        nuevos.push({
          x: libre.x, y: libre.y,
          w: usado.x - libre.x, h: libre.h
        });
      }

      if (usado.x + usado.w < libre.x + libre.w) {
        nuevos.push({
          x: usado.x + usado.w, y: libre.y,
          w: libre.x + libre.w - usado.x - usado.w,
          h: libre.h
        });
      }

      if (usado.y > libre.y) {
        nuevos.push({
          x: libre.x, y: libre.y,
          w: libre.w, h: usado.y - libre.y
        });
      }

      if (usado.y + usado.h < libre.y + libre.h) {
        nuevos.push({
          x: libre.x, y: usado.y + usado.h,
          w: libre.w,
          h: libre.y + libre.h - usado.y - usado.h
        });
      }
    }

    for (let i = nuevos.length - 1; i >= 0; i--) {
      let eliminado = false;

      for (let j = 0; j < nuevos.length; j++) {
        if (i !== j && contieneRectangulo(nuevos[j], nuevos[i])) {
          eliminado = true;
          break;
        }
      }

      if (eliminado) nuevos.splice(i, 1);
    }

    libres.splice(0, libres.length, ...nuevos);
  }

  return { colocadas, pendientes };
}

function distribuirGaleria(fotos, altoDisponible) {
  const paginas = [];
  let pendientes = [...fotos];

  while (pendientes.length) {
    let mejor = null;

    // Se aprovecha primero el tamaño máximo y se reduce
    // progresivamente hasta el mínimo acordado.
    for (const escala of [1, 0.8, 0.6, 0.4, 0.2, 0]) {
      const resultado = empaquetarGaleria(pendientes, escala, altoDisponible);

      if (!mejor ||
          resultado.colocadas.length > mejor.colocadas.length ||
          (resultado.colocadas.length === mejor.colocadas.length &&
           escala > mejor.escala)) {
        mejor = { ...resultado, escala };
      }
    }

    if (!mejor || !mejor.colocadas.length) {
      throw new Error("No se ha podido distribuir una fotografía.");
    }

    mejor.colocadas.sort((a, b) => a.foto.orden - b.foto.orden);
    paginas.push(mejor.colocadas);
    pendientes = mejor.pendientes;
  }

  return paginas;
}

function crearMarcoFotoGaleria(foto, posicion) {
  const marcoFoto = document.createElement("div");
  const proporcionFoto =
    Number(foto.anchoOriginal) / Number(foto.altoOriginal);

  marcoFoto.style.cssText =
    `position:absolute;left:${((35 + posicion.x) / 688) * 100}%;` +
    `top:${-200 + (530 * (window.innerHeight + 320) / 1536) + (posicion.y * window.innerHeight / 1536)}px;` +
    `width:${(posicion.w / 688) * 100}%;` +
    `height:${(posicion.h / 1536) * 100}%;` +
    "box-sizing:border-box;overflow:visible;pointer-events:none;";

  const imagen = document.createElement("img");
  imagen.src = foto.src;
  imagen.alt = "Fotografía de nuestra galería";

  imagen.style.setProperty("display", "block", "important");
  imagen.style.setProperty("width", "100%", "important");
  imagen.style.setProperty("height", "100%", "important");
  imagen.style.setProperty("max-width", "none", "important");
  imagen.style.setProperty("max-height", "none", "important");
  imagen.style.setProperty("object-fit", "contain", "important");
  imagen.style.setProperty("object-position", "center", "important");
  imagen.style.setProperty("border-radius", "0", "important");
  imagen.style.setProperty("clip-path", "none", "important");
  imagen.style.setProperty("-webkit-clip-path", "none", "important");
  imagen.style.setProperty("margin", "0", "important");

  const recorte = document.createElement("div");
  recorte.style.cssText =
    "position:absolute;left:0;top:0;width:100%;height:100%;" +
    "overflow:hidden;border-radius:5px;isolation:isolate;";

  if (proporcionFoto < 1) {
    recorte.style.setProperty("left", "10px");
    recorte.style.setProperty("top", "10px");
    recorte.style.setProperty("width", "calc(100% - 20px)");
    recorte.style.setProperty("height", "calc(100% - 20px)");
  }

  imagen.style.setProperty("position", "absolute", "important");
  imagen.style.setProperty("left", "0", "important");
  imagen.style.setProperty("top", "0", "important");
  imagen.style.setProperty("width", "100%", "important");
  imagen.style.setProperty("height", "100%", "important");

  recorte.append(imagen);
  marcoFoto.append(recorte);

  const borde = document.createElement("div");

  const proporcionCaja = posicion.w / posicion.h;

  let anchoBorde = 100;
  let altoBorde = 100;
  let reducirAncho = 0;
  let reducirAlto = 0;

  if (proporcionFoto < 1) {
    if (proporcionFoto > proporcionCaja) {
      altoBorde = (proporcionCaja / proporcionFoto) * 100;
    } else {
      anchoBorde = (proporcionFoto / proporcionCaja) * 100;
    }
    reducirAncho = 20;
  } else if (proporcionFoto > proporcionCaja) {
    altoBorde = (proporcionCaja / proporcionFoto) * 100;
    reducirAlto = -20;
  } else {
    anchoBorde = (proporcionFoto / proporcionCaja) * 100;
    reducirAncho = 20;
  }

  borde.style.cssText =
    `position:absolute;left:50%;top:50%;` +
    `width:calc(${anchoBorde}% - ${reducirAncho}px);` +
    `height:calc(${altoBorde}% - ${reducirAlto}px);` +
    "transform:translate(-50%,-50%);box-sizing:border-box;" +
    "border:3px solid transparent;border-radius:8px;" +
    "background:linear-gradient(135deg,#B38F27 0%,#F3E5AB 28%,#D4AF37 58%,#9A7B1C 100%) border-box;" +
    "pointer-events:none;z-index:2;";

  borde.style.setProperty(
    "-webkit-mask",
    "linear-gradient(#fff 0 0) padding-box,linear-gradient(#fff 0 0) border-box"
  );
  borde.style.setProperty("-webkit-mask-composite", "xor");
  borde.style.setProperty("mask-composite", "exclude");

  marcoFoto.append(borde);
  return marcoFoto;
}

function crearPanelEditorGaleria(elementosEditor = []) {
  const panel = document.createElement("details");
  panel.className = "editor-galeria-panel";

  const titulo = document.createElement("summary");
  titulo.textContent = "⚙️ Editar galería";

  const contenido = document.createElement("div");
  contenido.className = "editor-galeria-contenido";

  const crearSelector = (etiqueta, opciones, valor) => {
    const grupo = document.createElement("label");
    grupo.className = "editor-galeria-grupo";

    const texto = document.createElement("span");
    texto.textContent = etiqueta;

    const selector = document.createElement("select");
    for (const opcion of opciones) {
      const elemento = document.createElement("option");
      elemento.value = opcion[0];
      elemento.textContent = opcion[1];
      selector.append(elemento);
    }
    selector.value = valor;
    grupo.append(texto, selector);
    return { grupo, selector };
  };

  const elemento = crearSelector("Elemento", [
    ["ambos", "Marco y foto"],
    ["foto", "Foto"],
    ["marco", "Marco"]
  ], "ambos");

  const paso = crearSelector("Paso", [
    ["1", "1 píxel"],
    ["3", "3 píxeles"],
    ["5", "5 píxeles"]
  ], "1");

  const operacion = crearSelector("Operación", [
    ["mover", "Mover"],
    ["aumentar", "Aumentar"],
    ["disminuir", "Disminuir"]
  ], "mover");

  contenido.append(elemento.grupo, paso.grupo, operacion.grupo);

  const flechas = document.createElement("div");
  flechas.className = "editor-galeria-flechas";

  for (const [direccion, simbolo] of [
    ["arriba", "↑"],
    ["izquierda", "←"],
    ["abajo", "↓"],
    ["derecha", "→"]
  ]) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.dataset.direccionGaleria = direccion;
    boton.textContent = simbolo;
    boton.setAttribute("aria-label", direccion);
    flechas.append(boton);
  }

  const guardar = document.createElement("button");
  guardar.type = "button";
  guardar.className = "editor-galeria-guardar";
  guardar.textContent = "Guardar coordenadas y tamaños";

  contenido.append(flechas, guardar);
  panel.append(titulo, contenido);

  // SELECCIÓN DE FOTOGRAFÍAS
  let seleccionado = null;

  const cajaRelativa = (nodo, padre) => {
    const r = nodo.getBoundingClientRect();
    const p = padre.getBoundingClientRect();
    return {
      x: r.left - p.left,
      y: r.top - p.top,
      w: r.width,
      h: r.height
    };
  };

  const aplicarCaja = (nodo, caja) => {
    nodo.style.setProperty("position", "absolute", "important");
    nodo.style.setProperty("left", `${caja.x}px`, "important");
    nodo.style.setProperty("top", `${caja.y}px`, "important");
    nodo.style.setProperty("width", `${caja.w}px`, "important");
    nodo.style.setProperty("height", `${caja.h}px`, "important");
    nodo.style.setProperty("transform", "none", "important");
  };

  for (const item of elementosEditor) {
    item.marcoFoto.style.setProperty("pointer-events", "auto", "important");

    item.marcoFoto.addEventListener("click", evento => {
      evento.stopPropagation();

      if (seleccionado) {
        seleccionado.marcoFoto.style.outline = "";
      }

      seleccionado = item;
      seleccionado.marcoFoto.style.outline = "2px dashed #d4af37";
    });
  }

  // FUNCIONAMIENTO DE LAS CUATRO FLECHAS
  const moverFlecha = direccion => {
    if (!seleccionado) {
      alert("Selecciona primero una fotografía.");
      return;
    }

    const modo = elemento.selector.value;
    const operacionActual = operacion.selector.value;
    const cantidad = Number(paso.selector.value);

    let objetivo;
    let padre;

    if (modo === "ambos") {
      objetivo = seleccionado.marcoFoto;
      padre = objetivo.parentElement;
    } else if (modo === "foto") {
      objetivo = seleccionado.recorte;
      padre = seleccionado.marcoFoto;
    } else {
      objetivo = seleccionado.borde;
      padre = seleccionado.marcoFoto;
    }

    const caja = cajaRelativa(objetivo, padre);
    const signo = operacionActual === "disminuir" ? -1 : 1;

    if (operacionActual === "mover") {
      if (direccion === "arriba") caja.y -= cantidad;
      if (direccion === "abajo") caja.y += cantidad;
      if (direccion === "izquierda") caja.x -= cantidad;
      if (direccion === "derecha") caja.x += cantidad;
    } else {
      if (direccion === "arriba") {
        caja.y -= cantidad * signo;
        caja.h += cantidad * signo;
      }
      if (direccion === "abajo") {
        caja.h += cantidad * signo;
      }
      if (direccion === "izquierda") {
        caja.x -= cantidad * signo;
        caja.w += cantidad * signo;
      }
      if (direccion === "derecha") {
        caja.w += cantidad * signo;
      }
    }

    if (caja.w < 2 || caja.h < 2) return;
    aplicarCaja(objetivo, caja);
  };

  panel.querySelectorAll("[data-direccion-galeria]").forEach(boton => {
    boton.addEventListener("click", evento => {
      evento.stopPropagation();
      moverFlecha(boton.dataset.direccionGaleria);
    });
  });

  // GUARDAR EN LA APLICACIÓN Y DESCARGAR EL JSON
  guardar.addEventListener("click", async evento => {
    evento.stopPropagation();

    const fotografias = [];
    const baseTop = -200 + (530 * (window.innerHeight + 320) / 1536);

    try {
      for (const item of elementosEditor) {
        const caja = cajaRelativa(
          item.marcoFoto,
          item.marcoFoto.parentElement
        );

        const posicion = {
          ...item.posicion,
          x: (caja.x / window.innerWidth) * 688 - 35,
          y: ((caja.y - baseTop) * 1536) / window.innerHeight,
          w: (caja.w / window.innerWidth) * 688,
          h: (caja.h / window.innerHeight) * 1536
        };

        const registro = {
          pagina: item.pagina,
          posicion,
          foto: cajaRelativa(item.recorte, item.marcoFoto),
          marco: cajaRelativa(item.borde, item.marcoFoto)
        };

        fotografias.push({
          identificador: String(
            item.foto.cloudId || item.foto.localId ||
            item.foto.id || item.foto.src || ""
          ),
          ...registro
        });

        const entrada = item.foto.entrada || item.foto;
        await guardarPosicionGaleria(entrada, {
          ...posicion,
          editorGaleria: {
            foto: registro.foto,
            marco: registro.marco
          }
        });
      }

      const documento = {
        version: 1,
        fecha: new Date().toISOString(),
        fotografias
      };

      const blob = new Blob(
        [JSON.stringify(documento, null, 2)],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "coordenadas-galeria.json";
      document.body.append(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      alert("Coordenadas guardadas y archivo JSON descargado.");
    } catch (error) {
      console.error("Error guardando las coordenadas:", error);
      alert("Error al guardar: " + error.message);
    }
  });

  panel.addEventListener("click", evento => evento.stopPropagation());

  return panel;
}

async function mostrarGaleria(plantilla, recuperarEntradas) {
  const esRecuerdo = plantilla === "recuerdo" || plantilla === "recuerdoVertical";
  const tipo = esRecuerdo ? "recuerdo" : "foto";
  const src = esRecuerdo
    ? "/assets/diario/GaleriaRecuerdos.png"
    : "/assets/diario/GaleriaFotos.png";

  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const htmlOverflow = document.documentElement.style.overflow;
  const bodyEstilos = {
    position: document.body.style.position,
    top: document.body.style.top,
    left: document.body.style.left,
    width: document.body.style.width,
    overflow: document.body.style.overflow
  };

  document.documentElement.style.overflow = "hidden";
  document.body.style.position = "fixed";
  document.body.style.top = `-${scrollY}px`;
  document.body.style.left = `-${scrollX}px`;
  document.body.style.width = "100%";
  document.body.style.overflow = "hidden";

  const fondo = document.createElement("div");
  fondo.className = "diario-galeria-nueva";

  fondo.style.setProperty("position", "fixed", "important");
  fondo.style.setProperty("inset", "0", "important");
  fondo.style.setProperty("width", "100vw", "important");
  fondo.style.setProperty("height", "100dvh", "important");
  fondo.style.setProperty("z-index", "2147483647", "important");
  fondo.style.setProperty("display", "flex", "important");
  fondo.style.setProperty("align-items", "center", "important");
  fondo.style.setProperty("justify-content", "center", "important");
  fondo.style.setProperty(
    "background",
    'url("/assets/diario/fondo-aterciopelado-cereza.jpg") center center / cover no-repeat',
    "important"
  );
  fondo.style.setProperty("overflow", "hidden", "important");

  const terminar = () => {
    fondo.remove();

    for (const foto of fotos) {
      if (foto.temporal) URL.revokeObjectURL(foto.src);
    }

    document.documentElement.style.overflow = htmlOverflow;
    document.body.style.position = bodyEstilos.position;
    document.body.style.top = bodyEstilos.top;
    document.body.style.left = bodyEstilos.left;
    document.body.style.width = bodyEstilos.width;
    document.body.style.overflow = bodyEstilos.overflow;
    window.scrollTo(scrollX, scrollY);
  };

  let fotos = [];

  try {
    fotos = await cargarFotosGaleria(recuperarEntradas, tipo);


    const altoPantalla = window.visualViewport?.height || window.innerHeight;
    const altoDisponible = 600 * (altoPantalla + 320) / altoPantalla;

    const paginas = distribuirGaleria(fotos, altoDisponible);
    const elementosEditor = [];

    const pista = document.createElement("div");
    pista.style.cssText =
      "display:flex;width:100vw;height:100dvh;" +
      "overflow-x:auto;overflow-y:hidden;" +
      "scroll-snap-type:x mandatory;scrollbar-width:none;" +
      "overscroll-behavior-x:contain;";

    const totalPaginas = Math.max(1, paginas.length);

    for (let numero = 0; numero < totalPaginas; numero++) {
      const pagina = document.createElement("div");
      pagina.style.cssText =
        "position:relative;flex:0 0 100vw;width:100vw;height:100dvh;" +
        "display:flex;align-items:center;justify-content:center;" +
        "scroll-snap-align:start;";

      const marco = document.createElement("div");
      marco.style.setProperty("position", "relative", "important");
      marco.style.setProperty("height", "100dvh", "important");
      marco.style.setProperty("width", "100vw", "important");
      marco.style.setProperty("height", "100dvh", "important");
      marco.style.setProperty("overflow", "visible", "important");
      marco.style.setProperty("transform", "none", "important");

      const imagenFondo = document.createElement("img");
      imagenFondo.src = src;
      imagenFondo.alt = esRecuerdo ? "Galería de recuerdos" : "Galería de fotografías";
      imagenFondo.style.setProperty("display", "block", "important");
      imagenFondo.style.setProperty("position", "absolute", "important");
      imagenFondo.style.setProperty("left", "0", "important");
      imagenFondo.style.setProperty("top", "-200px", "important");
      imagenFondo.style.setProperty("bottom", "auto", "important");
      imagenFondo.style.setProperty("transform", "none", "important");
      imagenFondo.style.setProperty("width", "100%", "important");
      imagenFondo.style.setProperty("height", "calc(100dvh + 320px)", "important");
      imagenFondo.style.setProperty("max-width", "none", "important");
      imagenFondo.style.setProperty("max-height", "none", "important");
      imagenFondo.style.setProperty("object-fit", "fill", "important");

      const capaFotos = document.createElement("div");
      capaFotos.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";

      for (const posicion of (paginas[numero] || [])) {
        const marcoFoto = crearMarcoFotoGaleria(posicion.foto, posicion);
        const recorte = marcoFoto.children[0];
        const borde = marcoFoto.children[1];

        elementosEditor.push({
          foto: posicion.foto,
          posicion,
          marcoFoto,
          recorte,
          borde,
          pagina: numero
        });

        capaFotos.append(marcoFoto);
      }

      const cerrar = document.createElement("button");
      cerrar.type = "button";
      cerrar.className = "diario-galeria-cerrar";
      cerrar.textContent = "×";
      cerrar.setAttribute("aria-label", "Cerrar galería");
      cerrar.style.setProperty("position", "absolute", "important");
      cerrar.style.setProperty("top", "auto", "important");
      cerrar.style.setProperty("right", "auto", "important");
      cerrar.style.setProperty("left", "calc(14% - 30px)", "important");
      cerrar.style.setProperty("bottom", "calc(14% - 20px)", "important");
      cerrar.style.setProperty("z-index", "2147483647", "important");
      cerrar.style.setProperty("font-size", "36px", "important");
      cerrar.style.setProperty("padding-right", "80px", "important");
      cerrar.style.setProperty("padding-left", "30px", "important");
      cerrar.style.setProperty("color", "transparent", "important");
      cerrar.style.setProperty("opacity", "0", "important");
      cerrar.style.setProperty("background", "transparent", "important");
      cerrar.style.setProperty("border", "none", "important");
      cerrar.addEventListener("click", terminar);

      marco.append(imagenFondo, capaFotos, cerrar);
      pagina.append(marco);
      pista.append(pagina);
    }

    pista.addEventListener("click", evento => {
      if (evento.target === pista) terminar();
    });

    fondo.addEventListener("click", evento => {
      if (evento.target === fondo) terminar();
    });

    fondo.append(pista);
    if (auth.currentUser?.email?.trim().toLowerCase() === CORREO_EDITOR_GALERIA) {
      fondo.append(crearPanelEditorGaleria(elementosEditor));
    }
    document.body.append(fondo);

    console.info(
      `Galería ${tipo}: ${fotos.length} fotografías distribuidas en ${totalPaginas} página(s).`
    );
  } catch (error) {
    terminar();
    console.error("Error al construir la galería:", error);
    alert("No se ha podido cargar la galería.");
  }
}

export function reiniciarEditorPlantillas() {
  paginasRegistradas.clear();
  paginaActiva = -1;
  if (panelEditor) panelEditor.hidden = true;
}

export function crearBotonesPlantilla(pagina, plantilla, entrada, acciones, indice, recuperarEntradas) {
  if (!PLANTILLAS.includes(plantilla)) return;
  pagina.classList.add("diario-botones-invisibles");


  const configuracion = leerConfiguracion(plantilla);
  const botones = [];

  for (const definicion of DEFINICIONES) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "diario-boton-nuevo";
    boton.dataset.editorElemento = definicion.id;
    boton.dataset.plantilla = plantilla;
    boton.textContent = definicion.texto;
    boton.setAttribute("aria-label", definicion.texto);

    if (definicion.id === "galeria") {
      boton.classList.add("diario-boton-nueva-galeria");
    }

    aplicarPosicion(boton, configuracion[definicion.id]);

    boton.addEventListener("click", async evento => {
      evento.stopPropagation();

      if (definicion.id === "galeria") {
        mostrarGaleria(plantilla, recuperarEntradas).catch(error => {
          console.error('No se pudo abrir la galería:', error);
          alert('No se han podido cargar las fotografías.');
        });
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
