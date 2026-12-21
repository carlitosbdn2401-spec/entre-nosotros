export function crearEditorTextoNuevo(pagina, opciones = {}) {
  const {
    tipo = "recuerdo",
    texto = "",
    alCambiar = () => {}
  } = opciones;

  const editor = document.createElement("textarea");
  editor.className = "diario-editor-texto-nuevo";
  editor.dataset.tipo = tipo;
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

    const posicionIzquierda = botonEscribir.style.getPropertyValue("left");

    if (posicionIzquierda) {
      editor.style.setProperty(
        "left",
        `calc(${posicionIzquierda} + 10px)`,
        "important"
      );
    }
  }

  pagina.append(editor);

  requestAnimationFrame(() => editor.focus());

  return editor;
}
