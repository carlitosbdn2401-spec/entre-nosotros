import { ponerTextoConIconos } from "./iconos-texto.js";
const CLAVE = "entreNosotrosTiendaPruebaV1";
const videosVales = {
  r1: "Besos.comprimido.mp4",
  r2: "Abraz.comprimido.mp4",
  r3: "Masaje.comprimido.mp4",
  r4: "Cena.comprimido.mp4",
  r5: "Peli.comprimido.mp4",
  r6: "Sorpresa romántica.comprimido.mp4",
  r7: "Golfa.comprimido.mp4",
  r8: "Exclusivo.comprimido.mp4"
};

function mostrarVideoVale(id) {
  const archivo = videosVales[id];
  if (!archivo) return;

  document.getElementById("modal-video-vale")?.remove();

  const nombrePortada = archivo.replace(/\.mp4$/i, "");
  const rutaVideo = `/assets/videos-vales/${encodeURIComponent(archivo)}`;
  const rutaPortada = `/assets/videos-vales/portadas/${encodeURIComponent(`Portada-${nombrePortada}.jpg`)}`;

  const modal = document.createElement("div");
  modal.id = "modal-video-vale";
  modal.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.94);display:flex;align-items:center;justify-content:center;padding:0;box-sizing:border-box;overflow:hidden;";

  modal.innerHTML = `
    <div style="position:absolute;inset:0;width:100vw;height:100dvh;background:#000;overflow:hidden;">
      <video playsinline webkit-playsinline preload="auto"
        style="position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;opacity:0;pointer-events:none;background:#000;">
        <source src="${rutaVideo}" type="video/mp4">
        Tu navegador no puede reproducir este vídeo.
      </video>

      <img class="portada-vale"
        src="${rutaPortada}"
        alt=""
        draggable="false"
        style="position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;z-index:5;pointer-events:none;background:#000;">

      <img class="capa-purpurina-vale"
        src="/assets/videos-vales/Pur.gif"
        alt="" draggable="false"
        style="display:none;position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;z-index:2;">

      <img class="capa-cora-vale"
        src="/assets/videos-vales/Cora-50-103.gif"
        alt="" draggable="false"
        style="display:none;position:absolute;left:51%;top:26%;transform:translate(-50%,-50%);width:50%;height:auto;max-width:80%;pointer-events:none;z-index:3;">
    </div>

    <button type="button" aria-label="Abrir el sobre o volver a la tienda"
      style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:76px;height:76px;padding:0;margin:0;border:0;border-radius:0;background:transparent;box-shadow:none;outline:none;appearance:none;-webkit-appearance:none;opacity:0;z-index:999999;cursor:pointer;-webkit-tap-highlight-color:transparent;">
    </button>
  `;

  const video = modal.querySelector("video");
  const portada = modal.querySelector(".portada-vale");
  const purpurina = modal.querySelector(".capa-purpurina-vale");
  const cora = modal.querySelector(".capa-cora-vale");
  const boton = modal.querySelector("button");

  let iniciado = false;
  let reproduccionConfirmada = false;

  function cerrarModal() {
    video.pause();
    video.removeAttribute("src");
    const source = video.querySelector("source");
    if (source) source.removeAttribute("src");
    video.load();
    modal.remove();
  }

  video.addEventListener("playing", () => {
    reproduccionConfirmada = true;
    portada.style.display = "none";
    video.style.opacity = "1";
    purpurina.style.display = "block";
  });

  video.addEventListener("timeupdate", () => {
    cora.style.display = video.currentTime >= 3 ? "block" : "none";
  });

  video.addEventListener("error", () => {
    console.error("Error al cargar o reproducir el vídeo del vale:", archivo, video.error);
  });

  boton.addEventListener("click", async () => {
    if (!iniciado) {
      iniciado = true;

      try {
        await video.play();
      } catch (error) {
        iniciado = false;
        reproduccionConfirmada = false;
        portada.style.display = "block";
        video.style.opacity = "0";
        purpurina.style.display = "none";
        cora.style.display = "none";
        console.error("No se pudo reproducir el vídeo:", error);
      }
      return;
    }

    if (!reproduccionConfirmada) return;

    cerrarModal();
  });

  document.body.appendChild(modal);
}
const recompensasIniciales = [
  {id:"r1",icono:"💋",nombre:"Vale de besos",descripcion:"Un momento lleno de besos.",precio:25,tipo:"inmediato",personalizada:false},
  {id:"r2",icono:"🤗",nombre:"Abrazo largo",descripcion:"Un abrazo sin prisas, solo para nosotros.",precio:20,tipo:"inmediato",personalizada:false},
  {id:"r3",icono:"💆",nombre:"Masaje relajante",descripcion:"Un masaje para desconectar juntos.",precio:60,tipo:"aprobacion",personalizada:false},
  {id:"r4",icono:"🍽️",nombre:"Cena especial",descripcion:"Elegimos una cena y disfrutamos juntos.",precio:120,tipo:"aprobacion",personalizada:false},
  {id:"r5",icono:"🎬",nombre:"Noche de peli",descripcion:"Peli elegida por quien canjea y tiempo juntos.",precio:45,tipo:"inmediato",personalizada:false},
  {id:"r6",icono:"🌹",nombre:"Sorpresa romántica",descripcion:"Una pequeña sorpresa preparada con cariño.",precio:90,tipo:"aprobacion",personalizada:false},
  {id:"r7",icono:"🔥",nombre:"Vale picante",descripcion:"Una experiencia acordada y deseada por ambos.",precio:100,tipo:"aprobacion",personalizada:false},
  {id:"r8",icono:"👑",nombre:"Premio exclusivo",descripcion:"Un premio especial que decidiremos juntos.",precio:180,tipo:"aprobacion",personalizada:false}
];

function cargarDatos(){
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE));
    if(datos && datos.saldos && Array.isArray(datos.recompensas) && Array.isArray(datos.canjes)) return datos;
  } catch(e) {}
  return {saldos:{yo:0,pareja:0},recompensas:recompensasIniciales,canjes:[]};
}
let datos = cargarDatos();
function guardar(){ localStorage.setItem(CLAVE,JSON.stringify(datos)); }
function persona(){ return document.getElementById("tienda-persona")?.value || "yo"; }
function escapar(s){
  return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}


function renderizar(){
  const saldo = document.getElementById("tienda-puntos");
  if(!saldo) return;
  saldo.textContent = datos.saldos[persona()] || 0;
  const catalogo = document.getElementById("tienda-catalogo");
  catalogo.innerHTML = datos.recompensas.map(r=>videosVales[r.id] ? `
    <button type="button" class="tienda-tarjeta-vale" style="width:160px;height:250px;box-sizing:border-box" data-comprar="${escapar(r.id)}" aria-label="Canjear ${escapar(r.nombre)} por ${Number(r.precio)} puntos"><img src="/assets/Vv${r.id.slice(1)}.jpg" alt="${escapar(r.nombre)}" draggable="false"></button>` : `
    <article class="tienda-producto">
      <span class="producto-icono">${escapar(r.icono || "💝")}</span>
      <h4>${escapar(r.nombre)}</h4>
      <p>${escapar(r.descripcion || "Una recompensa para nosotros.")}</p>
      <span class="tienda-etiqueta">${r.tipo==="aprobacion"?"💌 Requiere aprobación":"💗 Canje inmediato"}</span>
      <span class="producto-precio">💎 ${Number(r.precio)} puntos</span>
      <button type="button" data-comprar="${escapar(r.id)}">Canjear</button>
    </article>`).join("");
  catalogo.querySelectorAll(".producto-icono").forEach(el =>
    ponerTextoConIconos(el, el.textContent)
  );
  catalogo.querySelectorAll(".tienda-etiqueta, .producto-precio").forEach(el =>
    ponerTextoConIconos(el, el.textContent)
  );
  catalogo.querySelectorAll(".producto-precio").forEach(el => {
    el.style.setProperty("color", "#D6A46A", "important");
    el.style.setProperty("-webkit-text-fill-color", "#D6A46A", "important");
    el.querySelectorAll("*").forEach(nodo => {
      nodo.style.setProperty("color", "#D6A46A", "important");
      nodo.style.setProperty("-webkit-text-fill-color", "#D6A46A", "important");
    });
  });
  const canjes = document.getElementById("tienda-canjes");
  const mios = datos.canjes.filter(c=>c.persona===persona()).slice().reverse();
  canjes.innerHTML = mios.length ? mios.map(c=>`
    <div class="tienda-canje">
      <strong>${escapar(c.nombre)}</strong>
      <div class="tienda-estado">${c.estado==="pendiente"?"⏳ Pendiente de aprobación":c.estado==="disponible"?"💗 Disponible para utilizar":"❤️ Canje registrado"}</div>
      <small>${new Date(c.fecha).toLocaleDateString()}</small>
    </div>`).join("") : '<p class="descripcion">Todavía no tienes canjes. ¡Elige una recompensa que te haga ilusión! ❤️</p>';
  canjes.querySelectorAll(".tienda-estado, button, .descripcion").forEach(el => {
    ponerTextoConIconos(el, el.textContent);
  });

}
function aviso(msg){ window.alert(msg); }

function actualizarIconosCanjes() {
  document.querySelectorAll("#tienda-canjes .tienda-estado, #tienda-canjes button, #tienda-canjes .descripcion")
    .forEach(el => ponerTextoConIconos(el, el.textContent));
}

document.addEventListener("click",e=>{
  const comprar = e.target.closest("[data-comprar]");
  if(comprar){
    const r = datos.recompensas.find(x=>x.id===comprar.dataset.comprar);
    if(!r) return;
    const p = persona();
    if((datos.saldos[p]||0) < Number(r.precio)){
      aviso("Todavía no tienes suficientes puntos. En esta versión puedes añadir puntos de prueba.");
      return;
    }
    if(!confirm(`¿Canjear «${r.nombre}» por ${r.precio} puntos?`)) return;
    datos.saldos[p] -= Number(r.precio);
    datos.canjes.push({
      id:"c"+Date.now(),persona:p,nombre:r.nombre,recompensaId:r.id,precio:Number(r.precio),
      estado:r.tipo==="aprobacion"?"pendiente":"disponible",
      fecha:new Date().toISOString()
    });
    guardar();renderizar();
    if (videosVales[r.id]) {
      mostrarVideoVale(r.id);
    }
  }
});
document.getElementById("tienda-persona")?.addEventListener("change",renderizar);
document.getElementById("tienda-añadir-puntos")?.addEventListener("click",()=>{
  const p=persona();
  datos.saldos[p]=(datos.saldos[p]||0)+50;
  guardar();renderizar();
});
document.getElementById("tienda-crear-recompensa")?.addEventListener("click",()=>{
  const nombre=document.getElementById("tienda-nombre-nuevo").value.trim();
  const descripcion=document.getElementById("tienda-descripcion-nueva").value.trim();
  const precio=Number(document.getElementById("tienda-precio-nuevo").value);
  const tipo=document.getElementById("tienda-tipo-nuevo").value;
  if(!nombre){aviso("Escribe un nombre para la recompensa.");return;}
  if(!Number.isInteger(precio)||precio<1||precio>100000){aviso("El precio debe ser un número entero entre 1 y 100000.");return;}
  datos.recompensas.push({
    id:"custom"+Date.now(),icono:"💝",nombre,descripcion,precio,tipo,personalizada:true
  });
  guardar();
  document.getElementById("tienda-nombre-nuevo").value="";
  document.getElementById("tienda-descripcion-nueva").value="";
  document.getElementById("tienda-precio-nuevo").value="30";
  renderizar();
  aviso("Recompensa añadida a la tienda de este dispositivo.");
});
document.addEventListener("vista-cambiada",e=>{
  if(e.detail?.nombre==="tienda") renderizar();
});
guardar();
renderizar();

// Selector personalizado para el tipo de canje de la tienda.
(function inicializarSelectorPersonalizadoTienda() {
  const select = document.getElementById("tienda-tipo-nuevo");
  if (!select || select.dataset.personalizado === "si") return;

  const opciones = Array.from(select.options).map(o => ({
    value: o.value,
    texto: o.textContent.trim()
  }));

  if (opciones.length !== 2) {
    console.error("El selector de canje no contiene las dos opciones esperadas.");
    return;
  }

  const altura = Math.max(44, Math.round(select.getBoundingClientRect().height) || 44);

  const estilo = document.createElement("style");
  estilo.id = "estilos-selector-personalizado-tienda";
  estilo.textContent = `
    #pantalla-tienda .selector-personalizado-tienda {
      position:relative;
      display:block;
      width:100%;
      box-sizing:border-box;
      margin:0 0 8px;
      z-index:20;
    }
    #pantalla-tienda .selector-personalizado-tienda .selector-activador {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      width:100%;
      min-height:${altura}px;
      box-sizing:border-box;
      padding:8px 12px;
      margin:0;
      border:1.5px solid #D4AF37;
      border-radius:16px;
      background-image:url("/assets/nuestra-historia/Fondo.webp");
      background-size:cover;
      background-position:center;
      color:#D6A46A!important;
      -webkit-text-fill-color:#D6A46A!important;
      font-family:'Great Vibes',cursive!important;
      font-size:20px!important;
      font-weight:400;
      line-height:1.3;
      text-align:left;
      box-shadow:inset 0 2px 2px rgba(255,239,207,.28),0 4px 0 #8b6938;
      cursor:pointer;
      -webkit-tap-highlight-color:transparent;
    }
    #pantalla-tienda .selector-personalizado-tienda .selector-flecha {
      flex:none;
      font-family:Arial,sans-serif;
      font-size:15px;
      color:#D6A46A;
    }
    #pantalla-tienda .selector-personalizado-tienda .selector-opciones {
      display:none;
      position:absolute;
      top:calc(100% + 5px);
      left:0;
      width:100%;
      box-sizing:border-box;
      padding:5px;
      border:1.5px solid #D4AF37;
      border-radius:14px;
      background:#20131b url("/assets/nuestra-historia/Fondo.webp") center/cover;
      box-shadow:0 5px 16px rgba(0,0,0,.65);
      z-index:9999;
    }
    #pantalla-tienda .selector-personalizado-tienda.abierto .selector-opciones {
      display:block;
    }
    #pantalla-tienda .selector-personalizado-tienda .selector-opcion {
      display:block;
      width:100%;
      box-sizing:border-box;
      padding:9px 10px;
      margin:2px 0;
      border:0;
      border-radius:9px;
      background:rgba(32,19,27,.88);
      color:#D6A46A!important;
      -webkit-text-fill-color:#D6A46A!important;
      font-family:'Great Vibes',cursive!important;
      font-size:20px!important;
      font-weight:400;
      line-height:1.35;
      text-align:left;
      white-space:normal;
      box-shadow:none;
      cursor:pointer;
    }
    #pantalla-tienda .selector-personalizado-tienda .selector-opcion:active {
      background:rgba(104,27,50,.9);
    }
  `;
  document.head.appendChild(estilo);

  const contenedor = document.createElement("div");
  contenedor.className = "selector-personalizado-tienda";
  contenedor.id = "selector-personalizado-tienda";

  const activador = document.createElement("button");
  activador.type = "button";
  activador.className = "selector-activador";
  activador.setAttribute("aria-haspopup", "listbox");
  activador.setAttribute("aria-expanded", "false");

  const texto = document.createElement("span");
  texto.className = "selector-texto";

  const flecha = document.createElement("span");
  flecha.className = "selector-flecha";
  flecha.textContent = "▾";
  activador.append(texto, flecha);

  const lista = document.createElement("div");
  lista.className = "selector-opciones";
  lista.setAttribute("role", "listbox");

  function actualizarTexto() {
    const actual = opciones.find(o => o.value === select.value);
    texto.textContent = actual ? actual.texto : opciones[0].texto;
  }

  function cerrar() {
    contenedor.classList.remove("abierto");
    activador.setAttribute("aria-expanded", "false");
  }

  opciones.forEach(opcion => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "selector-opcion";
    boton.textContent = opcion.texto;
    boton.setAttribute("role", "option");

    boton.addEventListener("click", () => {
      select.value = opcion.value;
      actualizarTexto();
      select.dispatchEvent(new Event("change", { bubbles: true }));
      cerrar();
    });

    lista.appendChild(boton);
  });

  activador.addEventListener("click", () => {
    const abierto = contenedor.classList.toggle("abierto");
    activador.setAttribute("aria-expanded", String(abierto));
  });

  document.addEventListener("click", evento => {
    if (!contenedor.contains(evento.target)) cerrar();
  });

  document.addEventListener("keydown", evento => {
    if (evento.key === "Escape") cerrar();
  });

  select.insertAdjacentElement("afterend", contenedor);
  contenedor.append(activador, lista);

  select.style.position = "absolute";
  select.style.width = "1px";
  select.style.height = "1px";
  select.style.opacity = "0";
  select.style.pointerEvents = "none";
  select.style.margin = "0";
  select.style.padding = "0";
  select.style.border = "0";
  select.setAttribute("aria-hidden", "true");
  select.dataset.personalizado = "si";

  select.addEventListener("change", actualizarTexto);
  actualizarTexto();
})();
