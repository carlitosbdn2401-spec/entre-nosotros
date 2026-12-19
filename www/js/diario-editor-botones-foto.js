const W = 848;
const H = 1264;

export function iniciarEditorBotonesFotografia(pagina, contenedor) {
  iniciarEditorBotones(pagina, contenedor, "foto");
}

export function iniciarEditorBotonesRecuerdos(pagina, contenedor) {
  iniciarEditorBotones(pagina, contenedor, "recuerdo");
}

export function iniciarEditorBotonesMensajes(pagina, contenedor) {
  iniciarEditorBotones(pagina, contenedor, "mensaje");
}

export function iniciarEditorBotonesDedicatorias(pagina, contenedor) {
  iniciarEditorBotones(pagina, contenedor, "dedicatoria");
}

function iniciarEditorBotones(pagina, contenedor, plantilla) {
  if (!pagina || !contenedor) return;

  const posiciones = (plantilla === "mensaje" || plantilla === "dedicatoria")
    ? {
        escribir: { x: 60, y: 400, ancho: 210, alto: 100 },
        indice: { x: 60, y: 550, ancho: 210, alto: 100 }
      }
    : {
        anadir: { x: 60, y: 250, ancho: 210, alto: 100 },
        escribir: { x: 60, y: 400, ancho: 210, alto: 100 },
        indice: { x: 60, y: 550, ancho: 210, alto: 100 }
      };

  const nombres = (plantilla === "mensaje" || plantilla === "dedicatoria")
    ? { escribir: "Escribir", indice: "Índice" }
    : { anadir: "Añadir", escribir: "Escribir", indice: "Índice" };
  const botones = {};
  let activo = Object.keys(nombres)[0];

  for (const id of Object.keys(nombres)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "diario-foto-boton-colocable";
    b.textContent = nombres[id];
    b.addEventListener("click", () => seleccionar(id));
    pagina.appendChild(b);
    botones[id] = b;
  }

  const panel = document.createElement("section");
  panel.className = "diario-editor-botones-foto";
  panel.innerHTML = `
    <div class="deb-fila">
      <label>Botón<select class="deb-boton">
        <option value="anadir">Añadir</option>
        <option value="escribir">Escribir</option>
        <option value="indice">Índice</option>
      </select></label>
      <label>Operación<select class="deb-operacion">
        <option value="aumentar">Aumentar</option>
        <option value="disminuir">Disminuir</option>
        <option value="mover">Mover</option>
      </select></label>
      <label>Paso<select class="deb-paso">
        <option value="1">1 píxel</option>
        <option value="3">3 píxeles</option>
        <option value="5">5 píxeles</option>
      </select></label>
    </div>
    <div class="deb-flechas">
      <span></span><button type="button" data-dir="arriba">↑</button><span></span>
      <button type="button" data-dir="izquierda">←</button>
      <button type="button" data-dir="abajo">↓</button>
      <button type="button" data-dir="derecha">→</button>
    </div>
    <button type="button" class="deb-guardar">Guardar configuración</button>`;

  contenedor.appendChild(panel);

  const selector = panel.querySelector(".deb-boton");
  selector.replaceChildren(...Object.entries(nombres).map(([id, nombre]) => {
    const opcion = document.createElement("option");
    opcion.value = id;
    opcion.textContent = nombre;
    return opcion;
  }));
  const operacion = panel.querySelector(".deb-operacion");
  const paso = panel.querySelector(".deb-paso");

  function limitar(p) {
    p.ancho = Math.max(12, Math.min(W, p.ancho));
    p.alto = Math.max(12, Math.min(H, p.alto));
    p.x = Math.max(0, Math.min(W - p.ancho, p.x));
    p.y = Math.max(0, Math.min(H - p.alto, p.y));
  }

  function representar() {
    for (const id of Object.keys(botones)) {
      const p = posiciones[id];
      limitar(p);
      const b = botones[id];
      b.style.left = p.x / W * 100 + "%";
      b.style.top = p.y / H * 100 + "%";
      b.style.width = p.ancho / W * 100 + "%";
      b.style.height = p.alto / H * 100 + "%";
      b.classList.toggle("seleccionado", id === activo);
    }
  }

  function seleccionar(id) {
    activo = id;
    selector.value = id;
    representar();
  }

  selector.addEventListener("change", () => seleccionar(selector.value));

  panel.querySelectorAll("[data-dir]").forEach(b => {
    b.addEventListener("click", () => {
      const p = posiciones[activo];
      const d = b.dataset.dir;
      const n = Number(paso.value);
      const s = operacion.value === "disminuir" ? -1 : 1;

      if (operacion.value === "mover") {
        if (d === "arriba") p.y -= n;
        if (d === "abajo") p.y += n;
        if (d === "izquierda") p.x -= n;
        if (d === "derecha") p.x += n;
      } else {
        if (d === "arriba") { p.y -= n * s; p.alto += n * s; }
        if (d === "abajo") p.alto += n * s;
        if (d === "izquierda") { p.x -= n * s; p.ancho += n * s; }
        if (d === "derecha") p.ancho += n * s;
      }
      limitar(p);
      representar();
    });
  });

  panel.querySelector(".deb-guardar").addEventListener("click", () => {
    const datos = {
      version: 1,
      plantilla,
      lienzo: { ancho: W, alto: H },
      botones: Object.fromEntries(
        Object.entries(posiciones).map(([id, posicion]) => [id, { ...posicion }])
      )
    };
    const url = URL.createObjectURL(new Blob(
      [JSON.stringify(datos, null, 2)],
      { type: "application/json" }
    ));
    const a = document.createElement("a");
    a.href = url;
    a.download = plantilla === "foto"
      ? "diario-fotografias-botones.json"
      : plantilla === "recuerdo"
        ? "diario-recuerdos-botones.json"
        : plantilla === "dedicatoria"
        ? "diario-dedicatorias-botones.json"
        : "diario-mensajes-botones.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  representar();
}
