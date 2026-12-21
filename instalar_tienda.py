from pathlib import Path
from datetime import datetime
import sys

html_path = Path("www/index.html")
js_path = Path("www/js/tienda.js")

if not html_path.exists():
    print("ERROR: No encuentro www/index.html")
    sys.exit(1)

html = html_path.read_text(encoding="utf-8")

if 'id="pantalla-tienda"' in html or js_path.exists():
    print("AVISO: Ya existe una tienda o tienda.js. No he modificado nada para evitar duplicados.")
    sys.exit(0)

checks = [
    '<div class="rejilla-accesos">',
    '<section class="sobre" data-vista="ruleta"',
    "const validas = ['inicio','mensajes','retos','diario','nosotros','ruleta'];",
    '<nav id="navegacion-inferior"',
    '</style>'
]
for marker in checks:
    if marker not in html:
        print("ERROR: No encuentro el marcador necesario:", marker)
        print("No se han realizado cambios.")
        sys.exit(1)

backup = html_path.with_name(
    "index.html.antes_tienda_" + datetime.now().strftime("%Y%m%d_%H%M%S")
)
backup.write_text(html, encoding="utf-8")

# Tarjeta de acceso desde Inicio.
card = '''
        <button type="button" class="tarjeta-acceso" data-vista-menu="tienda">
          <span class="icono-acceso">🛍️</span>
          <span class="nombre-acceso">Nuestra tienda</span>
          <span class="detalle-acceso">Premios y pequeños caprichos ❤️</span>
        </button>
'''
html = html.replace(
    '<div class="rejilla-accesos">',
    '<div class="rejilla-accesos">' + card,
    1
)

# Pantalla de la tienda.
section = '''
    <section class="sobre" data-vista="tienda" id="pantalla-tienda" style="display:none">
      <div class="tienda-cabecera">
        <div class="tienda-sello">DETALLES SOLO NUESTROS</div>
        <h2>🛍️ Nuestra tienda</h2>
        <p>Pequeñas recompensas para seguir creando recuerdos juntos.</p>
      </div>

      <div class="tienda-aviso">
        <strong>💎 Nuestros puntos</strong>
        <p>Cada persona tiene su propio saldo y elige cómo gastarlo.</p>
      </div>

      <label for="tienda-persona">¿Quién va a comprar?</label>
      <select id="tienda-persona">
        <option value="yo">Yo</option>
        <option value="pareja">Mi pareja</option>
      </select>

      <div class="tienda-saldo">
        <span>Tu saldo disponible</span>
        <strong><span id="tienda-puntos">0</span> 💎</strong>
      </div>

      <div class="tienda-prueba">
        <p>Modo de prueba: añade puntos ficticios para probar las compras.</p>
        <button type="button" class="secundario" id="tienda-añadir-puntos">＋ Añadir 50 puntos de prueba</button>
      </div>

      <h3 class="tienda-subtitulo">💝 Recompensas para elegir</h3>
      <div id="tienda-catalogo" class="tienda-catalogo"></div>

      <h3 class="tienda-subtitulo">✨ Crear una recompensa</h3>
      <div class="tienda-formulario">
        <label for="tienda-nombre-nuevo">Nombre de la recompensa</label>
        <input id="tienda-nombre-nuevo" maxlength="60" placeholder="Ej.: Un masaje de 15 minutos">

        <label for="tienda-descripcion-nueva">Descripción</label>
        <textarea id="tienda-descripcion-nueva" maxlength="240" placeholder="¿Qué incluye esta recompensa?"></textarea>

        <label for="tienda-precio-nuevo">Precio en puntos</label>
        <input id="tienda-precio-nuevo" type="number" min="1" max="100000" value="30">

        <label for="tienda-tipo-nuevo">¿Cómo se canjea?</label>
        <select id="tienda-tipo-nuevo">
          <option value="inmediato">Disponible al comprar</option>
          <option value="aprobacion">Necesita aprobación de mi pareja</option>
        </select>

        <button type="button" id="tienda-crear-recompensa">＋ Añadir a nuestra tienda</button>
      </div>

      <h3 class="tienda-subtitulo">💌 Mis canjes</h3>
      <div id="tienda-canjes" class="tienda-canjes"></div>

      <div class="tienda-nota">
        🔒 <strong>Versión de prueba:</strong> los puntos y las compras se guardan en este dispositivo.
        Todavía no se comparten con el otro móvil. Los puntos de prueba no son puntos reales.
      </div>
    </section>

'''
ruleta_marker = '<section class="sobre" data-vista="ruleta"'
html = html.replace(ruleta_marker, section + '    ' + ruleta_marker, 1)

# Botón en el menú inferior.
nav_marker = '<button type="button" data-vista-menu="ruleta"'
nav_button = '''<button type="button" data-vista-menu="tienda" aria-label="Nuestra tienda">
  <span class="nav-icono">🛍️</span>Tienda
</button>
    '''
html = html.replace(nav_marker, nav_button + nav_marker, 1)

# Habilitar la nueva pantalla en el sistema de navegación.
html = html.replace(
    "const validas = ['inicio','mensajes','retos','diario','nosotros','ruleta'];",
    "const validas = ['inicio','mensajes','retos','diario','nosotros','ruleta','tienda'];",
    1
)

# Estilos de la tienda.
css = '''
/* Nuestra tienda romántica */
.tienda-cabecera{text-align:center;margin:12px 0 22px}
.tienda-cabecera h2{font-size:27px;margin:10px 0;color:#f7d5df}
.tienda-cabecera p,.tienda-aviso p{color:#d9c0ca;line-height:1.5}
.tienda-sello{font-size:10px;letter-spacing:3px;color:#e6b4c5}
.tienda-aviso,.tienda-saldo,.tienda-prueba,.tienda-nota{background:linear-gradient(135deg,#321722,#21121b);border:1px solid #6c354b;border-radius:16px;padding:15px;margin:12px 0}
.tienda-saldo{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tienda-saldo strong{font-size:23px;color:#ffd1df}
.tienda-subtitulo{margin:24px 0 12px;color:#f4cbd8}
.tienda-catalogo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
.tienda-producto{background:#24141d;border:1px solid #613349;border-radius:15px;padding:13px;display:flex;flex-direction:column;gap:8px;min-width:0}
.tienda-producto .producto-icono{font-size:29px}
.tienda-producto h4{margin:0;color:#ffe3eb;font-size:15px}
.tienda-producto p{font-size:12px;line-height:1.45;color:#d9c4cc;margin:0;overflow-wrap:anywhere}
.tienda-producto .producto-precio{font-weight:bold;color:#f5c6d6;margin-top:auto}
.tienda-producto button{font-size:12px;padding:10px 5px;margin-top:4px}
.tienda-etiqueta{font-size:10px;color:#e7a9bf}
.tienda-formulario{background:#20131b;border:1px solid #543044;border-radius:16px;padding:15px}
.tienda-formulario label{display:block;margin:12px 0 6px;color:#e6c8d2;font-size:13px}
.tienda-formulario input,.tienda-formulario textarea,.tienda-formulario select,#tienda-persona{width:100%;box-sizing:border-box;margin-bottom:8px}
.tienda-canjes{display:grid;gap:10px}
.tienda-canje{padding:13px;border:1px solid #634052;border-radius:13px;background:#261720}
.tienda-canje strong{color:#f4c5d5}
.tienda-estado{font-size:12px;color:#e4b8c8}
.tienda-nota{font-size:12px;line-height:1.6;color:#d8c2cb}
#navegacion-inferior{grid-template-columns:repeat(7,minmax(0,1fr))}
#navegacion-inferior button{min-width:0;padding-left:1px;padding-right:1px}
@media(max-width:380px){.tienda-catalogo{grid-template-columns:1fr}#navegacion-inferior button{font-size:8px}}
'''
html = html.replace('</style>', css + '\n</style>', 1)

# Cargar la lógica de la tienda.
script_marker = '</body>'
if script_marker not in html:
    print("ERROR: No encuentro </body>. La copia está guardada en:", backup)
    sys.exit(1)
html = html.replace(script_marker, '  <script type="module" src="/js/tienda.js"></script>\n' + script_marker, 1)

js = r'''const CLAVE = "entreNosotrosTiendaPruebaV1";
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
  catalogo.innerHTML = datos.recompensas.map(r=>`
    <article class="tienda-producto">
      <span class="producto-icono">${r.icono || "💝"}</span>
      <h4>${escapar(r.nombre)}</h4>
      <p>${escapar(r.descripcion || "Una recompensa para nosotros.")}</p>
      <span class="tienda-etiqueta">${r.tipo==="aprobacion"?"💌 Requiere aprobación":"💗 Canje inmediato"}</span>
      <span class="producto-precio">💎 ${Number(r.precio)} puntos</span>
      <button type="button" data-comprar="${escapar(r.id)}">Canjear</button>
    </article>`).join("");
  const canjes = document.getElementById("tienda-canjes");
  const mios = datos.canjes.filter(c=>c.persona===persona()).slice().reverse();
  canjes.innerHTML = mios.length ? mios.map(c=>`
    <div class="tienda-canje">
      <strong>${escapar(c.nombre)}</strong>
      <div class="tienda-estado">${c.estado==="pendiente"?"⏳ Pendiente de aprobación":c.estado==="disponible"?"💗 Disponible para utilizar":"❤️ Canje registrado"}</div>
      <small>${new Date(c.fecha).toLocaleDateString()}</small>
    </div>`).join("") : '<p class="descripcion">Todavía no tienes canjes. ¡Elige una recompensa que te haga ilusión! ❤️</p>';
}
function aviso(msg){ window.alert(msg); }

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
      id:"c"+Date.now(),persona:p,nombre:r.nombre,precio:Number(r.precio),
      estado:r.tipo==="aprobacion"?"pendiente":"disponible",
      fecha:new Date().toISOString()
    });
    guardar();renderizar();
    aviso(r.tipo==="aprobacion"?"Canje registrado como pendiente de aprobación. En esta versión de prueba, la otra persona todavía no recibe una solicitud.":"¡Recompensa canjeada! Ya aparece como disponible en tus canjes.");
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
'''
js_path.parent.mkdir(parents=True, exist_ok=True)
js_path.write_text(js, encoding="utf-8")
html_path.write_text(html, encoding="utf-8")

print("OK: Tienda añadida.")
print("Copia de seguridad:", backup)
print("Archivo creado:", js_path)
print("La tienda incluye catálogo, saldo individual de prueba, recompensas personalizadas y canjes.")
print("Pendiente: sincronización y aprobación real mediante Firebase.")
