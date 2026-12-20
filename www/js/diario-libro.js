import { combinarEntradas, eliminarEntradaCompartida, compartirEntradaLocal, guardarReaccionDiario } from "./diario-sync.js";
import { ponerTextoConIconos } from "./iconos-texto.js";
import { auth } from "./firebase.js";
import {
  aplicarAjustePlantilla,
  cambiarPlantillaFormulario
} from "./diario-editor-presentacion.js";

import { crearEditorTextoNuevo } from "./diario-editor-texto-nuevo.js";
import { PageFlip } from "page-flip";
import {
  aplicarPosicionContenidoPlantilla,
  crearBotonesPlantilla,
  iniciarEditorPlantillas,
  seleccionarPaginaEditorPlantillas
} from "./diario-editor-plantillas.js";

const DB = "entre-nosotros-diario";
const TIPOS = ["recuerdo", "foto", "mensaje", "dedicatoria"];
const TITULOS = {
  recuerdo: "Nuestros recuerdos",
  foto: "Nuestras fotografías",
  mensaje: "Nuestros mensajes",
  dedicatoria: "Nuestras dedicatorias"
};
const CLASES_PLANTILLA = {
  recuerdo: "plantilla-libro-reh",
  recuerdoVertical: "plantilla-libro-rev",
  foto: "plantilla-libro-feh",
  fotoVertical: "plantilla-libro-fev",
  mensaje: "plantilla-libro-mensaje",
  dedicatoria: "plantilla-libro-dedi"
};
const MIEMBROS = [
  "BO9OTnpEPCSCrljTUjRfs2qu39i2",
  "j1mbdehEbCansXpAl3Awwc5azcB3"
];

let pageFlip = null;
let timer = null;
let abierto = false;
let generacion = 0;
let paginas = [];
let urlsFotos = [];
let indicePagina = 0;
let paginasApartados = {};
let navegacion = { tipo: "historia", numero: 0 };
let formularioActivo = false;
let datosFormulario = null;
let guardandoFormulario = false;

function abrirDB() {
  return new Promise((resolve, reject) => {
    const solicitud = indexedDB.open(DB, 1);
    solicitud.onupgradeneeded = () => {
      if (!solicitud.result.objectStoreNames.contains("entradas")) {
        solicitud.result.createObjectStore("entradas", {
          keyPath: "id",
          autoIncrement: true
        });
      }
    };
    solicitud.onsuccess = () => resolve(solicitud.result);
    solicitud.onerror = () => reject(solicitud.error);
  });
}

async function entradas() {
  const db = await abrirDB();
  const locales = await new Promise((resolve, reject) => {
    const solicitud = db.transaction("entradas").objectStore("entradas").getAll();
    solicitud.onsuccess = () => resolve(solicitud.result);
    solicitud.onerror = () => reject(solicitud.error);
  });
  db.close();

  try {
    const combinadas = await combinarEntradas(locales);
    return combinadas.sort((a, b) => fechaEntrada(b) - fechaEntrada(a));
  } catch (error) {
    console.error("Error al combinar las entradas:", error);
    return locales.sort((a, b) => fechaEntrada(b) - fechaEntrada(a));
  }
}

function fechaEntrada(e) {
  if (Number.isFinite(e.creadoMs)) return e.creadoMs;
  if (e.creado?.toMillis) return e.creado.toMillis();
  if (e.fecha) {
    const partes = e.fecha.split("/");
    if (partes.length === 3) {
      const fecha = new Date(+partes[2], +partes[1] - 1, +partes[0]);
      if (!Number.isNaN(fecha.getTime())) return fecha.getTime();
    }
  }
  return 0;
}

async function borrarEntrada(entrada) {
  if (entrada.cloudId) {
    await eliminarEntradaCompartida(entrada);
    return;
  }

  const db = await abrirDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction("entradas", "readwrite");
    tx.objectStore("entradas").delete(entrada.id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  db.close();
}

function crearPagina(clase = "") {
  const pagina = document.createElement("div");
  pagina.className = "page";
  pagina.style.cssText = "position:relative;box-sizing:border-box;";
  if (clase) pagina.classList.add(...clase.split(/\s+/).filter(Boolean));
  paginas.push(pagina);
  return pagina;
}

function texto(elemento, contenido) {
  ponerTextoConIconos(elemento, contenido || "");
  return elemento;
}

function boton(contenedor, nombre, accion, clase = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = clase;
  texto(b, nombre);
  b.addEventListener("click", accion);
  contenedor.append(b);
  return b;
}

function accionPie(pagina, nombre, accion, clase = "") {
  const pie = pagina.querySelector(".diario-pie-acciones") ||
    pagina.appendChild(Object.assign(document.createElement("div"), {
      className: "diario-pie-acciones"
    }));

  const b = document.createElement("button");
  b.type = "button";
  b.className = "diario-accion-texto " + clase;
  texto(b, nombre);
  b.addEventListener("click", accion);
  pie.append(b);
  return b;
}

function limpiarFormularioActual() {
  if (!datosFormulario) return;

  const tipo = datosFormulario.tipo;
  const pagina = datosFormulario.pagina;

  if (datosFormulario.invalidarFoto) datosFormulario.invalidarFoto();

  if (datosFormulario.previewUrl) {
    URL.revokeObjectURL(datosFormulario.previewUrl);
  }

  datosFormulario.texto = "";
  datosFormulario.foto = null;
  datosFormulario.previewUrl = null;

  if (!pagina) return;

  pagina.querySelector(".diario-editor-texto-nuevo")?.remove();
  pagina.querySelector(".diario-formulario-foto-preview")?.remove();
  pagina.querySelector(".diario-formulario-foto-marco")?.remove();
  pagina.querySelector(".diario-formulario-foto-fondo")?.remove();

  if (datosFormulario.selectorFoto) {
    datosFormulario.selectorFoto.value = "";
  }

  const botonEscribir = [...pagina.querySelectorAll(".diario-boton-transparente")]
    .find(b => b.getAttribute("aria-label") === "Escribir");

  if (botonEscribir) botonEscribir.style.pointerEvents = "auto";

  cambiarPlantillaFormulario(pagina, tipo);
  actualizarBotonesTransparentes(pagina, tipo);
}

let guardandoEntrada = false;

async function guardarFormularioActual(limpiarDespues = false) {
  if (!datosFormulario || guardandoEntrada) return;

  const textoGuardado = datosFormulario.texto || "";
  const fotoGuardada = datosFormulario.foto || null;

  if (!textoGuardado.trim() && !fotoGuardada) return;

  guardandoEntrada = true;

  try {
    const entrada = {
      tipo: datosFormulario.tipo,
      texto: textoGuardado,
      foto: fotoGuardada,
      incluirEnGaleria: true,
      fecha: new Date().toLocaleDateString("es-ES"),
      creadoMs: Date.now()
    };

    const db = await abrirDB();

    const guardada = await new Promise((resolve, reject) => {
      const tx = db.transaction("entradas", "readwrite");
      const solicitud = tx.objectStore("entradas").add(entrada);
      let id = null;

      solicitud.onsuccess = () => { id = solicitud.result; };
      solicitud.onerror = () => reject(solicitud.error);
      tx.oncomplete = () => resolve({ ...entrada, id });
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }).finally(() => db.close());

    compartirEntradaLocal(guardada).catch(error => {
      console.error("La entrada quedó guardada localmente, pero no se pudo sincronizar:", error);
    });

    if (limpiarDespues) limpiarFormularioActual();
  } finally {
    guardandoEntrada = false;
  }
}

async function guardarFormularioDesdeBoton() {
  try {
    await guardarFormularioActual(true);
  } catch (error) {
    console.error("No se pudo guardar la entrada:", error);
    alert("No se ha podido guardar. Tu contenido sigue abierto para que no lo pierdas.");
  }
}

async function volverIndice() {
  if (formularioActivo) {
    if (guardandoFormulario) return;
    guardandoFormulario = true;

    try {
      await guardarFormularioActual(false);

      formularioActivo = false;
      const formulario = document.getElementById("diario-formulario-contenido");

      if (datosFormulario?.previewUrl) {
        URL.revokeObjectURL(datosFormulario.previewUrl);
      }
      datosFormulario = null;

      if (formulario) {
        formulario.hidden = true;
        formulario.replaceChildren();
      }
    } catch (error) {
      console.error("No se pudo guardar el formulario:", error);
      alert("No se ha podido guardar. Tu contenido sigue abierto para que no lo pierdas.");
      return;
    } finally {
      guardandoFormulario = false;
    }
  }

  const animacion = document.getElementById("diario-animacion");
  const contenido = document.getElementById("diario-libro-contenido");
  const video = document.querySelector("#diario-animacion video");

  if (video) video.pause();
  if (contenido) contenido.hidden = true;
  if (animacion) animacion.hidden = false;
}

function crearPortada() {
  const p = crearPagina("diario-portada");
  const img = document.createElement("img");
  img.src = "/assets/diario/portada.png";
  img.alt = "Portada de nuestro diario";
  img.style.cssText = "width:100%;height:100%;object-fit:fill;display:block;";
  p.append(img);
}

function crearIndice() {
  const p = crearPagina("diario-pagina diario-indice");
  const img = document.createElement("img");
  img.src = "/assets/diario/indice.png?v=20261124-6";
  img.alt = "Índice de nuestro diario";
  img.style.cssText = "position:absolute;left:0;top:3px;width:100%;height:calc(100% - 3px);object-fit:fill;";
  p.append(img);

  const zonas = [
    { tipo: "recuerdo", left: 15, top: 43, width: 40, height: 14 },
    { tipo: "foto", left: 57, top: 43, width: 26, height: 14 },
    { tipo: "mensaje", left: 15, top: 59, width: 40, height: 14 },
    { tipo: "dedicatoria", left: 57, top: 59, width: 26, height: 14 }
  ];

  zonas.forEach(z => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "diario-zona";
    b.setAttribute("aria-label", TITULOS[z.tipo]);
    b.style.cssText = `
      position:absolute;left:${z.left}%;top:${z.top}%;
      width:${z.width}%;height:${z.height}%;
      opacity:0;background:transparent;border:0;padding:0;
      cursor:pointer;z-index:5;
    `;
    b.addEventListener("click", () => abrirApartado(z.tipo));
    p.append(b);
  });

  return p;
}

async function obtenerFotoDiaria(todas) {
  const candidatas = [];

  for (const entrada of todas) {
    const fuente = entrada.fotoData || entrada.foto;
    if (!fuente) continue;

    let src = fuente;
    if (fuente instanceof Blob) {
      src = URL.createObjectURL(fuente);
      urlsFotos.push(src);
    }

    const vertical = await new Promise(resolve => {
      const imagen = new Image();
      imagen.onload = () => resolve(imagen.naturalHeight > imagen.naturalWidth);
      imagen.onerror = () => resolve(false);
      imagen.src = src;
    });

    if (vertical) {
      candidatas.push({
        id: String(entrada.cloudId || entrada.id || entrada.creadoMs || fechaEntrada(entrada)),
        src
      });
    }
  }

  if (!candidatas.length) return "/assets/diario/foto-diaria.jpg";

  candidatas.sort((a, b) => a.id.localeCompare(b.id));

  const hoy = new Date();
  const claveDia = [
    hoy.getFullYear(),
    String(hoy.getMonth() + 1).padStart(2, "0"),
    String(hoy.getDate()).padStart(2, "0")
  ].join("-");

  const clave = "diario-foto-diaria-" + claveDia;
  const guardada = localStorage.getItem(clave);
  let elegida = candidatas.find(foto => foto.id === guardada);

  if (!elegida) {
    let semilla = 0;
    for (const caracter of claveDia) {
      semilla = (semilla * 31 + caracter.charCodeAt(0)) >>> 0;
    }
    elegida = candidatas[semilla % candidatas.length];
    localStorage.setItem(clave, elegida.id);
  }

  return elegida.src;
}

function crearPresentacion(fotoDiaria) {
  const p = crearPagina("diario-pagina diario-presentacion");

  const composicion = document.createElement("div");
  composicion.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;";

  const fondo = document.createElement("img");
  fondo.src = "/assets/diario/Fd1.png";
  fondo.alt = "";
  fondo.style.cssText = "position:absolute;left:0;top:-2px;width:100%;height:calc(100% + 12px);object-fit:fill;display:block;";
  composicion.append(fondo);

  const img = document.createElement("img");
  img.src = fotoDiaria || "/assets/diario/foto-diaria.jpg";
  img.alt = "Página de presentación de nuestro diario";
  img.style.cssText = 'display:block;position:absolute;left:14%;top:calc(28% + 10px);width:72%;height:calc(62% - 10px);max-width:none;object-fit:contain;margin:0;transform:scale(.96);transform-origin:center bottom;';
  composicion.append(img);

  const marco = document.createElement("img");
  marco.src = "/assets/diario/Pp.png";
  marco.alt = "";
  marco.style.cssText = 'display:block;position:absolute;left:14%;top:calc(24% + 25px);width:72%;height:calc(70% - 30px);max-width:none;object-fit:fill;pointer-events:none;z-index:2;margin:0';
  composicion.append(marco);

  p.append(composicion);
  return p;
}
function fotoEntrada(entrada, contenedor, plantilla) {
  const fuente = entrada.fotoData || entrada.foto;
  if (!fuente) return;

  let src = fuente;
  if (fuente instanceof Blob) {
    src = URL.createObjectURL(fuente);
    urlsFotos.push(src);
  }

  const posicion = posicionesBotonesFormulario(plantilla)["Añadir fotografías"];
  if (!posicion) return;

  const esVertical = plantilla === "fotoVertical" || plantilla === "recuerdoVertical";
  const desplazamientoX = plantilla === "recuerdo" ? 15 : plantilla === "fotoVertical" ? 4 : esVertical ? 2 : 10;
  const desplazamientoY = plantilla === "recuerdo" ? 13 : (plantilla === "fotoVertical" || plantilla === "recuerdoVertical") ? 5 : esVertical ? 7 : 20;

  contenedor.style.position = "relative";

  const marco = document.createElement("div");
  marco.className = "diario-foto-marco";
  marco.style.cssText =
    "position:absolute;left:calc(" + (posicion.x / 848 * 100) + "% + " + desplazamientoX + "px" + (esVertical ? "" : " - 6px") + ");" +
    "top:calc(" + (posicion.y / 1264 * 100) + "% + " + (desplazamientoY + (esVertical ? (plantilla === "recuerdoVertical" ? 8 : 12) : 5)) + "px);" +
    "width:" + (esVertical ? (posicion.ancho / 848 * 100) + "%" : plantilla === "recuerdo" ? "calc(" + (posicion.ancho / 848 * 100) + "% + 1px)" : "calc(" + (posicion.ancho / 848 * 100) + "% + 8px)") + ";" +
    "height:" + (esVertical ? "calc(" + (posicion.alto / 1264 * 100) + "% - " + (plantilla === "recuerdoVertical" ? 6 : 10) + "px)" : plantilla === "recuerdo" ? "calc(" + (posicion.alto / 1264 * 100) + "% - 2px)" : "calc(" + (posicion.alto / 1264 * 100) + "% + 3px)") + ";" +
    "overflow:visible;z-index:2147483646;pointer-events:none;margin:0;padding:0;";

  const img = document.createElement("img");
  img.src = src;
  img.alt = "Fotografía guardada en nuestro diario";
  img.style.cssText =
    "display:block;width:100%;height:100%;max-width:none;max-height:none;" +
    "object-fit:cover;object-position:center;margin:0;border-radius:7px;";
  marco.append(img);

  if (["fotoVertical", "recuerdoVertical", "foto", "recuerdo"].includes(plantilla)) {
    const borde = document.createElement("div");
    borde.style.cssText =
      "position:absolute;inset:0;box-sizing:border-box;" +
      "border:2px solid transparent;border-radius:8px;padding:2px;" +
      "background:linear-gradient(135deg,#9A7B1C 0%,#D4AF37 18%,#F3E5AB 38%,#D4AF37 55%,#B38F27 78%,#F3E5AB 100%);" +
      "box-shadow:" +
        "inset 0 1px 0 rgba(255,245,200,.85)," +
        "inset 0 -1px 0 rgba(255,245,195,.95)," +
        "inset 0 2px 2px rgba(255,239,207,.28)," +
        "inset 0 -5px 8px rgba(0,0,0,.32)," +
        "inset 0 0 0 1px rgba(212,175,55,.10)," +
        "0 4px 0 #8b6938," +
        "0 6px 0 #34202a," +
        "0 10px 0 #170c13," +
        "0 14px 23px rgba(0,0,0,.50);" +
      "pointer-events:none;z-index:2;";

    borde.style.setProperty(
      "-webkit-mask",
      "linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0)"
    );
    borde.style.setProperty("-webkit-mask-composite", "xor");
    borde.style.setProperty(
      "mask",
      "linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0)"
    );
    borde.style.setProperty("mask-composite", "exclude");

    marco.append(borde);
  }

  contenedor.append(marco);
}

function reacciones(p, entrada) {
  const opciones = [
    ["❤️", "Me encanta"],
    ["💔", "No me gusta"],
    ["🥰", "Me emociona"],
    ["😂", "Me hace reír"],
    ["🔥", "Me calienta"]
  ];
  const actual = auth.currentUser?.uid;
  const bloque = document.createElement("section");
  bloque.className = "diario-reacciones";
  bloque.style.cssText = "margin:16px 0;padding:10px 0;border-top:1px solid #c5a15b";

  const titulo = document.createElement("small");
  titulo.textContent = "¿Qué te hace sentir esta entrada?";
  bloque.append(titulo);

  const botones = document.createElement("div");
  botones.style.cssText = "display:flex;flex-wrap:wrap;gap:7px;margin:10px 0";

  const datos = entrada.reacciones || {};
  opciones.forEach(([emoji, nombre]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = emoji + " " + nombre;
    b.title = nombre;
    b.disabled = !actual || !entrada.cloudId;
    b.style.cssText = "border:1px solid #c5a15b;border-radius:16px;padding:7px 10px;background:" +
      (datos[actual] === emoji ? "#681b32" : "#fff5df") +
      ";color:" + (datos[actual] === emoji ? "#fff5df" : "#49252b") + ";font-size:13px";

    b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await guardarReaccionDiario(entrada, emoji);
      } catch (error) {
        console.error("No se pudo guardar la reacción:", error);
        alert(error.message || "No se ha podido guardar la reacción.");
      } finally {
        b.disabled = !auth.currentUser?.uid || !entrada.cloudId;
      }
    });
    botones.append(b);
  });
  bloque.append(botones);

  const miembros = [
    "BO9OTnpEPCSCrljTUjRfs2qu39i2",
    "j1mbdehEbCansXpAl3Awwc5azcB3"
  ];

  miembros.forEach(uid => {
    const emoji = datos[uid];
    const opcion = opciones.find(x => x[0] === emoji);
    const linea = document.createElement("div");
    linea.style.cssText = "font-size:13px;margin-top:5px";
    linea.textContent = (uid === actual ? "Tú" : "Tu pareja") +
      ": " + (opcion ? opcion[0] + " " + opcion[1] : "Sin reacción");
    bloque.append(linea);
  });

  p.append(bloque);
}

async function ejecutarReaccionBoton(entrada, emoji, pagina) {
  if (!auth.currentUser?.uid) {
    alert("Inicia sesión para reaccionar a esta entrada.");
    return;
  }
  if (!entrada.cloudId) {
    alert("Esta entrada todavía no está sincronizada.");
    return;
  }
  try {
    await guardarReaccionDiario(entrada, emoji);
    entrada.reacciones = {
      ...(entrada.reacciones || {}),
      [auth.currentUser.uid]: emoji
    };
    pagina?._diarioReaccionesZona?.remove();
    if (pagina) {
      pagina._diarioReaccionesZona = null;
      mostrarReaccionesPie(pagina, entrada);
      requestAnimationFrame(() => colocarReaccionesEnCapa(pagina));
    }
  } catch (error) {
    console.error("No se pudo guardar la reacción:", error);
    alert(error.message || "No se pudo guardar la reacción.");
  }
}

function mostrarReaccionesPie(p, entrada) {
  const opciones = {
    "❤️": ["Cora.png", "Me encanta"],
    "💔": ["Corp.png", "No me gusta"],
    "🥰": ["Car.png", "Me emociona"],
    "😂": ["Ris.png", "Me hace reír"],
    "🔥": ["Fuego.png", "Me calienta"]
  };

  const miembros = [
    "BO9OTnpEPCSCrljTUjRfs2qu39i2",
    "j1mbdehEbCansXpAl3Awwc5azcB3"
  ];

  const datos = entrada.reacciones || {};
  const actual = auth.currentUser?.uid;
  const zona = document.createElement("div");
  zona.className = "diario-reacciones-pie";

  miembros.forEach(uid => {
    const reaccion = opciones[datos[uid]];
    if (!reaccion) return;

    const imagen = document.createElement("img");
    imagen.src = "/assets/diario/reacciones-ajustadas/" + reaccion[0];
    imagen.alt = reaccion[1];
    imagen.title = (uid === actual ? "Tu reacción: " : "Reacción de tu pareja: ") + reaccion[1];
    imagen.className = "diario-reaccion-icono " +
      (uid === actual ? "diario-reaccion-propia" : "diario-reaccion-pareja");

    zona.append(imagen);
  });

  if (zona.childElementCount) {
    p.append(zona);
    p._diarioReaccionesZona = zona;
  }
}

function colocarReaccionesEnCapa(p) {
  if (!p || !p.isConnected) return;

  const zona = p._diarioReaccionesZona ||
    p.querySelector(".diario-reacciones-pie");
  const marco = p.querySelector(".diario-foto-marco");

  if (!zona || !marco) return;

  const paginaRect = p.getBoundingClientRect();
  const marcoRect = marco.getBoundingClientRect();

  if (!paginaRect.width || !paginaRect.height ||
      !marcoRect.width || !marcoRect.height) return;

  zona.style.setProperty("position", "absolute", "important");
  zona.style.setProperty(
    "left",
    (paginaRect.width * 0.3278 -
      (marcoRect.left - paginaRect.left)) + "px",
    "important"
  );
  zona.style.setProperty(
    "top",
    (paginaRect.height * 0.9161 -
      (marcoRect.top - paginaRect.top)) + "px",
    "important"
  );
  zona.style.setProperty(
    "width",
    (paginaRect.width * 0.3066) + "px",
    "important"
  );
  zona.style.setProperty(
    "height",
    (paginaRect.height * 0.0554) + "px",
    "important"
  );
  zona.style.setProperty("z-index", "2147483647", "important");
  zona.style.setProperty("transform", "none", "important");
  zona.style.setProperty("visibility", "visible", "important");

  marco.style.setProperty("overflow", "visible", "important");

  zona.querySelectorAll(".diario-reaccion-icono").forEach(icono => {
    icono.style.setProperty("position", "relative", "important");
    icono.style.setProperty("z-index", "4", "important");
  });

  marco.append(zona);
}

function colocarReaccionesPaginasVisibles(indice) {
  requestAnimationFrame(() => {
    colocarReaccionesEnCapa(paginas[indice]);
    colocarReaccionesEnCapa(paginas[indice + 1]);
  });
}

window.addEventListener("resize", () => {
  colocarReaccionesPaginasVisibles(
    pageFlip?.getCurrentPageIndex?.() ?? 0
  );
});

function crearContenidoEntrada(p, entrada, tipo, plantilla) {
  if (entrada.texto) {
    const contenido = document.createElement("p");
    texto(contenido, entrada.texto);
    contenido.style.whiteSpace = "pre-wrap";
    contenido.style.fontFamily = '"Great Vibes", cursive';
    contenido.style.fontSize = "clamp(25px, 4vw, 42px)";

    if (
      plantilla === "mensaje" ||
      plantilla === "dedicatoria" ||
      plantilla === "foto" ||
      plantilla === "recuerdo" ||
      plantilla === "fotoVertical" ||
      plantilla === "recuerdoVertical"
    ) {
      contenido.className = "diario-texto-entrada-plantilla";

      Object.assign(contenido.style, {
        position: "absolute",
        margin: "0",
        padding: "0",
        boxSizing: "border-box",
        fontFamily: "Great Vibes, cursive",
        fontSize:
          plantilla === "fotoVertical" || plantilla === "recuerdoVertical"
            ? "clamp(20px, 3.2vw, 33px)"
            : plantilla === "foto" || plantilla === "recuerdo"
              ? "clamp(22px, 3.5vw, 36px)"
              : "clamp(25px, 4vw, 42px)",
        fontWeight: "400",
        lineHeight: "calc(1.45em - 3px)",
        color: "#49252b",
        whiteSpace: "pre-wrap",
        overflow: "visible",
        pointerEvents: "none",
        zIndex: "20"
      });

      aplicarPosicionContenidoPlantilla(contenido, plantilla);

      const limitarATresLineas =
        plantilla === "mensaje" || plantilla === "dedicatoria";

      if (limitarATresLineas) {
        Object.assign(contenido.style, {
          boxSizing: "border-box",
          overflowY: "auto",
          overflowX: "hidden",
          pointerEvents: "auto",
          overscrollBehavior: "contain",
          touchAction: "none"
        });

        let ultimaPosicionY = null;

        contenido.addEventListener("pointerdown", evento => {
          evento.stopPropagation();
        });

        contenido.addEventListener("pointermove", evento => {
          evento.stopPropagation();
        });

        contenido.addEventListener("touchstart", evento => {
          evento.stopPropagation();
          if (evento.touches.length === 1) {
            ultimaPosicionY = evento.touches[0].clientY;
          }
        }, { passive: true });

        contenido.addEventListener("touchmove", evento => {
          evento.stopPropagation();

          if (evento.touches.length !== 1 || ultimaPosicionY === null) return;

          evento.preventDefault();

          const nuevaPosicionY = evento.touches[0].clientY;
          const desplazamiento = ultimaPosicionY - nuevaPosicionY;

          contenido.scrollTop += desplazamiento;
          ultimaPosicionY = nuevaPosicionY;
        }, { passive: false });

        contenido.addEventListener("touchend", () => {
          ultimaPosicionY = null;
        }, { passive: true });

        contenido.addEventListener("touchcancel", () => {
          ultimaPosicionY = null;
        }, { passive: true });

        requestAnimationFrame(() => {
          const estilos = window.getComputedStyle(contenido);
          const interlineado = parseFloat(estilos.lineHeight);

          if (Number.isFinite(interlineado) && interlineado > 0) {
            const alturaTresLineas = interlineado * 3;

            contenido.style.setProperty(
              "height",
              alturaTresLineas + "px",
              "important"
            );
            contenido.style.setProperty(
              "min-height",
              alturaTresLineas + "px",
              "important"
            );
            contenido.style.setProperty(
              "max-height",
              alturaTresLineas + "px",
              "important"
            );
          }
        });
      }
    }

    p.append(contenido);
  }

  fotoEntrada(entrada, p, plantilla);

  if (entrada.fecha) {
    const fecha = document.createElement("small");
    fecha.className = "diario-fecha";
    fecha.textContent = entrada.fecha;
    p.style.position = "relative";
    fecha.style.cssText = "position:absolute;top:calc(3% + 7px);right:calc(3% + 20px);margin:0;z-index:5;text-align:right;color:#000;font-weight:900;-webkit-text-stroke:0.35px #000;text-shadow:0 0 0.5px #000;";
    p.append(fecha);
  }

  if (["foto", "recuerdo", "fotoVertical", "recuerdoVertical", "mensaje", "dedicatoria"].includes(plantilla)) {
    const acciones = {
      "no-me-gusta": () => ejecutarReaccionBoton(entrada, "💔", p),
      "me-encanta": () => ejecutarReaccionBoton(entrada, "❤️", p),
      "me-emociona": () => ejecutarReaccionBoton(entrada, "🥰", p),
      "me-hace-reir": () => ejecutarReaccionBoton(entrada, "😂", p),
      "me-calienta": () => ejecutarReaccionBoton(entrada, "🔥", p),
      indice: volverIndice,
      eliminar: async () => {
        if (!confirm("¿Eliminar solo esta entrada?")) return;
        try {
          await borrarEntrada(entrada);
          await reconstruirLibro({ tipo: navegacion.tipo, numero: 0 });
        } catch (error) {
          console.error("Error al eliminar la entrada:", error);
          alert("No se ha podido eliminar la entrada.");
        }
      }
    };

    crearBotonesPlantilla(p, plantilla, entrada, acciones, paginas.indexOf(p), entradas);
    mostrarReaccionesPie(p, entrada);
    return;
  }

  reacciones(p, entrada);
  accionPie(p, "Índice", volverIndice);
  accionPie(p, "Eliminar", async () => {
    if (!confirm("¿Eliminar solo esta entrada?")) return;
    try {
      await borrarEntrada(entrada);
      await reconstruirLibro({ tipo: navegacion.tipo, numero: 0 });
    } catch (error) {
      console.error("Error al eliminar la entrada:", error);
      alert("No se ha podido eliminar la entrada.");
    }
  }, "diario-eliminar");
}

async function detectarOrientacionEntrada(entrada) {
  const fuente = entrada.fotoData || entrada.foto;
  if (!fuente) return false;

  let src = fuente;
  let temporal = false;

  if (fuente instanceof Blob) {
    src = URL.createObjectURL(fuente);
    temporal = true;
  }

  try {
    return await new Promise(resolve => {
      const imagen = new Image();
      imagen.onload = () => resolve(
        imagen.naturalHeight > imagen.naturalWidth
      );
      imagen.onerror = () => resolve(false);
      imagen.src = src;
    });
  } finally {
    if (temporal) URL.revokeObjectURL(src);
  }
}

async function crearPaginaEntrada(entrada, tipo) {
  const p = crearPagina("diario-pagina diario-pagina-" + tipo);

  let clavePlantilla = tipo;

  if (tipo === "foto" || tipo === "recuerdo") {
    const esVertical = await detectarOrientacionEntrada(entrada);
    clavePlantilla = esVertical ? tipo + "Vertical" : tipo;
  }

  const clasePlantilla = CLASES_PLANTILLA[clavePlantilla];
  if (clasePlantilla) {
    p.classList.add(clasePlantilla);
  }

  aplicarAjustePlantilla(p, tipo);
  crearContenidoEntrada(p, entrada, tipo, clavePlantilla);

  // MISMA ESTRUCTURA DE CARAS QUE LA GALERÍA.
  const frontal = document.createElement("div");
  frontal.className = "diario-galeria-frontal";
  frontal.style.cssText =
    "position:relative;display:block;width:100%;height:100%;" +
    "box-sizing:border-box;backface-visibility:hidden;" +
    "-webkit-backface-visibility:hidden;";

  while (p.firstChild) {
    frontal.appendChild(p.firstChild);
  }

  const tieneReverso = tipo === "foto" || tipo === "recuerdo";

  if (tieneReverso) {
    p.classList.add("diario-galeria-con-reverso");

    const reverso = document.createElement("div");
    reverso.className = "diario-galeria-reverso";
    reverso.setAttribute("aria-hidden", "true");
    reverso.style.cssText =
      "position:absolute!important;inset:0!important;" +
      "width:100%!important;height:100%!important;" +
      "background:var(--diario-galeria-reverso)!important;" +
      "transform:rotateY(180deg) translateZ(1px)!important;" +
      "backface-visibility:hidden!important;" +
      "-webkit-backface-visibility:hidden!important;" +
      "pointer-events:none!important;";

    p.append(reverso);
  }

  p.append(frontal);
  return p;
}


function posicionesBotonesFormulario(plantilla) {
  const botones = {
    "Índice": { x: 40, y: 1125, ancho: 210, alto: 100 }
  };

  const fotos = {
    foto: {
      fotografia: { x: 120, y: 65 },
      escribir: { x: 130, y: 360 }
    },
    fotoVertical: {
      fotografia: { x: 126, y: 79 },
      escribir: { x: 425, y: 315 }
    },
    recuerdo: {
      fotografia: { x: 115, y: 70 },
      escribir: { x: 125, y: 367 }
    },
    recuerdoVertical: {
      fotografia: { x: 130, y: 77 },
      escribir: { x: 438, y: 312 }
    }
  };

  if (fotos[plantilla]) {
    const p = fotos[plantilla];
    const esVertical = plantilla === "fotoVertical" || plantilla === "recuerdoVertical";

    botones["Añadir fotografías"] = {
      ...p.fotografia,
      ancho: esVertical ? 279 : 530,
      alto: esVertical ? 436 : 285
    };
    botones["Escribir"] = {
      ...p.escribir,
      ancho: esVertical ? 310 : 520,
      alto: esVertical ? 196 : 144
    };
    botones["Guardar"] = {
      x: 568, y: 1125, ancho: 210, alto: 100
    };
  }

  if (plantilla === "mensaje") {
    botones["Escribir"] = {
      x: 115, y: 123, ancho: 535, alto: 225
    };
    botones["Guardar"] = {
      x: 207, y: 361, ancho: 350, alto: 100
    };
  }

  if (plantilla === "dedicatoria") {
    botones["Escribir"] = {
      x: 115, y: 124, ancho: 535, alto: 275
    };
    botones["Guardar"] = {
      x: 207, y: 361, ancho: 350, alto: 100
    };
  }

  return botones;
}

function actualizarBotonesTransparentes(p, plantilla) {
  const posiciones = posicionesBotonesFormulario(plantilla);

  p.querySelectorAll(".diario-boton-transparente").forEach(boton => {
    const posicion = posiciones[boton.getAttribute("aria-label")];
    if (!posicion) return;

    boton.style.setProperty("position", "absolute", "important");
    boton.style.setProperty("left", (posicion.x / 848 * 100) + "%", "important");
    boton.style.setProperty("top", (posicion.y / 1264 * 100) + "%", "important");
    boton.style.setProperty("width", (posicion.ancho / 848 * 100) + "%", "important");
    boton.style.setProperty("height", (posicion.alto / 1264 * 100) + "%", "important");
    boton.style.setProperty("z-index", "5", "important");
    boton.style.setProperty("pointer-events", "auto", "important");
  });
}

function iniciarBotonesTransparentes(p, plantilla) {
  p.querySelectorAll(".diario-boton-transparente").forEach(boton => boton.remove());

  const posiciones = posicionesBotonesFormulario(plantilla);

  Object.keys(posiciones).forEach(nombre => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "diario-foto-boton-colocable diario-boton-transparente";
    boton.setAttribute("aria-label", nombre);
    boton.textContent = "";
    p.appendChild(boton);
  });

  actualizarBotonesTransparentes(p, plantilla);
}

function crearFormulario(tipo) {
  datosFormulario = {
    tipo,
    texto: "",
    foto: null,
    previewUrl: null
  };

  const parametros = new URLSearchParams(window.location.search);
  const modoEditorBotones = parametros.get("editarBotonesDiario") === "1";

  const plantillasPermitidas = tipo === "foto"
    ? ["foto", "fotoVertical"]
    : tipo === "recuerdo"
      ? ["recuerdo", "recuerdoVertical"]
      : [tipo];

  const plantillaSolicitada = parametros.get("plantillaDiario");
  let plantillaActiva = plantillasPermitidas.includes(plantillaSolicitada)
    ? plantillaSolicitada
    : tipo;

  const layout = document.createElement("div");
  layout.className = "diario-formulario-layout";

  const p = document.createElement("div");
  p.className = "diario-pagina diario-pagina-" + tipo;
  p.dataset.diarioFormulario = "true";

  aplicarAjustePlantilla(p, tipo);

  if (plantillaActiva !== tipo) {
    cambiarPlantillaFormulario(p, plantillaActiva);
  }

  layout.appendChild(p);
  datosFormulario.pagina = p;
  iniciarBotonesTransparentes(p, plantillaActiva);



  let generacionFoto = 0;
  datosFormulario.invalidarFoto = () => { generacionFoto++; };

  const botones = p.querySelectorAll(".diario-boton-transparente");

  botones.forEach(boton => {
    const accion = boton.getAttribute("aria-label");

    if (accion === "Añadir fotografías") {
      const selector = document.createElement("input");
      selector.type = "file";
      selector.accept = "image/*";
      selector.hidden = true;

      selector.addEventListener("change", () => {
        const archivo = selector.files?.[0];
        if (!archivo || !archivo.type.startsWith("image/")) return;

        const generacionActual = ++generacionFoto;

        datosFormulario.foto = archivo;

        if (datosFormulario.previewUrl) {
          URL.revokeObjectURL(datosFormulario.previewUrl);
        }

        const urlOriginal = URL.createObjectURL(archivo);
        datosFormulario.previewUrl = urlOriginal;

        p.querySelector(".diario-formulario-foto-fondo")?.remove();

        let vista = p.querySelector(".diario-formulario-foto-preview");

        if (!vista) {
          vista = document.createElement("img");
          vista.className = "diario-formulario-foto-preview";
          vista.alt = "Fotografía seleccionada";
          p.append(vista);
        }

        vista.style.setProperty("position", "absolute", "important");
        vista.style.setProperty("max-width", "none", "important");
        vista.style.setProperty("max-height", "none", "important");
        vista.style.setProperty("pointer-events", "none", "important");
        vista.style.setProperty("z-index", "2", "important");

        const imagenOriginal = new Image();

        imagenOriginal.onload = () => {
          if (generacionActual !== generacionFoto) return;

          const esVertical =
            imagenOriginal.naturalHeight > imagenOriginal.naturalWidth;

          plantillaActiva = tipo === "foto"
            ? (esVertical ? "fotoVertical" : "foto")
            : tipo === "recuerdo"
              ? (esVertical ? "recuerdoVertical" : "recuerdo")
              : tipo;

          cambiarPlantillaFormulario(p, plantillaActiva);
          actualizarBotonesTransparentes(p, plantillaActiva);

          const botonFoto = p.querySelector(
            '.diario-boton-transparente[aria-label="Añadir fotografías"]'
          ) || boton;

          const posicionDiario =
            posicionesBotonesFormulario(plantillaActiva)["Añadir fotografías"];

          if (!posicionDiario) return;

          const esVerticalPlantilla =
            plantillaActiva === "fotoVertical" ||
            plantillaActiva === "recuerdoVertical";

          const desplazamientoX =
            plantillaActiva === "recuerdo" ? 15 :
            plantillaActiva === "fotoVertical" ? 4 :
            esVerticalPlantilla ? 2 : 10;

          const desplazamientoY =
            plantillaActiva === "recuerdo" ? 13 :
            (plantillaActiva === "fotoVertical" ||
             plantillaActiva === "recuerdoVertical") ? 5 :
            esVerticalPlantilla ? 7 : 20;

          vista.style.setProperty("position", "absolute", "important");
          vista.style.setProperty(
            "left",
            `calc(${posicionDiario.x / 848 * 100}% + ${desplazamientoX}px${esVerticalPlantilla ? "" : " - 6px"})`,
            "important"
          );
          vista.style.setProperty(
            "top",
            `calc(${posicionDiario.y / 1264 * 100}% + ${desplazamientoY + (plantillaActiva === "recuerdoVertical" ? 8 : esVerticalPlantilla ? 12 : 5)}px)`,
            "important"
          );
          vista.style.setProperty(
            "width",
            esVerticalPlantilla
              ? `${posicionDiario.ancho / 848 * 100}%`
              : `calc(${posicionDiario.ancho / 848 * 100}% + ${plantillaActiva === "recuerdo" ? 1 : 8}px)`,
            "important"
          );
          vista.style.setProperty(
            "height",
            esVerticalPlantilla
              ? `calc(${posicionDiario.alto / 1264 * 100}% - ${plantillaActiva === "recuerdoVertical" ? 6 : 10}px)`
              : `calc(${posicionDiario.alto / 1264 * 100}% + ${plantillaActiva === "recuerdo" ? -2 : 3}px)`,
            "important"
          );

          vista.style.setProperty("transform", "none", "important");
          vista.style.setProperty("clip-path", "none", "important");
          vista.style.setProperty("border-radius", "7px", "important");
          vista.style.setProperty("object-fit", "cover", "important");
          vista.style.setProperty("object-position", "center", "important");

          let marcoFoto = p.querySelector(".diario-formulario-foto-marco");

          if (!marcoFoto) {
            marcoFoto = document.createElement("div");
            marcoFoto.className = "diario-formulario-foto-marco";
            p.appendChild(marcoFoto);
          }

          for (const propiedad of ["left", "top", "width", "height"]) {
            marcoFoto.style.setProperty(
              propiedad,
              vista.style.getPropertyValue(propiedad),
              "important"
            );
          }

          marcoFoto.style.setProperty("transform", "none", "important");
          marcoFoto.style.setProperty("clip-path", "none", "important");

          vista.src = urlOriginal;
        };

        imagenOriginal.onerror = () => {
          if (generacionActual === generacionFoto) {
            console.warn("No se pudo cargar la fotografía seleccionada.");
          }
        };

        imagenOriginal.src = urlOriginal;
        selector.value = "";
      });

      p.append(selector);
      datosFormulario.selectorFoto = selector;
      boton.addEventListener("click", () => selector.click());
    }

    if (accion === "Escribir") {
      boton.addEventListener("click", () => {
        let editor = p.querySelector(".diario-editor-texto-nuevo");

        if (!editor) {
          editor = crearEditorTextoNuevo(p, {
            tipo,
            plantilla: plantillaActiva,
            texto: datosFormulario.texto,
            alCambiar: valor => { datosFormulario.texto = valor; }
          });
        }

        boton.style.pointerEvents = "none";
        editor.focus();
      });
    }

    if (accion === "Guardar") {
      boton.addEventListener("click", guardarFormularioDesdeBoton);
    }

    if (accion === "Índice") {
      boton.addEventListener("click", volverIndice);
    }
  });

  return layout;
}

async function construirPaginas() {
  paginas = [];
  paginasApartados = {};
  const todas = await entradas();

  crearIndice();
  const fotoDiaria = await obtenerFotoDiaria(todas);
  crearPresentacion(fotoDiaria);

  const inicioHistoria = paginas.length;
  if (!todas.length) {
    const p = crearPagina("diario-pagina");
    texto(p, "Todavía no hay páginas guardadas. Esta historia acaba de empezar…");
    accionPie(p, "Índice", volverIndice);
  } else {
    for (const entrada of todas) {
      await crearPaginaEntrada(entrada, entrada.tipo);
    }
  }
  paginasApartados.historia = inicioHistoria;
}


async function precargarImagenesDiario(paginasPreparadas) {
  const imagenes = new Set();
  const fondos = new Set();

  for (const pagina of paginasPreparadas) {
    const elementos = [pagina, ...pagina.querySelectorAll("*")];

    for (const elemento of elementos) {
      if (elemento instanceof HTMLImageElement) {
        const fuente = elemento.currentSrc || elemento.src;
        if (fuente) imagenes.add(fuente);
      }

      const fondo = window.getComputedStyle(elemento).backgroundImage;
      if (!fondo || fondo === "none") continue;

      const expresion = /url\((?:"|')?([^"')]+)(?:"|')?\)/g;
      let coincidencia;

      while ((coincidencia = expresion.exec(fondo)) !== null) {
        if (coincidencia[1]) fondos.add(coincidencia[1]);
      }
    }
  }

  await Promise.all([
    ...Array.from(imagenes, async fuente => {
      const imagen = new Image();
      imagen.src = fuente;

      if (typeof imagen.decode === "function") {
        await imagen.decode().catch(() => {});
      }
    }),

    ...Array.from(fondos, async fuente => {
      const imagen = new Image();
      imagen.src = fuente;

      if (typeof imagen.decode === "function") {
        await imagen.decode().catch(() => {});
      }
    })
  ]);

  console.info(
    "Diario: imágenes preparadas antes de PageFlip:",
    { fotografias: imagenes.size, fondos: fondos.size }
  );
}

async function reconstruirLibro(destino = navegacion) {
  const elemento = document.getElementById("diario-pageflip");
  if (!elemento) return;

  const padre = elemento.parentElement;
  const siguiente = elemento.nextSibling;

  iniciarEditorPlantillas(padre);

  const numeroAnterior = pageFlip?.getCurrentPageIndex?.() ?? 0;
  const urlsAnteriores = urlsFotos;
  urlsFotos = [];

  await construirPaginas();
  await precargarImagenesDiario(paginas);

  // La Galería activa el efecto 3D desde el contenedor
  // que envuelve los elementos internos de PageFlip.
  const tieneCarasTraseras = paginas.some(pagina =>
    pagina.querySelector(".diario-galeria-reverso")
  );

  elemento.classList.toggle(
    "diario-galeria-con-reverso",
    tieneCarasTraseras
  );

  elemento.style.setProperty(
    "--diario-galeria-reverso",
    "rgb(157, 127, 101)"
  );

  // Destruir completamente el motor anterior.
  // PageFlip también elimina el contenedor raíz, por eso
  // lo volvemos a insertar antes de crear la nueva instancia.
  if (pageFlip) {
    const instanciaAnterior = pageFlip;
    pageFlip = null;
    instanciaAnterior.destroy();

    if (!elemento.isConnected) {
      padre.insertBefore(
        elemento,
        siguiente && siguiente.parentNode === padre ? siguiente : null
      );
    }
  }

  // Cargar las páginas nuevas desde cero.
  elemento.replaceChildren();
  paginas.forEach(pagina => elemento.append(pagina));

  pageFlip = new PageFlip(elemento, {
    width: 848,
    height: 1264,
    size: "stretch",
    minWidth: 240,
    maxWidth: 848,
    minHeight: 358,
    maxHeight: 1264,
    showCover: false,
    usePortrait: true,
    drawShadow: false,
    maxShadowOpacity: 0.5,
    flippingTime: 3000,
    mobileScrollSupport: false,
    useMouseEvents: true,
    showPageCorners: false,
    disableFlipByClick: true,
    clickEventForward: true,
    swipeDistance: 20,
    startPage: 0
  });

  pageFlip.loadFromHTML(elemento.querySelectorAll(".page"));

  // Gestos táctiles propios: PageFlip no recibe los toques.
  // Solo un deslizamiento horizontal cambia de página.
  const gestosAnteriores = elemento.__diarioGestosTactiles;
  if (gestosAnteriores) {
    elemento.removeEventListener("touchstart", gestosAnteriores.inicio, true);
    elemento.removeEventListener("touchmove", gestosAnteriores.movimiento, true);
    elemento.removeEventListener("touchend", gestosAnteriores.fin, true);
    elemento.removeEventListener("touchcancel", gestosAnteriores.cancelar, true);
  }

  let gestoDiario = null;

  const esControlInteractivo = objetivo =>
    objetivo instanceof Element &&
    !!objetivo.closest(
      'button, a, input, textarea, select, [contenteditable="true"]'
    );

  const detenerEventoPageFlip = evento => {
    evento.stopPropagation();
  };

  const inicioGestoDiario = evento => {
    detenerEventoPageFlip(evento);

    if (evento.touches.length !== 1 || esControlInteractivo(evento.target)) {
      gestoDiario = null;
      return;
    }

    const toque = evento.touches[0];
    gestoDiario = {
      x: toque.clientX,
      y: toque.clientY,
      tiempo: Date.now(),
      horizontal: false
    };
  };

  const movimientoGestoDiario = evento => {
    detenerEventoPageFlip(evento);
    if (!gestoDiario || evento.touches.length !== 1) return;

    const toque = evento.touches[0];
    const dx = toque.clientX - gestoDiario.x;
    const dy = toque.clientY - gestoDiario.y;

    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      gestoDiario.horizontal = true;
      if (evento.cancelable) evento.preventDefault();
    }
  };

  const finGestoDiario = evento => {
    detenerEventoPageFlip(evento);
    if (!gestoDiario) return;

    const toque = evento.changedTouches[0];
    const dx = toque ? toque.clientX - gestoDiario.x : 0;
    const dy = toque ? toque.clientY - gestoDiario.y : 0;
    const duracion = Date.now() - gestoDiario.tiempo;
    const instancia = pageFlip;

    if (
      instancia &&
      Math.abs(dx) >= 50 &&
      Math.abs(dx) > Math.abs(dy) * 1.2 &&
      duracion < 1200
    ) {
      if (dx < 0) instancia.flipNext();
      else instancia.flipPrev();
    }

    gestoDiario = null;
  };

  const cancelarGestoDiario = evento => {
    detenerEventoPageFlip(evento);
    gestoDiario = null;
  };

  elemento.__diarioGestosTactiles = {
    inicio: inicioGestoDiario,
    movimiento: movimientoGestoDiario,
    fin: finGestoDiario,
    cancelar: cancelarGestoDiario
  };

  elemento.addEventListener("touchstart", inicioGestoDiario, true);
  elemento.addEventListener("touchmove", movimientoGestoDiario, {
    capture: true,
    passive: false
  });
  elemento.addEventListener("touchend", finGestoDiario, true);
  elemento.addEventListener("touchcancel", cancelarGestoDiario, true);


  colocarReaccionesPaginasVisibles(0);

  pageFlip.on("flip", evento => {
    const actual = evento.data;

    seleccionarPaginaEditorPlantillas(actual);
    colocarReaccionesPaginasVisibles(actual);

    if (actual === indicePagina) {
      navegacion = { tipo: "indice", numero: 0 };
    } else if (actual === indicePagina + 1) {
      navegacion = { tipo: "presentacion", numero: 0 };
    } else if (actual >= paginasApartados.historia) {
      navegacion = {
        tipo: "historia",
        numero: actual - paginasApartados.historia
      };
    }
  });

  // Las fotografías anteriores solo se liberan cuando
  // la nueva instancia ya está creada correctamente.
  urlsAnteriores.forEach(url => URL.revokeObjectURL(url));

  const destinoPagina = destino?.tipo === "indice" ? indicePagina :
    destino?.tipo === "presentacion" ? indicePagina + 1 :
    destino?.tipo === "historia" ? paginasApartados.historia + (destino.numero || 0) :
    paginasApartados.historia;

  requestAnimationFrame(() => {
    const instancia = pageFlip;
    if (!instancia) return;

    const maximo = Math.max(0, paginas.length - 1);

    instancia.turnToPage(
      Math.min(destinoPagina ?? numeroAnterior, maximo)
    );

    seleccionarPaginaEditorPlantillas(
      instancia.getCurrentPageIndex()
    );

    if (destino?.pasarPagina) {
      setTimeout(() => {
        if (pageFlip === instancia) instancia.flipNext();
      }, 80);
    }
  });
}
function abrirApartado(tipo) {
  if (!TIPOS.includes(tipo) || !abierto) return;
  const formulario = document.getElementById("diario-formulario-contenido");
  const animacion = document.getElementById("diario-animacion");
  const contenido = document.getElementById("diario-libro-contenido");
  if (!formulario || !animacion) return;

  formulario.replaceChildren(crearFormulario(tipo));
  formulario.hidden = false;
  formularioActivo = true;
  if (contenido) contenido.hidden = true;
  animacion.hidden = true;
}

async function entrarAlLibro(destino) {
  const animacion = document.getElementById("diario-animacion");
  const contenido = document.getElementById("diario-libro-contenido");
  const formulario = document.getElementById("diario-formulario-contenido");
  if (!abierto || !animacion || !contenido) return;

  formularioActivo = false;
  if (formulario) {
    formulario.hidden = true;
    formulario.replaceChildren();
  }

  animacion.hidden = true;
  contenido.hidden = false;
  navegacion = { tipo: destino?.tipo || "historia", numero: destino?.numero ?? 0 };

  await reconstruirLibro(destino);
}

function prepararPortadaDiario() {
  const caja = document.getElementById("diario");
  const animacion = document.getElementById("diario-animacion");
  const contenido = document.getElementById("diario-libro-contenido");
  const formulario = document.getElementById("diario-formulario-contenido");
  const video = animacion?.querySelector("video");
  const boton = document.getElementById("diario-abrir-candado");
  if (!caja || !animacion || !contenido || !video || !boton) return;

  caja.style.display = "block";
  abierto = true;
  contenido.hidden = true;
  if (formulario) { formulario.hidden = true; formulario.replaceChildren(); }
  formularioActivo = false;
  animacion.hidden = false;

  video.pause();
  video.currentTime = 0;
  video.onended = null;
  boton.hidden = false;

  if (!boton.dataset.conectado) {
    boton.dataset.conectado = "1";
    boton.addEventListener("click", () => {
      if (!abierto) return;
      boton.hidden = true;
      video.currentTime = 0;
      video.play().catch(error => {
        console.error("No se pudo reproducir la apertura del Diario:", error);
        boton.hidden = false;
      });
    });
  }

  if (animacion && !animacion.dataset.indiceConectado) {
    animacion.dataset.indiceConectado = "1";
    let gesto = null;

    animacion.addEventListener("pointerdown", evento => {
      if (!evento.isPrimary || evento.button !== 0) return;
      gesto = { id: evento.pointerId, x: evento.clientX, y: evento.clientY };
    });

    animacion.addEventListener("pointerup", evento => {
      if (!gesto || evento.pointerId !== gesto.id) return;

      const dx = evento.clientX - gesto.x;
      const dy = evento.clientY - gesto.y;
      gesto = null;

      if (!video.ended || animacion.hidden) return;

      if (dx < -50 && Math.abs(dy) < 80) {
        evento.preventDefault();
        evento.stopPropagation();
        entrarAlLibro({ tipo: "indice", numero: 0, pasarPagina: true });
        return;
      }

      if (Math.abs(dx) > 15 || Math.abs(dy) > 15) return;

      const rect = animacion.getBoundingClientRect();
      const x = (evento.clientX - rect.left) / rect.width;
      const y = (evento.clientY - rect.top) / rect.height;

      const zonas = [
        { tipo: "recuerdo", x1: 0.15, x2: 0.55, y1: 0.43, y2: 0.57 },
        { tipo: "foto", x1: 0.57, x2: 0.83, y1: 0.43, y2: 0.57 },
        { tipo: "mensaje", x1: 0.15, x2: 0.55, y1: 0.59, y2: 0.73 },
        { tipo: "dedicatoria", x1: 0.57, x2: 0.83, y1: 0.59, y2: 0.73 }
      ];

      const zona = zonas.find(z =>
        x >= z.x1 && x <= z.x2 && y >= z.y1 && y <= z.y2
      );

      if (zona) abrirApartado(zona.tipo);
    });

    animacion.addEventListener("pointercancel", () => { gesto = null; });
  }

  video.onended = () => {
    if (!abierto) return;
    video.pause();
    animacion.hidden = false;
  };
}

function cerrarDiario() {
  abierto = false;
  generacion++;
  const caja = document.getElementById("diario");
  const video = document.querySelector("#diario-animacion video");
  const boton = document.getElementById("diario-abrir-candado");
  const contenido = document.getElementById("diario-libro-contenido");
  const formulario = document.getElementById("diario-formulario-contenido");

  if (video) { video.pause(); video.currentTime = 0; video.onended = null; }
  if (boton) boton.hidden = false;
  if (contenido) contenido.hidden = true;
  if (formulario) { formulario.hidden = true; formulario.replaceChildren(); }
  formularioActivo = false;
  if (datosFormulario?.previewUrl) {
    URL.revokeObjectURL(datosFormulario.previewUrl);
  }
  datosFormulario = null;
  guardandoFormulario = false;

  // Se conserva PageFlip y sus fotografías para reutilizarlos al volver.
  if (caja) caja.style.display = "none";
}
window.addEventListener("diario-sincronizado", () => {
  const contenido = document.getElementById("diario-libro-contenido");
  if (!abierto || formularioActivo || contenido?.hidden || !pageFlip) return;

  reconstruirLibro(navegacion).catch(error => {
    console.error("No se pudo actualizar el Diario tras sincronizar:", error);
  });
});

document.addEventListener("vista-cambiada", evento => {
  if (evento.detail?.nombre === "diario") prepararPortadaDiario();
  else cerrarDiario();
});

window.diario = function(forzarAbrir = false) {
  if (forzarAbrir || !abierto) prepararPortadaDiario();
  else cerrarDiario();
};

if (document.body.dataset.vistaActual === "diario") {
  prepararPortadaDiario();
}

window.mostrarRecuerdos = entradas;
