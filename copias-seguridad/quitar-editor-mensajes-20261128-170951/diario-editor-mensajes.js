const CLAVE = "diario-editor-mensajes-v1";

const ELEMENTOS = [
  ["dedicatoria", "Dedicatoria"],
  ["me-encanta", "Me encanta"],
  ["no-me-gusta", "No me gusta"],
  ["me-emociona", "Me emociona"],
  ["me-hace-reir", "Me hace reír"],
  ["me-calienta", "Me calienta"],
  ["indice", "Índice"],
  ["eliminar", "Eliminar"]
];

const PREDETERMINADOS = {
  dedicatoria: { left: 379, top: 540, width: 90, height: 90 },
  "me-encanta": { left: 220, top: 1080, width: 80, height: 48 },
  "no-me-gusta": { left: 300, top: 1080, width: 80, height: 48 },
  "me-emociona": { left: 380, top: 1080, width: 80, height: 48 },
  "me-hace-reir": { left: 460, top: 1080, width: 80, height: 48 },
  "me-calienta": { left: 540, top: 1080, width: 80, height: 48 },
  indice: { left: 40, top: 1160, width: 150, height: 55 },
  eliminar: { left: 650, top: 1160, width: 150, height: 55 }
};

let configuracion;

function cargarConfiguracion() {
  if (configuracion) return configuracion;
  try {
    configuracion = {
      ...PREDETERMINADOS,
      ...JSON.parse(localStorage.getItem(CLAVE) || "{}")
    };
  } catch {
    configuracion = { ...PREDETERMINADOS };
  }
  for (const [id, base] of Object.entries(PREDETERMINADOS)) {
    configuracion[id] = {
      ...base,
      ...(configuracion[id] || {})
    };
  }
  return configuracion;
}

function guardarConfiguracion() {
  localStorage.setItem(CLAVE, JSON.stringify(cargarConfiguracion(), null, 2));
}

function aplicarPosicion(elemento, id) {
  const c = cargarConfiguracion()[id];
  if (!c || !elemento) return;

  elemento.style.setProperty("position", "absolute", "important");
  elemento.style.setProperty("left", c.left + "px", "important");
  elemento.style.setProperty("top", c.top + "px", "important");
  elemento.style.setProperty("width", c.width + "px", "important");
  elemento.style.setProperty("height", c.height + "px", "important");
  elemento.style.setProperty("box-sizing", "border-box", "important");
  elemento.style.setProperty("margin", "0", "important");
  elemento.style.setProperty("z-index", "100", "important");
  elemento.style.setProperty("display", "flex", "important");
  elemento.style.setProperty("visibility", "visible", "important");
  elemento.style.setProperty("opacity", "1", "important");
  elemento.style.setProperty("pointer-events", "auto", "important");
  elemento.style.setProperty("align-items", "center", "important");
  elemento.style.setProperty("justify-content", "center", "important");
}

function prepararElemento(elemento, id) {
  elemento.dataset.editorMensajes = id;
  aplicarPosicion(elemento, id);
}

function crearPanel() {
  let panel = document.getElementById("editor-mensajes-panel");
  if (panel) return panel;

  panel = document.createElement("section");
  panel.id = "editor-mensajes-panel";
  panel.style.cssText =
    "position:fixed;z-index:2147483647;left:8px;right:8px;bottom:8px;" +
    "height:200px;max-height:200px;box-sizing:border-box;overflow-y:auto;overflow-x:hidden;padding:7px;" +
    "background:linear-gradient(145deg,#321421,#10090d);" +
    "border:2px solid #c5a15b;border-radius:12px;" +
    "box-shadow:0 0 18px #000;color:#fff2dc;" +
    "font-family:Arial,sans-serif;display:none;";

  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <strong style="color:#e8c879;font-size:16px">EDITOR DEL DIARIO</strong>
      <button type="button" data-editor-cerrar
        style="padding:7px 13px;border:1px solid #c5a15b;border-radius:7px;background:#681b32;color:white">
        Cerrar
      </button>
    </div>
    <label style="display:block;margin-top:12px;font-size:13px">Elemento que quieres ajustar</label>
    <select data-editor-elemento
      style="width:100%;margin-top:5px;padding:10px;border-radius:7px;background:#fff2dc;color:#321421">
      ${ELEMENTOS.map(([id,nombre]) => `<option value="${id}">${nombre}</option>`).join("")}
    </select>
    <label style="display:block;margin-top:10px;font-size:13px">Acción</label>
    <select data-editor-accion
      style="width:100%;margin-top:5px;padding:9px;border-radius:7px;background:#fff2dc;color:#321421">
      <option value="mover">Mover</option>
      <option value="aumentar">Aumentar</option>
      <option value="disminuir">Disminuir</option>
    </select>
    <label style="display:block;margin-top:10px;font-size:13px">Incremento</label>
    <select data-editor-paso
      style="width:100%;margin-top:5px;padding:9px;border-radius:7px;background:#fff2dc;color:#321421">
      <option value="1">1 píxel</option>
      <option value="3" selected>3 píxeles</option>
      <option value="5">5 píxeles</option>
    </select>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:12px auto;max-width:230px">
      <span></span>
      <button type="button" data-editor-flecha="arriba">▲</button>
      <span></span>
      <button type="button" data-editor-flecha="izquierda">◀</button>
      <button type="button" data-editor-flecha="abajo">▼</button>
      <button type="button" data-editor-flecha="derecha">▶</button>
    </div>
    <button type="button" data-editor-json
      style="width:100%;padding:11px;border:1px solid #d6b65f;border-radius:8px;background:#681b32;color:white;font-weight:bold">
      Descargar configuración JSON
    </button>
    <p data-editor-estado style="font-size:12px;text-align:center;color:#e8c879;margin:9px 0 0">
      Selecciona un elemento y utiliza las flechas.
    </p>
  `;

  
  panel.querySelectorAll("label").forEach(e => {
    e.style.marginTop = "5px";
    e.style.fontSize = "11px";
  });
  panel.querySelectorAll("select").forEach(e => {
    e.style.marginTop = "2px";
    e.style.padding = "5px";
    e.style.fontSize = "12px";
  });
  panel.querySelectorAll("[data-editor-flecha]").forEach(e => {
    e.style.minHeight = "32px";
    e.style.fontSize = "17px";
  });
  panel.querySelector("[data-editor-json]").style.padding = "7px";
  panel.querySelector("[data-editor-json]").style.fontSize = "12px";
  panel.querySelector("[data-editor-json]").style.marginTop = "2px";
  panel.querySelector("[data-editor-estado]").style.margin = "4px 0 0";
  document.body.append(panel);


  panel.querySelector("[data-editor-cerrar]").addEventListener("click", () => {
    panel.style.display = "none";
  });

  panel.querySelectorAll("[data-editor-flecha]").forEach(boton => {
    boton.style.cssText =
      "min-height:43px;border:1px solid #c5a15b;border-radius:7px;" +
      "background:#681b32;color:white;font-size:20px";
    boton.addEventListener("click", () => ajustarElemento(panel, boton.dataset.editorFlecha));
  });

  panel.querySelector("[data-editor-json]").addEventListener("click", () => {
    const blob = new Blob(
      [JSON.stringify(cargarConfiguracion(), null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "configuracion-editor-mensajes-dedicatorias.json";
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  return panel;
}

function ajustarElemento(panel, direccion) {
  const id = panel.querySelector("[data-editor-elemento]").value;
  const accion = panel.querySelector("[data-editor-accion]").value;
  const paso = Number(panel.querySelector("[data-editor-paso]").value);
  const c = cargarConfiguracion()[id];
  const signo = accion === "disminuir" ? -1 : 1;

  if (accion === "mover") {
    if (direccion === "arriba") c.top -= paso;
    if (direccion === "abajo") c.top += paso;
    if (direccion === "izquierda") c.left -= paso;
    if (direccion === "derecha") c.left += paso;
  } else {
    const delta = paso * signo;

    if (direccion === "arriba") {
      c.top -= delta;
      c.height += delta;
    } else if (direccion === "abajo") {
      c.height += delta;
    } else if (direccion === "izquierda") {
      c.left -= delta;
      c.width += delta;
    } else if (direccion === "derecha") {
      c.width += delta;
    }
  }

  c.width = Math.max(1, c.width);
  c.height = Math.max(1, c.height);

  guardarConfiguracion();

  document.querySelectorAll(
    `[data-editor-mensajes="${id}"]`
  ).forEach(elemento => aplicarPosicion(elemento, id));

  panel.querySelector("[data-editor-estado]").textContent =
    ELEMENTOS.find(e => e[0] === id)[1] +
    ": " + c.left + ", " + c.top +
    " · " + c.width + " × " + c.height + " px";
}

export function crearEditorMensajesPagina(pagina, tipo) {
  if (!["mensaje", "dedicatoria"].includes(tipo)) return;

  const bloque = pagina.querySelector(".diario-reacciones");
  if (bloque) {
    const idsReacciones = [
      "me-encanta",
      "no-me-gusta",
      "me-emociona",
      "me-hace-reir",
      "me-calienta"
    ];

    bloque.querySelectorAll("button").forEach((boton, indice) => {
      const id = idsReacciones[indice];
      if (!id) return;

      boton.className = "diario-editor-reaccion";
      boton.style.cssText =
        "border:1px solid #c5a15b;border-radius:7px;padding:5px;" +
        "background:#fff2dc;color:#49252b;font-size:12px";
      pagina.append(boton);
      prepararElemento(boton, id);
      boton.style.setProperty("display", "inline-flex", "important");
      boton.style.setProperty("visibility", "visible", "important");
      boton.style.setProperty("opacity", "1", "important");
      boton.style.setProperty("pointer-events", "auto", "important");
    });
    bloque.style.setProperty("display", "none", "important");
  }

  pagina.querySelectorAll(".diario-pie-acciones button").forEach((boton, indice) => {
    const id = indice === 0 ? "indice" : "eliminar";
    if (indice > 1) return;
    boton.className = "diario-editor-accion";
    boton.style.cssText =
      "border:1px solid #c5a15b;border-radius:7px;" +
      "background:#681b32;color:#fff2dc;font-size:13px";
    pagina.append(boton);
    prepararElemento(boton, id);
  });

  pagina.querySelector(".diario-pie-acciones")?.remove();

  const dedicatoria = document.createElement("button");
  dedicatoria.type = "button";
  dedicatoria.textContent = "Dedicatoria";
  dedicatoria.style.cssText =
    "border:2px solid #c5a15b;border-radius:5px;" +
    "background:#681b32;color:#fff2dc;font-weight:bold";
  pagina.append(dedicatoria);
  prepararElemento(dedicatoria, "dedicatoria");
  dedicatoria.style.setProperty("display", "inline-flex", "important");
  dedicatoria.style.setProperty("visibility", "visible", "important");
  dedicatoria.style.setProperty("opacity", "1", "important");
  dedicatoria.style.setProperty("pointer-events", "auto", "important");

  if (tipo === "dedicatoria" && !pagina.querySelector(".diario-editor-abrir")) {
    const abrir = document.createElement("button");
    abrir.type = "button";
    abrir.textContent = "Editar";
    abrir.className = "diario-editor-abrir";
    abrir.style.cssText =
      "position:absolute;right:12px;top:2px;z-index:100;" +
      "padding:9px 17px;border:1px solid #d6b65f;border-radius:8px;" +
      "background:#681b32;color:#fff2dc;font-weight:bold";
    abrir.addEventListener("click", evento => {
      evento.stopPropagation();
      const panel = crearPanel();
      panel.style.display = "block";
    });
    pagina.append(abrir);
  }
}
