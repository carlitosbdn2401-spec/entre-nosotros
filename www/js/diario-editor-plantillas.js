import "../css/diario-editor-plantillas.css";
import { PageFlip } from "page-flip";
import { distribuirGaleriaNueva } from "./diario-galeria-algoritmo.js";
import { guardarPosicionGaleria } from "./diario-sync.js";
const ANCHO = 848;
const ALTO = 1264;
const PLANTILLAS = ["foto", "fotoVertical", "recuerdo", "recuerdoVertical", "mensaje", "dedicatoria"];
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

  // Mensajes utiliza las mismas coordenadas guardadas de Dedicatorías.
  if (plantilla === "mensaje") {
    try {
      const posicionesDedicatoria = JSON.parse(
        localStorage.getItem(`${CLAVE}-dedicatoria`) || "{}"
      );

      for (const item of DEFINICIONES) {
        const posicion = posicionesDedicatoria[item.id];
        if (!posicion) continue;

        for (const propiedad of ["x", "y", "ancho", "alto"]) {
          const valor = Number(posicion[propiedad]);
          if (Number.isFinite(valor)) {
            base[item.id][propiedad] = valor;
          }
        }
      }
    } catch (error) {
      console.warn("No se pudieron compartir las coordenadas de Dedicatorías:", error);
    }
  }

  // Coordenadas definitivas del JSON para Mensaje y Dedicatoria.
  if (plantilla === "mensaje" || plantilla === "dedicatoria") {
    Object.assign(base, {
      "no-me-gusta": { x: 155, y: 775, ancho: 496, alto: 63 },
      "me-encanta": { x: 151, y: 680, ancho: 505, alto: 71 },
      "me-emociona": { x: 152, y: 860, ancho: 500, alto: 68 },
      "me-hace-reir": { x: 153, y: 950, ancho: 500, alto: 68 },
      "me-calienta": { x: 150, y: 1040, ancho: 500, alto: 68 },
      "indice": { x: 36, y: 1140, ancho: 215, alto: 78 },
      "eliminar": { x: 542, y: 1135, ancho: 210, alto: 88 },
      "galeria": { x: 152, y: 139, ancho: 501, alto: 261 },
      "fotografia": { x: 0, y: 0, ancho: 0, alto: 0 }
    });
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

export function aplicarPosicionContenidoPlantilla(elemento, plantilla) {
  if (!elemento) return;

  const posicion = leerConfiguracion(plantilla).galeria;
  if (!posicion) return;

  const esHorizontalFoto = plantilla === "foto";
  const esHorizontalRecuerdo = plantilla === "recuerdo";

  elemento.style.left = `${
    (esHorizontalFoto ? 138 : esHorizontalRecuerdo ? 145 : (plantilla === "fotoVertical" || plantilla === "recuerdoVertical") ? 452 : posicion.x) / ANCHO * 100
  }%`;
  elemento.style.top = `${
    (esHorizontalFoto ? 450 : esHorizontalRecuerdo ? 422 : (plantilla === "fotoVertical" || plantilla === "recuerdoVertical") ? 348 : posicion.y) / ALTO * 100
  }%`;
  elemento.style.width = `${posicion.ancho / ANCHO * 100}%`;
  elemento.style.height = `${posicion.alto / ALTO * 100}%`;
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

  const resultados = await Promise.all(candidatas.map(async (entrada, orden) => {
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
        return {
          entrada,
          src,
          temporal,
          orden,
          anchoOriginal: medidas.ancho,
          altoOriginal: medidas.alto,
          galeriaPosicion: entrada.galeriaPosicion || null
        };
      }
    } catch {}

    if (temporal) URL.revokeObjectURL(src);
    return null;
  }));

  return resultados.filter(Boolean);
}

function tamanoFotoGaleria(foto) {
  return Number(foto.anchoOriginal) >= Number(foto.altoOriginal)
    ? { w: 164.51, h: 118.82 }
    : { w: 107.33, h: 152.87 };
}

function crearMarcoFotoGaleria(foto, posicion, desplazamientoY = 0) {
  const marcoFoto = document.createElement("div");

  // Medidas y posiciones expresadas directamente en píxeles.
  const dimensiones = tamanoFotoGaleria(foto);
  const ancho = dimensiones.w;
  const alto = dimensiones.h;
  const izquierda = posicion.x;
  const arriba = posicion.y + desplazamientoY;

  marcoFoto.style.cssText =
    `position:absolute;left:${izquierda}px;top:${arriba}px;` +
    `width:${ancho}px;height:${alto}px;` +
    "box-sizing:border-box;overflow:visible;" +
    "border-radius:16px;pointer-events:none;";

  const imagen = document.createElement("img");
  imagen.src = foto.src;
  imagen.alt = "Fotografía de nuestra galería";

  imagen.style.setProperty("display", "block", "important");
  imagen.style.setProperty("position", "absolute", "important");
  imagen.style.setProperty("left", "0", "important");
  imagen.style.setProperty("top", "0", "important");
  imagen.style.setProperty("width", `${ancho}px`, "important");
  imagen.style.setProperty("height", `${alto}px`, "important");
  imagen.style.setProperty("box-sizing", "border-box", "important");
  imagen.style.setProperty("max-width", "none", "important");
  imagen.style.setProperty("max-height", "none", "important");
  imagen.style.setProperty("object-fit", "cover", "important");
  imagen.style.setProperty("object-position", "center", "important");
  imagen.style.setProperty("border-radius", "14px", "important");
  imagen.style.setProperty("clip-path", "none", "important");
  imagen.style.setProperty("-webkit-clip-path", "none", "important");
  imagen.style.setProperty("margin", "0", "important");

  marcoFoto.append(imagen);



  const borde = document.createElement("div");
  borde.style.cssText =
    "position:absolute;inset:0;" +
    "box-sizing:border-box;" +
    "border:2px solid #D4AF37;" +
    "border-radius:16px;" +
    "background:transparent;" +
    "box-shadow:" +
      "inset 0 1px 0 rgba(255,245,200,.85)," +
      "inset 0 -1px 0 rgba(255,245,195,.95)," +
      "inset 0 2px 2px rgba(255,239,207,.28)," +
      "inset 0 -5px 8px rgba(0,0,0,.32)," +
      "inset 0 0 0 1px rgba(212,175,55,.10)," +
      "0 0 0 rgba(0,0,0,0);" +
    "pointer-events:none;z-index:2;";

  marcoFoto.append(borde);
return marcoFoto;
}
function abrirFotoAmpliada(foto, fondo) {
  const visor = document.createElement("div");

  visor.style.cssText =
    "position:fixed;inset:0;z-index:2147483647;" +
    "display:flex;align-items:center;justify-content:center;" +
    "width:100%;height:100%;padding:12px;" +
    "box-sizing:border-box;background:url(\"/assets/nuestra-historia/Aterciopeladocereza-final.webp\") center center / cover no-repeat;" +
    "cursor:zoom-out;";

  const marco = document.createElement("div");
  marco.style.cssText =
    "position:relative;display:inline-block;" +
    "width:fit-content;height:fit-content;" +
    "max-width:96vw;max-height:94dvh;" +
    "box-sizing:border-box;border:2px solid transparent;" +
    "border-radius:16px;" +
    "background-image:" +
      "linear-gradient(transparent,transparent)," +
      "linear-gradient(135deg,#9A7B1C 0%,#D4AF37 18%,#F3E5AB 38%,#D4AF37 55%,#B38F27 78%,#F3E5AB 100%);" +
    "background-origin:padding-box,border-box;" +
    "background-clip:padding-box,border-box;" +
    "background-position:center,center;" +
    "background-size:cover,auto;" +
    "background-repeat:no-repeat,no-repeat;" +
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
    "line-height:0;flex:none;";

  const imagen = document.createElement("img");
  imagen.src = foto.src;
  imagen.alt = "Fotografía ampliada";
  imagen.draggable = false;

  imagen.style.setProperty("display", "block", "important");
  imagen.style.setProperty("width", "auto", "important");
  imagen.style.setProperty("height", "auto", "important");
  imagen.style.setProperty("max-width", "calc(96vw - 4px)", "important");
  imagen.style.setProperty("max-height", "calc(94dvh - 4px)", "important");
  imagen.style.setProperty("object-fit", "contain", "important");
  imagen.style.setProperty("object-position", "center", "important");
  imagen.style.setProperty("margin", "0", "important");
  imagen.style.setProperty("border", "0", "important");
  imagen.style.setProperty("border-radius", "14px", "important");
  imagen.style.setProperty("box-sizing", "border-box", "important");

  marco.append(imagen);
  visor.append(marco);

  visor.addEventListener("click", evento => {
    evento.stopPropagation();
    visor.remove();
  });

  fondo.append(visor);
}

function distribuirTextosGaleria(entradas) {
  const ANCHO = 164.51;
  const X_IZQUIERDA = 27;
  const X_DERECHA = 195.51;
  const Y_INICIAL = 169;
  const Y_FINAL = 751;
  const SEPARACION = 4;
  const ALTO_MAXIMO = Y_FINAL - Y_INICIAL;

  const medidor = document.createElement("div");
  medidor.style.cssText =
    "position:fixed;left:-10000px;top:0;" +
    "width:" + ANCHO + "px;" +
    "height:auto;min-height:0;" +
    "box-sizing:border-box;padding:2px;" +
    "white-space:pre-wrap;overflow-wrap:anywhere;" +
    "text-align:center;" +
    "font-family:'Great Vibes',cursive;" +
    "font-size:20px;" +
    "font-weight:400;line-height:1.2;" +
    "visibility:hidden;pointer-events:none;";
  document.body.appendChild(medidor);

  const medidas = entradas.map(entrada => {
    medidor.textContent = entrada.texto || "";
    const altura = Math.ceil(medidor.scrollHeight + 4);
    return {
      texto: entrada.texto || "",
      altura: Math.min(altura, ALTO_MAXIMO),
      desbordado: altura > ALTO_MAXIMO
    };
  });

  medidor.remove();

  const paginas = [];
  let numeroPagina = 0;
  let posicionesY = [Y_INICIAL, Y_INICIAL];

  paginas.push([]);

  medidas.forEach((item, indice) => {
    const columna = indice % 2;
    const y = posicionesY[columna];

    // Si el mensaje no cabe, comienza una página nueva
    // para mantener el orden cronológico de los mensajes.
    if (y + item.altura > Y_FINAL) {
      numeroPagina++;
      paginas.push([]);
      posicionesY = [Y_INICIAL, Y_INICIAL];
    }

    const columnaActual = indice % 2;
    const posicionY = posicionesY[columnaActual];

    paginas[numeroPagina].push({
      texto: item.texto,
      x: columnaActual === 0 ? X_IZQUIERDA : X_DERECHA,
      y: posicionY,
      w: ANCHO,
      h: item.altura,
      desbordado: item.desbordado
    });

    // Cada columna avanza según la altura de su propio marco.
    posicionesY[columnaActual] =
      posicionY + item.altura + SEPARACION;
  });

  return paginas;
}

async function mostrarGaleria(plantilla, recuperarEntradas) {
  const esTexto = plantilla === "mensaje" || plantilla === "dedicatoria";
  const esMensaje = plantilla === "mensaje";
  const esRecuerdo = plantilla === "recuerdo" || plantilla === "recuerdoVertical";
  const esGaleriaFotos = !esTexto && !esRecuerdo;
  const tipo = esTexto ? plantilla : esRecuerdo ? "recuerdo" : "foto";
  const src = esTexto
    ? (esMensaje ? "/assets/Me.webp" : "/assets/De.webp")
    : esRecuerdo
      ? "/assets/diario/GaleriaRecuerdos.webp"
      : "/assets/diario/GaleriaFotos.webp";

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

  const fondo = document.createElement("div");
  fondo.className = "diario-galeria-nueva";

    // Reverso vacío exclusivo de las galerías Fotos y Recuerdos.
    if (!esTexto) {
      fondo.classList.add("diario-galeria-con-reverso");
      fondo.style.setProperty(
        "--diario-galeria-reverso",
        esRecuerdo ? "rgb(157, 127, 101)" : "rgb(148, 121, 92)"
      );
    }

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
    'url("/assets/diario/fondo-aterciopelado-cereza.webp") center center / cover no-repeat',
    "important"
  );
  fondo.style.setProperty("overflow", "hidden", "important");

  let pageFlipGaleria = null;

  const terminar = () => {
    if (pageFlipGaleria) {
      try { pageFlipGaleria.destroy(); } catch (error) {
        console.warn("No se pudo destruir PageFlip:", error);
      }
      pageFlipGaleria = null;
    }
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
    fotos = esTexto ? [] : await cargarFotosGaleria(recuperarEntradas, tipo);

    const entradasTexto = esTexto
      ? (await recuperarEntradas())
          .filter(entrada =>
            entrada.tipo === tipo &&
            typeof entrada.texto === "string" &&
            entrada.texto.trim()
          )
          .sort((a, b) => fechaOrdenGaleria(a) - fechaOrdenGaleria(b))
      : [];

    const altoPantalla = window.visualViewport?.height || window.innerHeight;
    const altoDisponible = 600;

    if (esTexto) await document.fonts.ready;

    const paginas = esTexto
      ? distribuirTextosGaleria(entradasTexto)
      : distribuirGaleriaNueva(fotos, altoDisponible, window.innerWidth, 27, 151, esGaleriaFotos ? 15 : 0);

    // Guardar las posiciones en segundo plano, sin retrasar la apertura.
    if (!esTexto) {
      const guardados = [];

      for (let numeroPagina = 0; numeroPagina < paginas.length; numeroPagina++) {
        for (const posicion of paginas[numeroPagina]) {
          const foto = posicion.foto;

          if (!foto?._galeriaPosicionNueva || !foto.entrada) continue;

          guardados.push(
            guardarPosicionGaleria(foto.entrada, {
              x: posicion.x,
              y: posicion.y,
              w: posicion.w,
              h: posicion.h,
              pagina: numeroPagina
            }).then(() => {
              foto._galeriaPosicionNueva = false;
            }).catch(error => {
              console.error(
                "No se pudo guardar la posición de una fotografía:",
                error
              );
            })
          );
        }
      }

      void Promise.all(guardados);
    }

    const pista = document.createElement("div");
    pista.style.cssText =
      "position:relative;display:block;width:100vw;height:100dvh;" +
      "overflow:hidden;touch-action:pan-y;";

    const totalPaginas = Math.max(1, paginas.length);

    for (let numero = 0; numero < totalPaginas; numero++) {
      const pagina = document.createElement("div");
      pagina.className = "page";
      pagina.style.cssText =
        "position:relative;width:100%;height:100%;" +
        "display:flex;align-items:center;justify-content:center;";

      const marco = document.createElement("div");
      marco.className = "diario-galeria-frontal";
      marco.style.setProperty("position", "relative", "important");
      marco.style.setProperty("height", "100dvh", "important");
      marco.style.setProperty("width", "100vw", "important");
      marco.style.setProperty("height", "100dvh", "important");
      marco.style.setProperty("overflow", "visible", "important");
      marco.style.setProperty("transform", "none", "important");

      const imagenFondo = document.createElement("img");
      imagenFondo.src = src;
      imagenFondo.alt = esMensaje
        ? "Galería de mensajes"
        : plantilla === "dedicatoria"
          ? "Galería de dedicatorias"
          : esRecuerdo
            ? "Galería de recuerdos"
            : "Galería de fotografías";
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

      if (esTexto) {
        for (const posicion of (paginas[numero] || [])) {
          const marcoTexto = document.createElement("div");
          marcoTexto.className = "diario-galeria-marco-texto";

          marcoTexto.style.cssText =
            "position:absolute;" +
            "left:" + posicion.x + "px;" +
            "top:" + posicion.y + "px;" +
            "width:" + posicion.w + "px;" +
            "height:" + posicion.h + "px;" +
            "box-sizing:border-box;" +
            "overflow:hidden;" +
            "border-radius:16px;" +
            "background:transparent;" +
            "pointer-events:none;" +
            "z-index:5;";

          const elementoTexto = document.createElement("div");
          elementoTexto.className = "diario-galeria-texto";
          elementoTexto.textContent = posicion.texto;

          elementoTexto.style.cssText =
            "position:relative;" +
            "display:block;" +
            "width:100%;height:100%;" +
            "min-height:0;" +
            "box-sizing:border-box;" +
            "padding:2px;" +
            "white-space:pre-wrap;" +
            "overflow-wrap:anywhere;" +
            "text-align:center;" +
            "font-family:'Great Vibes',cursive;" +
            "font-size:20px;" +
            "font-weight:400;" +
            "line-height:1.2;" +
            "color:#49252b;" +
            (posicion.desbordado
              ? "overflow-y:auto;"
              : "overflow:hidden;");

          const bordeTexto = document.createElement("div");
          bordeTexto.style.cssText =
            "position:absolute;inset:0;" +
            "box-sizing:border-box;" +
            "border:2px solid transparent;" +
            "border-radius:16px;" +
            "padding:2px;" +
            "background:linear-gradient(135deg,#9A7B1C 0%,#D4AF37 18%,#F3E5AB 38%,#D4AF37 55%,#B38F27 78%,#F3E5AB 100%);" +
            "box-shadow:" +
              "inset 0 1px 0 rgba(255,245,200,.85)," +
              "inset 0 -1px 0 rgba(255,245,195,.95);" +
            "pointer-events:none;z-index:2;";

          bordeTexto.style.setProperty(
            "-webkit-mask",
            "linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0)"
          );
          bordeTexto.style.setProperty("-webkit-mask-composite", "xor");
          bordeTexto.style.setProperty(
            "mask",
            "linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0)"
          );
          bordeTexto.style.setProperty("mask-composite", "exclude");

          marcoTexto.append(elementoTexto, bordeTexto);
          capaFotos.append(marcoTexto);
        }
      } else {
        for (const posicion of (paginas[numero] || [])) {
        const marcoFoto = crearMarcoFotoGaleria(posicion.foto, posicion, esGaleriaFotos ? 15 : 0);
        const recorte = marcoFoto.children[0];
        const borde = marcoFoto.children[1];

        marcoFoto.style.setProperty("pointer-events", "auto", "important");
        marcoFoto.style.setProperty("cursor", "zoom-in", "important");
        marcoFoto.setAttribute("role", "button");
        marcoFoto.setAttribute("tabindex", "0");
        marcoFoto.setAttribute("aria-label", "Ampliar fotografía");

        // ZOOM: separar el toque de fotografía de los gestos de PageFlip.
        let inicioToqueFoto = null;

        marcoFoto.addEventListener("pointerdown", evento => {
          evento.stopPropagation();

          if (evento.isPrimary === false) return;

          inicioToqueFoto = {
            x: evento.clientX,
            y: evento.clientY,
            id: evento.pointerId
          };

          try {
            marcoFoto.setPointerCapture(evento.pointerId);
          } catch {}
        }, true);

        marcoFoto.addEventListener("pointerup", evento => {
          evento.stopPropagation();

          if (!inicioToqueFoto || inicioToqueFoto.id !== evento.pointerId) {
            return;
          }

          const movimiento = Math.hypot(
            evento.clientX - inicioToqueFoto.x,
            evento.clientY - inicioToqueFoto.y
          );

          inicioToqueFoto = null;

          if (movimiento <= 12) {
            abrirFotoAmpliada(posicion.foto, fondo);
          }
        }, true);

        marcoFoto.addEventListener("pointercancel", evento => {
          evento.stopPropagation();
          inicioToqueFoto = null;
        }, true);

        marcoFoto.addEventListener("click", evento => {
          evento.stopPropagation();
        });

        marcoFoto.addEventListener("keydown", evento => {
          if (evento.key === "Enter" || evento.key === " ") {
            evento.preventDefault();
            abrirFotoAmpliada(posicion.foto, fondo);
          }
        });

        capaFotos.append(marcoFoto);
        }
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
      cerrar.addEventListener("click", async evento => {
        evento.preventDefault();
        evento.stopPropagation();

        terminar();

        const diario = await import("./diario-libro.js");
        await diario.volverIndice();
      });

      marco.append(imagenFondo, capaFotos, cerrar);
      if (!esTexto) {
        const reverso = document.createElement("div");
        reverso.className = "diario-galeria-reverso";
        reverso.setAttribute("aria-hidden", "true");
        reverso.style.cssText =
          "position:absolute!important;inset:0!important;width:100%!important;height:100%!important;" +
          "background:var(--diario-galeria-reverso)!important;" +
          "transform:rotateY(180deg)!important;" +
          "backface-visibility:hidden!important;-webkit-backface-visibility:hidden!important;" +
          "pointer-events:none!important;";
        marco.style.setProperty("backface-visibility", "hidden", "important");
        marco.style.setProperty("-webkit-backface-visibility", "hidden", "important");

        pagina.append(reverso, marco);
      } else {
        pagina.append(marco);
      }
      pista.append(pagina);
    }

    pista.addEventListener("click", evento => {
      if (evento.target === pista) terminar();
    });

    fondo.addEventListener("click", evento => {
      if (evento.target === fondo) terminar();
    });

    // PREDECODIFICAR EN PARALELO LAS IMÁGENES DE TODAS LAS HOJAS.
    // Evita que el navegador tenga que decodificarlas durante los giros.
    if (!esTexto) {
      const imagenesGaleria = Array.from(pista.querySelectorAll("img"));

      await Promise.all(
        imagenesGaleria.map(imagen =>
          typeof imagen.decode === "function"
            ? imagen.decode().catch(() => {})
            : Promise.resolve()
        )
      );

      console.info(
        "Galería: imágenes decodificadas en paralelo:",
        imagenesGaleria.length
      );
    }

    fondo.append(pista);

    document.body.append(fondo);

    document.documentElement.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = `-${scrollX}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";

    const anchoVista = Math.max(1, Math.round(pista.clientWidth));
    const altoVista = Math.max(1, Math.round(pista.clientHeight));

    pageFlipGaleria = new PageFlip(pista, {
      width: anchoVista,
      height: altoVista,
      size: "stretch",
      minWidth: Math.floor(anchoVista / 2) + 1,
      maxWidth: anchoVista,
      minHeight: 1,
      maxHeight: altoVista,
      showCover: false,
      usePortrait: true,
      drawShadow: false,
      maxShadowOpacity: 0.5,
      flippingTime: 2200,
      mobileScrollSupport: false,
      useMouseEvents: true,
      showPageCorners: false,
      disableFlipByClick: true,
      swipeDistance: 20,
      startPage: 0
    });

    pageFlipGaleria.loadFromHTML(pista.querySelectorAll(".page"));

    // PAGEFLIP: completar el giro al soltar, en ambas direcciones.
    {
      const controlador = pageFlipGaleria.flipController;

      if (
        !controlador ||
        typeof controlador.getCalculation !== "function" ||
        typeof controlador.animateFlippingTo !== "function" ||
        !controlador.render
      ) {
        throw new Error("No se ha podido acceder al controlador interno de PageFlip de la galería.");
      }

      controlador.stopMove = function () {
        if (null === this.calc) return;

        const posicion = this.calc.getPosition();
        const rect = this.getBoundsRect();
        const progreso = this.calc.getFlippingProgress();
        const completar = progreso >= 10;
        const y = "bottom" === this.calc.getCorner() ? rect.height : 0;

        if (posicion.x <= 0) {
          this.animateFlippingTo(
            posicion,
            completar ? { x: -rect.pageWidth, y } : { x: 0, y },
            true
          );
        } else {
          this.animateFlippingTo(
            posicion,
            completar ? { x: rect.pageWidth, y } : { x: 0, y },
            false
          );
        }
      };
    }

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
  for (const registro of paginasRegistradas.values()) {
    registro.pagina.classList.add("diario-botones-invisibles");
  }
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

    const nombreBoton = definicion.id === "galeria"
      ? (plantilla === "mensaje" ? "Mensaje" :
         plantilla === "dedicatoria" ? "Dedicatoria" : definicion.texto)
      : definicion.texto;
    boton.textContent = nombreBoton;
    boton.setAttribute("aria-label", nombreBoton);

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
  if (panelEditor) panelEditor.hidden = true;
}

export function seleccionarPaginaEditorPlantillas(indice) {
  paginaActiva = Number(indice);

  for (const registro of paginasRegistradas.values()) {
    registro.pagina.classList.add("diario-botones-invisibles");
    registro.botones.forEach(boton => {
      boton.classList.remove("diario-editor-seleccionado");
    });
  }

  if (panelEditor) panelEditor.hidden = true;
}
