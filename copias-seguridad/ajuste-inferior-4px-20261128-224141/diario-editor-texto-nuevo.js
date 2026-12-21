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

    requestAnimationFrame(() => {
      editor.scrollTop = editor.scrollHeight;
    });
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
      editor.style.setProperty("box-sizing", "border-box", "important");
      editor.style.setProperty("height", "calc(3 * (1.45em - 3px) + 12px)", "important");
      editor.style.setProperty("min-height", "calc(4.35em + 7px)", "important");
      editor.style.setProperty("max-height", "calc(3 * (1.45em - 3px) + 12px)", "important");
      editor.style.setProperty("padding", "6px 2%", "important");
      editor.style.setProperty("overflow-y", "auto", "important");
      editor.style.setProperty("overflow-x", "hidden", "important");
      editor.style.setProperty("overscroll-behavior", "contain", "important");
      editor.style.setProperty("touch-action", "pan-y", "important");
      editor.style.setProperty("scroll-behavior", "auto", "important");
      editor.style.setProperty("resize", "none", "important");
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

  if (plantilla === "mensaje" || plantilla === "dedicatoria") {
    requestAnimationFrame(() => {
      const estilos = window.getComputedStyle(editor);
      const interlineado = parseFloat(estilos.lineHeight);
      const paddingSuperior = parseFloat(estilos.paddingTop) || 0;
      const paddingInferior = parseFloat(estilos.paddingBottom) || 0;

      if (Number.isFinite(interlineado) && interlineado > 0) {
        const altura = interlineado * 3 + paddingSuperior + paddingInferior - 8;

        editor.style.setProperty("box-sizing", "border-box", "important");
        editor.style.setProperty("height", altura + "px", "important");
        editor.style.setProperty("min-height", altura + "px", "important");
        editor.style.setProperty("max-height", altura + "px", "important");
        editor.style.setProperty("overflow-y", "auto", "important");
        editor.style.setProperty("overflow-x", "hidden", "important");
        editor.style.setProperty("overscroll-behavior", "contain", "important");
        editor.style.setProperty("touch-action", "pan-y", "important");
        editor.style.setProperty("resize", "none", "important");
      }
    });
  }

  requestAnimationFrame(() => editor.focus());

  return editor;
}
