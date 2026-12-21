export function crearEditorTextoNuevo(pagina, opciones = {}) {
  const {
    tipo = "recuerdo",
    plantilla = tipo,
    texto = "",
    alCambiar = () => {}
  } = opciones;

  const editor = document.createElement("textarea");
  editor.className = "diario-editor-texto-nuevo";
  editor.dataset.tipo = tipo;
  editor.dataset.plantilla = plantilla;
  editor.setAttribute("aria-label", "Texto de " + tipo);
  editor.placeholder = "Escribe aquí...";
  editor.value = texto;
  editor.spellcheck = true;

  editor.addEventListener("input", () => {
    alCambiar(editor.value);
  });

  const botonEscribir = pagina.querySelector(
    '.diario-boton-transparente[aria-label="Escribir"]'
  );

  if (botonEscribir) {
    for (const propiedad of ["left", "top", "width", "height"]) {
      editor.style.setProperty(
        propiedad,
        botonEscribir.style.getPropertyValue(propiedad),
        "important"
      );
    }

    if (plantilla === "mensaje" || plantilla === "dedicatoria") {
      editor.style.setProperty("height", `calc(${(200 / 1264 * 100)}% - (1.45em - 3px))`, "important");
      editor.style.setProperty("max-height", `calc(${(200 / 1264 * 100)}% - (1.45em - 3px))`, "important");
      editor.style.setProperty("overflow-y", "auto", "important");
      editor.style.setProperty("overflow-x", "hidden", "important");
      editor.style.setProperty("overscroll-behavior", "contain", "important");
      editor.style.setProperty("touch-action", "pan-y", "important");
    }

    if (plantilla === "recuerdoVertical") {
      const estilosBoton = window.getComputedStyle(botonEscribir);

      editor.style.setProperty("left", estilosBoton.left, "important");
      editor.style.setProperty(
        "top",
        `calc(${estilosBoton.top} + 10px)`,
        "important"
      );
      editor.style.setProperty("width", estilosBoton.width, "important");
      editor.style.setProperty("height", estilosBoton.height, "important");
    }

    const posicionIzquierda = botonEscribir.style.getPropertyValue("left");

    if (posicionIzquierda) {
      const esRecuerdoHorizontal = plantilla === "recuerdo";

      editor.style.setProperty(
        "left",
        `calc(${posicionIzquierda} + ${plantilla === "recuerdoVertical" ? 0 : esRecuerdoHorizontal ? 5 : 10}px)`,
        "important"
      );

      if (esRecuerdoHorizontal) {
        const posicionSuperior = botonEscribir.style.getPropertyValue("top");
        editor.style.setProperty(
          "top",
          `calc(${posicionSuperior} + 15px)`,
          "important"
        );
      }

      if (plantilla === "foto") {
        editor.style.setProperty("left", "15.3302%", "important");
        editor.style.setProperty("top", "34.4146%", "important");
      }
    }
  }

  pagina.append(editor);

  requestAnimationFrame(() => editor.focus());

  return editor;
}
