import { mostrarAnimacionCanje } from "./tienda-animaciones.js";
import { ponerTextoConIconos } from "./iconos-texto.js";
const CLAVE = "entreNosotrosTiendaPruebaV1";
const videosVales = {
  r1: "Besos.mp4",
  r2: "Abrazo.mp4",
  r3: "Masaje.mp4",
  r4: "Cena.mp4",
  r5: "Peli.mp4",
  r6: "Sorpresa romántica.mp4",
  r7: "Golfa.mp4",
  r8: "Exclusivo.mp4"
};

function mostrarVideoVale(id) {
  const archivo = videosVales[id];
  if (!archivo) return;

  document.getElementById("modal-video-vale")?.remove();

  const modal = document.createElement("div");
  modal.id = "modal-video-vale";
  modal.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.94);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;";

  modal.innerHTML = `
    <div style="position:relative;display:inline-block;max-width:100%;max-height:88dvh;">
      <video playsinline preload="auto"
        style="display:block;max-width:100%;max-height:88dvh;width:auto;height:auto;object-fit:contain;">
        <source src="/assets/videos-vales/${encodeURIComponent(archivo)}" type="video/mp4">
        Tu navegador no puede reproducir este vídeo.
      </video>
      <img class="capa-purpurina-vale"
        src="/assets/videos-vales/Pur.gif"
        alt="" draggable="false"
        style="display:none;position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;">
      <img class="capa-cora-vale"
        src="/assets/videos-vales/Cora-50-103.gif"
        alt="" draggable="false"
        style="display:none;position:absolute;left:52%;top:26%;transform:translate(-50%,-50%);width:35%;height:auto;max-width:70%;pointer-events:none;">
    </div>
    <button type="button" aria-label="Reproducir o volver a la tienda"
      style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:76px;height:76px;padding:0;margin:0;border:0;border-radius:0;background:none;box-shadow:none;outline:none;appearance:none;-webkit-appearance:none;opacity:0;z-index:2;cursor:pointer;-webkit-tap-highlight-color:transparent;">
    </button>
  `;

  const video = modal.querySelector("video");
  const purpurina = modal.querySelector(".capa-purpurina-vale");
  const cora = modal.querySelector(".capa-cora-vale");
  const boton = modal.querySelector("button");
  let iniciado = false;

  video.addEventListener("timeupdate", () => {
    cora.style.display = video.currentTime >= 3 ? "block" : "none";
  });

  boton.addEventListener("click", async () => {
    if (!iniciado) {
      iniciado = true;
      purpurina.style.display = "block";

      try {
        await video.play();
      } catch (error) {
        iniciado = false;
        purpurina.style.display = "none";
        cora.style.display = "none";
        console.error("No se pudo reproducir el vídeo:", error);
      }
      return;
    }

    video.pause();
    video.removeAttribute("src");
    video.load();
    modal.remove();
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
    } else {
      mostrarAnimacionCanje(r, r.tipo==="aprobacion"?"pendiente":"disponible");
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
