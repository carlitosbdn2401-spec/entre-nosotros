import { combinarEntradas, eliminarEntradaCompartida, compartirEntradaLocal, guardarReaccionDiario } from "./diario-sync.js";
import { ponerTextoConIconos } from "./iconos-texto.js";
import { auth } from "./firebase.js";
import {
  aplicarAjustePlantilla,
  cambiarPlantillaFormulario
} from "./diario-editor-presentacion.js";
import {
  iniciarBotonesTransparentes,
  actualizarBotonesTransparentes,
  limpiarEditorBotones,
  iniciarEditorBotonesFotografia,
  iniciarEditorBotonesFotografiaVertical,
  iniciarEditorBotonesRecuerdos,
  iniciarEditorBotonesRecuerdosVertical
} from "./diario-editor-botones-foto.js";
import { crearEditorTextoNuevo } from "./diario-editor-texto-nuevo.js";
import { PageFlip } from "page-flip";

const DB = "entre-nosotros-diario";
const TIPOS = ["recuerdo", "foto", "mensaje", "dedicatoria"];
const TITULOS = {
  recuerdo: "Nuestros recuerdos",
  foto: "Nuestras fotografías",
  mensaje: "Nuestros mensajes",
  dedicatoria: "Nuestras dedicatorias"
};
const PLANTILLAS = {
  recuerdo: "/assets/diario/Recu.png",
  foto: "/assets/diario/Fet.png",
  mensaje: "/assets/diario/Me.png",
  dedicatoria: "/assets/diario/Dee.png"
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
let indicePagina = 1;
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

async function guardarFormularioActual() {
  if (!datosFormulario) return;

  const textoGuardado = datosFormulario.texto || "";
  const fotoGuardada = datosFormulario.foto || null;

  if (!textoGuardado.trim() && !fotoGuardada) return;

  const entrada = {
    tipo: datosFormulario.tipo,
    texto: textoGuardado,
    foto: fotoGuardada,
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
}

async function volverIndice() {
  if (formularioActivo) {
    if (guardandoFormulario) return;
    guardandoFormulario = true;

    try {
      await guardarFormularioActual();

      formularioActivo = false;
      const formulario = document.getElementById("diario-formulario-contenido");
      const animacion = document.getElementById("diario-animacion");
      const indice = document.getElementById("diario-indice-superpuesto");
      const contenido = document.getElementById("diario-libro-contenido");

      if (datosFormulario?.previewUrl) {
        URL.revokeObjectURL(datosFormulario.previewUrl);
      }
      datosFormulario = null;

      if (formulario) { formulario.hidden = true; formulario.replaceChildren(); }
      if (animacion) animacion.hidden = true;
      if (indice) indice.hidden = true;
      if (contenido) contenido.hidden = false;
      await reconstruirLibro({ tipo: "indice", numero: 0 });
    } catch (error) {
      console.error("No se pudo guardar el formulario:", error);
      alert("No se ha podido guardar. Tu contenido sigue abierto para que no lo pierdas.");
    } finally {
      guardandoFormulario = false;
    }
    return;
  }

  if (pageFlip) pageFlip.flip(indicePagina);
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
  img.src = "/assets/diario/indice.png";
  img.alt = "Índice de nuestro diario";
  img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:fill;";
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
  composicion.style.cssText = "position:absolute;left:-5px;top:-5px;width:calc(100% + 10px);height:calc(100% + 15px);";

  const fondo = document.createElement("img");
  fondo.src = "/assets/diario/Fd1.png";
  fondo.alt = "";
  fondo.style.cssText = "position:absolute;left:0;top:-3px;width:100%;height:calc(100% + 13px);object-fit:fill;display:block;";
  composicion.append(fondo);

  const img = document.createElement("img");
  img.src = fotoDiaria || "/assets/diario/foto-diaria.jpg";
  img.alt = "Página de presentación de nuestro diario";
  img.style.cssText = 'display:block;position:absolute;left:14%;top:28%;width:72%;height:62%;max-width:none;object-fit:contain;margin:0;';
  composicion.append(img);

  const marco = document.createElement("img");
  marco.src = "/assets/diario/Pp.png";
  marco.alt = "";
  marco.style.cssText = 'display:block;position:absolute;left:14%;top:calc(24% + 5px);width:72%;height:calc(70% - 10px);max-width:none;object-fit:fill;pointer-events:none;z-index:2;margin:0';
  composicion.append(marco);

  p.append(composicion);
  return p;
}
function fotoEntrada(entrada, contenedor) {
  const fuente = entrada.fotoData || entrada.foto;
  if (!fuente) return;

  let src = fuente;
  if (fuente instanceof Blob) {
    src = URL.createObjectURL(fuente);
    urlsFotos.push(src);
  }

  const marco = document.createElement("div");
  marco.className = "diario-foto-marco";
  const img = document.createElement("img");
  img.src = src;
  img.alt = "Fotografía guardada en nuestro diario";
  img.style.cssText = "display:block;max-width:100%;max-height:390px;width:auto;height:auto;object-fit:contain;margin:auto;";
  marco.append(img);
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

function crearContenidoEntrada(p, entrada, tipo) {
  const titulo = document.createElement("small");
  titulo.className = "diario-tipo-entrada";
  texto(titulo, TITULOS[tipo] || "Nuestro diario");
  p.append(titulo);

  if (entrada.texto) {
    const contenido = document.createElement("p");
    texto(contenido, entrada.texto);
    contenido.style.whiteSpace = "pre-wrap";
    p.append(contenido);
  }

  fotoEntrada(entrada, p);

  if (entrada.fecha) {
    const fecha = document.createElement("small");
    fecha.className = "diario-fecha";
    fecha.textContent = entrada.fecha;
    p.append(fecha);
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

function crearPaginaEntrada(entrada, tipo) {
  const p = crearPagina("diario-pagina diario-pagina-" + tipo);
  aplicarAjustePlantilla(p, tipo);
  crearContenidoEntrada(p, entrada, tipo);
  return p;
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
  iniciarBotonesTransparentes(p, plantillaActiva);

  function prepararEditorBotones(plantilla) {
    if (!modoEditorBotones) return;

    limpiarEditorBotones(p, layout);

    if (plantilla === "foto") {
      iniciarEditorBotonesFotografia(p, layout);
    } else if (plantilla === "fotoVertical") {
      iniciarEditorBotonesFotografiaVertical(p, layout);
    } else if (plantilla === "recuerdo") {
      iniciarEditorBotonesRecuerdos(p, layout);
    } else if (plantilla === "recuerdoVertical") {
      iniciarEditorBotonesRecuerdosVertical(p, layout);
    }
  }

  prepararEditorBotones(plantillaActiva);

  let generacionFoto = 0;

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
          prepararEditorBotones(plantillaActiva);

          const botonFoto = p.querySelector(
            '.diario-boton-transparente[aria-label="Añadir fotografías"]'
          ) || boton;

          for (const propiedad of ["left", "top", "width", "height"]) {
            vista.style.setProperty(
              propiedad,
              botonFoto.style.getPropertyValue(propiedad),
              "important"
            );
          }

          vista.style.setProperty(
            "left",
            `calc(${vista.style.getPropertyValue("left")} - 4px)`,
            "important"
          );
          vista.style.setProperty(
            "top",
            `calc(${vista.style.getPropertyValue("top")} - ${esVertical ? 5 : 2}px)`,
            "important"
          );
          vista.style.setProperty(
            "width",
            `calc(${vista.style.getPropertyValue("width")} + ${esVertical ? 8 : 5}px)`,
            "important"
          );
          vista.style.setProperty(
            "height",
            `calc(${vista.style.getPropertyValue("height")} + ${esVertical ? 9 : 6}px)`,
            "important"
          );
          vista.style.setProperty("border-radius", "8px", "important");

          vista.style.setProperty("object-fit", "cover", "important");
          vista.style.setProperty("object-position", "center", "important");
          vista.style.setProperty(
            "transform",
            esVertical ? "translate(3px, 5px)" : "translate(3px, 3px)",
            "important"
          );
          vista.style.setProperty(
            "clip-path",
            esVertical ? "inset(4px 0 0 4px round 8px)" : "inset(5px 0 0 7px round 8px)",
            "important"
          );

          let marcoFoto = p.querySelector(".diario-formulario-foto-marco");

          if (!marcoFoto) {
            marcoFoto = document.createElement("div");
            marcoFoto.className = "diario-formulario-foto-marco";
            p.appendChild(marcoFoto);
          }

          const ajusteBorde = esVertical
            ? { izquierda: 4, arriba: 4 }
            : { izquierda: 7, arriba: 5 };

          for (const propiedad of ["left", "top", "width", "height"]) {
            marcoFoto.style.setProperty(
              propiedad,
              vista.style.getPropertyValue(propiedad),
              "important"
            );
          }

          marcoFoto.style.setProperty(
            "left",
            `calc(${vista.style.getPropertyValue("left")} + ${ajusteBorde.izquierda}px)`,
            "important"
          );
          marcoFoto.style.setProperty(
            "top",
            `calc(${vista.style.getPropertyValue("top")} + ${ajusteBorde.arriba}px)`,
            "important"
          );
          marcoFoto.style.setProperty(
            "width",
            `calc(${vista.style.getPropertyValue("width")} - ${ajusteBorde.izquierda}px)`,
            "important"
          );
          marcoFoto.style.setProperty(
            "height",
            `calc(${vista.style.getPropertyValue("height")} - ${ajusteBorde.arriba}px)`,
            "important"
          );
          marcoFoto.style.setProperty(
            "transform",
            vista.style.getPropertyValue("transform"),
            "important"
          );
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
      boton.addEventListener("click", () => selector.click());
    }

    if (accion === "Escribir") {
      boton.addEventListener("click", () => {
        let editor = p.querySelector(".diario-editor-texto-nuevo");

        if (!editor) {
          editor = crearEditorTextoNuevo(p, {
            tipo,
            texto: datosFormulario.texto,
            alCambiar: valor => { datosFormulario.texto = valor; }
          });
        }

        boton.style.pointerEvents = "none";
        editor.focus();
      });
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

  crearPortada();
  crearIndice();
  const fotoDiaria = await obtenerFotoDiaria(todas);
  crearPresentacion(fotoDiaria);

  const inicioHistoria = paginas.length;
  if (!todas.length) {
    const p = crearPagina("diario-pagina");
    texto(p, "Todavía no hay páginas guardadas. Esta historia acaba de empezar…");
    accionPie(p, "Índice", volverIndice);
  } else {
    todas.forEach(entrada => crearPaginaEntrada(entrada, entrada.tipo));
  }
  paginasApartados.historia = inicioHistoria;
}

async function reconstruirLibro(destino = navegacion) {
  const elemento = document.getElementById("diario-pageflip");
  if (!elemento) return;

  const numeroAnterior = pageFlip?.getCurrentPageIndex?.() ?? 0;
  const urlsAnteriores = urlsFotos;
  urlsFotos = [];

  await construirPaginas();

  if (pageFlip) {
    if (typeof pageFlip.updateFromHtml !== "function") {
      urlsFotos.forEach(url => URL.revokeObjectURL(url));
      urlsFotos = urlsAnteriores;
      throw new Error("Esta versión de PageFlip no permite actualizar las páginas.");
    }
    pageFlip.updateFromHtml(paginas);
    urlsAnteriores.forEach(url => URL.revokeObjectURL(url));
  } else {
    elemento.replaceChildren();
    paginas.forEach(pagina => elemento.append(pagina));

    pageFlip = new PageFlip(elemento, {
      width: 848, height: 1264, size: "stretch",
      minWidth: 240, maxWidth: 848,
      minHeight: 358, maxHeight: 1264,
      showCover: true, usePortrait: true,
      drawShadow: true, maxShadowOpacity: 0.5,
      flippingTime: 2000, mobileScrollSupport: false,
      useMouseEvents: true, showPageCorners: false,
      disableFlipByClick: true, swipeDistance: 20, startPage: 0
    });

    pageFlip.loadFromHTML(elemento.querySelectorAll(".page"));
    pageFlip.on("flip", evento => {
      const actual = evento.data;
      if (actual === indicePagina) {
        navegacion = { tipo: "indice", numero: 0 };
      } else if (actual === indicePagina + 1) {
        navegacion = { tipo: "presentacion", numero: 0 };
      } else if (actual >= paginasApartados.historia) {
        navegacion = { tipo: "historia", numero: actual - paginasApartados.historia };
      }
    });
  }

  const destinoPagina = destino?.tipo === "indice" ? indicePagina :
    destino?.tipo === "presentacion" ? indicePagina + 1 :
    destino?.tipo === "historia" ? paginasApartados.historia + (destino.numero || 0) :
    paginasApartados.historia;

  requestAnimationFrame(() => {
    const instancia = pageFlip;
    if (!instancia) return;
    const maximo = Math.max(0, paginas.length - 1);
    instancia.turnToPage(Math.min(destinoPagina ?? numeroAnterior, maximo));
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
  const indice = document.getElementById("diario-indice-superpuesto");
  const contenido = document.getElementById("diario-libro-contenido");
  if (!formulario || !animacion) return;

  formulario.replaceChildren(crearFormulario(tipo));
  formulario.hidden = false;
  formularioActivo = true;
  if (indice) indice.hidden = true;
  if (contenido) contenido.hidden = true;
  animacion.hidden = true;
}

async function entrarAlLibro(destino) {
  const animacion = document.getElementById("diario-animacion");
  const contenido = document.getElementById("diario-libro-contenido");
  const indice = document.getElementById("diario-indice-superpuesto");
  const formulario = document.getElementById("diario-formulario-contenido");
  if (!abierto || !animacion || !contenido) return;

  formularioActivo = false;
  if (formulario) { formulario.hidden = true; formulario.replaceChildren(); }
  if (indice) indice.hidden = true;
  animacion.hidden = true;
  contenido.hidden = false;

  navegacion = { tipo: destino?.tipo || "historia", numero: destino?.numero ?? 0 };

  if (!pageFlip) {
    await reconstruirLibro(destino);
    return;
  }

  const destinoPagina = destino?.tipo === "indice" ? indicePagina :
    destino?.tipo === "presentacion" ? indicePagina + 1 :
    destino?.tipo === "historia" ? paginasApartados.historia + (destino.numero || 0) :
    paginasApartados.historia;

  requestAnimationFrame(() => {
    const instancia = pageFlip;
    if (!instancia) return;
    instancia.turnToPage(Math.min(destinoPagina, paginas.length - 1));
    if (destino?.pasarPagina) {
      setTimeout(() => {
        if (pageFlip === instancia) instancia.flipNext();
      }, 80);
    }
  });
}
function prepararPortadaDiario() {
  const caja = document.getElementById("diario");
  const animacion = document.getElementById("diario-animacion");
  const contenido = document.getElementById("diario-libro-contenido");
  const formulario = document.getElementById("diario-formulario-contenido");
  const indice = document.getElementById("diario-indice-superpuesto");
  const video = animacion?.querySelector("video");
  const boton = document.getElementById("diario-abrir-candado");
  if (!caja || !animacion || !contenido || !video || !boton) return;

  caja.style.display = "block";
  abierto = true;
  contenido.hidden = true;
  if (formulario) { formulario.hidden = true; formulario.replaceChildren(); }
  formularioActivo = false;
  animacion.hidden = false;
  if (indice) indice.hidden = true;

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

  if (indice && !indice.dataset.conectado) {
    indice.dataset.conectado = "1";

    indice.querySelectorAll("[data-diario-apartado]").forEach(botonIndice => {
      botonIndice.addEventListener("click", () => {
        abrirApartado(botonIndice.dataset.diarioApartado);
      });
    });

    let gesto = null;

    indice.addEventListener("pointerdown", evento => {
      if (!evento.isPrimary || evento.button !== 0) return;
      gesto = { id: evento.pointerId, x: evento.clientX, y: evento.clientY };
    });

    indice.addEventListener("pointerup", evento => {
      if (!gesto || evento.pointerId !== gesto.id) return;

      const dx = evento.clientX - gesto.x;
      const dy = evento.clientY - gesto.y;
      gesto = null;

      if (dx < -50 && Math.abs(dy) < 80) {
        evento.preventDefault();
        evento.stopPropagation();
        entrarAlLibro({ tipo: "indice", numero: 0, pasarPagina: true });
      }
    });

    indice.addEventListener("pointercancel", () => { gesto = null; });
  }

  video.onended = () => {
    if (!abierto) return;
    video.pause();
    animacion.hidden = false;
    if (indice) indice.hidden = false;
  };
}

function cerrarDiario() {
  abierto = false;
  generacion++;
  const caja = document.getElementById("diario");
  const video = document.querySelector("#diario-animacion video");
  const boton = document.getElementById("diario-abrir-candado");
  const indice = document.getElementById("diario-indice-superpuesto");
  const contenido = document.getElementById("diario-libro-contenido");
  const formulario = document.getElementById("diario-formulario-contenido");

  if (video) { video.pause(); video.currentTime = 0; video.onended = null; }
  if (boton) boton.hidden = false;
  if (indice) indice.hidden = true;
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
