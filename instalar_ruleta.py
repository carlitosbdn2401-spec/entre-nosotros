from pathlib import Path
import re
import shutil
from datetime import datetime
import sys

html_path = Path("www/index.html")
js_path = Path("www/js/ruleta.js")

if not html_path.exists():
    sys.exit("ERROR: No encuentro www/index.html.")

html = html_path.read_text(encoding="utf-8")

if 'id="pantalla-ruleta"' in html or js_path.exists():
    sys.exit("AVISO: Ya existe parte de la ruleta. No modifico nada para evitar duplicados.")

nav_start = html.find('<nav id="navegacion-inferior"')
nav_end = html.find("</nav>", nav_start) if nav_start >= 0 else -1
body_end = html.lower().rfind("</body>")

if nav_start < 0 or nav_end < 0 or body_end < 0:
    sys.exit("ERROR: No encuentro la estructura de navegación o BODY.")

if "const validas = ['inicio','mensajes','retos','diario','nosotros'];" not in html:
    sys.exit("ERROR: La navegación no coincide con la esperada.")

grid_match = re.search(r'<div\b[^>]*class=["\'][^"\']*\brejilla-accesos\b[^"\']*["\'][^>]*>', html)
if not grid_match:
    sys.exit("ERROR: No encuentro la cuadrícula de accesos.")

# Localizar el cierre de la cuadrícula teniendo en cuenta los DIV anidados.
depth = 1
grid_close = None
for m in re.finditer(r'<div\b[^>]*>|</div\s*>', html[grid_match.end():], re.I):
    if m.group().lower().startswith("</div"):
        depth -= 1
        if depth == 0:
            grid_close = grid_match.end() + m.start()
            break
    else:
        depth += 1

section_match = re.search(r'<section\b[^>]*data-vista=["\']nosotros["\']', html)
if grid_close is None or not section_match:
    sys.exit("ERROR: No he podido localizar los puntos de inserción.")

backup = html_path.with_name("index.html.antes_ruleta_" + datetime.now().strftime("%Y%m%d_%H%M%S"))
shutil.copy2(html_path, backup)

tarjeta = '''
<button class="tarjeta-acceso" type="button" onclick="mostrarVista('ruleta')">
  <span class="icono-acceso">🎰</span>
  <span class="nombre-acceso">Ruleta del amor</span>
  <span class="detalle-acceso">Un giro especial para nosotros ❤️</span>
</button>
'''
html = html[:grid_close] + tarjeta + html[grid_close:]

pantalla = '''
<section class="sobre" data-vista="ruleta" id="pantalla-ruleta" style="display:none">
  <div class="ruleta-cabecera">
    <div class="ruleta-sello">PARA NOSOTROS DOS</div>
    <h2>🎰 La ruleta del amor</h2>
    <p>Un giro, una sorpresa y un recuerdo más juntos.</p>
  </div>
  <div class="ruleta-aviso">
    <span>♡</span><div><strong>Nuestro momento especial</strong>
    <p>La suerte decidirá qué categoría de premio te espera.</p></div>
  </div>
  <div class="ruleta-contenedor">
    <div class="ruleta-flecha">▼</div>
    <div class="ruleta-disco" id="ruleta-disco" aria-label="Ruleta de premios">
      <div class="ruleta-centro"><span>♥</span><small>GIRA</small></div>
    </div>
  </div>
  <div class="ruleta-leyenda">
    <div><i>🪙</i><span>Puntos extra</span><b>30%</b></div>
    <div><i>💋</i><span>Vales románticos</span><b>25%</b></div>
    <div><i>🍽️</i><span>Cenas y experiencias</span><b>20%</b></div>
    <div><i>🔥</i><span>Premios picantes normales</span><b>19%</b></div>
    <div class="ruleta-secreto"><i>🖤❔</i><span>Premio secreto</span><b>1%</b></div>
    <div><i>👑</i><span>Premios exclusivos legendarios</span><b>5%</b></div>
  </div>
  <button type="button" id="boton-girar-ruleta" class="ruleta-boton">✨ Girar mi ruleta</button>
  <p id="ruleta-estado" class="ruleta-estado" aria-live="polite">Giro de prueba disponible en este dispositivo.</p>
  <div id="ruleta-resultado" class="ruleta-resultado" hidden aria-live="polite">
    <div id="ruleta-resultado-icono" class="ruleta-resultado-icono">❤️</div>
    <div class="ruleta-resultadotitulo" id="ruleta-resultado-titulo">Tu premio</div>
    <p id="ruleta-resultado-texto"></p>
    <div id="ruleta-secreto-revelado" hidden class="ruleta-revelacion">
      <div class="ruleta-corazon-misterio">🖤</div>
      <h3>Nuestro secreto ❤️‍🔥</h3>
      <p>La experiencia concreta deberá respetar las preferencias aprobadas por ambos.</p>
    </div>
  </div>
  <div class="ruleta-nota"><span>🔒</span><p><strong>Versión de prueba:</strong> el resultado se guarda solo en este dispositivo. Aún falta sincronizarlo y proteger el límite mensual con Firebase.</p></div>
</section>
'''
html = html[:section_match.start()] + pantalla + "\n" + html[section_match.start():]

# Insertar el botón antes del cierre del menú.
nav_end = html.find("</nav>", html.find('<nav id="navegacion-inferior"'))
html = html[:nav_end] + '''
<button type="button" data-vista-menu="ruleta" aria-label="Ruleta del amor">
  <span class="nav-icono">🎰</span>Ruleta
</button>
''' + html[nav_end:]

html = html.replace(
    "const validas = ['inicio','mensajes','retos','diario','nosotros'];",
    "const validas = ['inicio','mensajes','retos','diario','nosotros','ruleta'];",
    1
)

css = '''
/* Ruleta del amor */
#navegacion-inferior{grid-template-columns:repeat(6,minmax(0,1fr))}
.ruleta-cabecera{text-align:center;padding:24px 18px 12px}
.ruleta-sello{font-size:10px;letter-spacing:3px;color:var(--oro)}
.ruleta-cabecera h2{font-size:25px;margin:12px 0;color:#ffe1e8}
.ruleta-cabecera p,.ruleta-aviso p{color:var(--suave);line-height:1.5}
.ruleta-aviso{display:flex;gap:12px;align-items:center;padding:15px;margin:12px 0 22px;border:1px solid rgba(216,183,121,.3);border-radius:16px;background:linear-gradient(135deg,#2b1722,#160d12)}
.ruleta-aviso>span{font-size:28px;color:#e88ca5}
.ruleta-aviso strong{color:var(--oro)}
.ruleta-aviso p{margin:5px 0 0;font-size:13px}
.ruleta-contenedor{width:min(82vw,310px);aspect-ratio:1;margin:12px auto 24px;position:relative}
.ruleta-flecha{position:absolute;z-index:3;top:-8px;left:50%;transform:translateX(-50%);color:#ffe2a0;font-size:30px;text-shadow:0 2px 8px #000}
.ruleta-disco{width:100%;height:100%;box-sizing:border-box;border-radius:50%;position:relative;border:5px solid #d8b779;box-shadow:0 0 0 5px #351522,0 0 28px rgba(197,44,75,.35);background:conic-gradient(#6b1934 0deg 108deg,#291522 108deg 198deg,#78304b 198deg 270deg,#321321 270deg 338.4deg,#130b10 338.4deg 342deg,#49301d 342deg 360deg);transition:transform 5s cubic-bezier(.12,.72,.08,1);overflow:hidden}
.ruleta-disco:before{content:"🪙";position:absolute;top:16%;left:42%;font-size:25px}
.ruleta-disco:after{content:"💋";position:absolute;top:43%;right:12%;font-size:23px}
.ruleta-centro{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:76px;height:76px;border-radius:50%;background:radial-gradient(circle,#4c1b30,#160b12);border:3px solid #d8b779;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 14px #160b12}
.ruleta-centro span{font-size:29px;color:#ffd6e1;line-height:1}
.ruleta-centro small{font-size:9px;letter-spacing:2px;color:var(--oro);margin-top:4px}
.ruleta-leyenda{display:grid;gap:8px;margin:20px 0}
.ruleta-leyenda>div{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:9px;padding:11px 12px;border-radius:12px;border:1px solid rgba(216,183,121,.18);background:#1b1017;font-size:13px}
.ruleta-leyenda i{font-style:normal;font-size:18px}
.ruleta-leyenda b{color:var(--oro);font-size:12px}
.ruleta-secreto{border-color:#7c344c!important;background:linear-gradient(90deg,#1b1017,#30101e)!important}
.ruleta-secreto span{color:#ffc0d1}
.ruleta-boton{width:100%;padding:16px;border:1px solid #e5c98f;border-radius:15px;background:linear-gradient(110deg,#76213d,#bd3c62);color:white;font-size:16px;font-weight:bold;box-shadow:0 6px 20px rgba(0,0,0,.25)}
.ruleta-boton:disabled{opacity:.55}
.ruleta-estado{text-align:center;color:var(--suave);font-size:12px;line-height:1.5}
.ruleta-resultado{margin-top:20px;padding:22px 18px;text-align:center;border:1px solid rgba(216,183,121,.5);border-radius:20px;background:radial-gradient(circle at top,#482033,#1b1017 70%);animation:ruletaEntrada .7s ease both}
.ruleta-resultado-icono{font-size:38px}
.ruleta-resultadotitulo{font-size:22px;font-weight:bold;color:var(--oro);margin:9px 0}
.ruleta-resultado p{color:#f2dfe5;line-height:1.6}
.ruleta-revelacion{margin-top:15px;padding:18px;border-radius:15px;background:linear-gradient(145deg,#260d19,#10090d);border:1px solid #8b3655}
.ruleta-revelacion h3{color:#ff9ab7}
.ruleta-corazon-misterio{font-size:52px;animation:ruletaLatido 1.2s infinite}
.ruleta-nota{display:flex;gap:10px;margin:24px 0 12px;padding:12px;border-radius:12px;background:#160d12;color:var(--suave);font-size:11px;line-height:1.5}
.ruleta-nota p{margin:0}
.ruleta-nota strong{color:var(--oro)}
@keyframes ruletaEntrada{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes ruletaLatido{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
'''
html = html.replace("</style>", css + "\n</style>", 1)
body_end = html.lower().rfind("</body>")
html = html[:body_end] + '  <script type="module" src="/js/ruleta.js"></script>\n' + html[body_end:]

js = r'''const boton = document.getElementById("boton-girar-ruleta");
const disco = document.getElementById("ruleta-disco");
const estado = document.getElementById("ruleta-estado");
const resultado = document.getElementById("ruleta-resultado");
const resultadoIcono = document.getElementById("ruleta-resultado-icono");
const resultadoTitulo = document.getElementById("ruleta-resultado-titulo");
const resultadoTexto = document.getElementById("ruleta-resultado-texto");
const secreto = document.getElementById("ruleta-secreto-revelado");

const premios = [
  {nombre:"Puntos extra",icono:"🪙",peso:30,texto:"¡Has conseguido la categoría de puntos extra! La cantidad se configurará al conectar los premios."},
  {nombre:"Vale romántico",icono:"💋",peso:25,texto:"¡Un vale romántico os espera! Los vales se definirán en la tienda de la pareja."},
  {nombre:"Cena o experiencia",icono:"🍽️",peso:20,texto:"¡Ha salido una cena o experiencia para compartir juntos!"},
  {nombre:"Premio picante",icono:"🔥",peso:19,texto:"¡Ha salido un premio picante normal! Deberá respetar las preferencias acordadas por ambos."},
  {nombre:"Nuestro secreto ❤️‍🔥",icono:"🖤❔",peso:1,secreto:true,texto:"Ha salido el premio picante secreto."},
  {nombre:"Premio exclusivo legendario",icono:"👑",peso:5,texto:"¡Ha salido un premio exclusivo legendario!"}
];
function claveMes(){const d=new Date();return `ruleta-prueba-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;}
function premioAleatorio(){let n=Math.random()*100;for(const p of premios){n-=p.peso;if(n<0)return p;}return premios[0];}
function actualizarEstado(){if(localStorage.getItem(claveMes())){boton.disabled=true;boton.textContent="❤️ Giro de prueba utilizado";estado.textContent="Ya has usado el giro de prueba de este mes en este dispositivo.";}}
boton?.addEventListener("click",()=>{
  if(boton.disabled||localStorage.getItem(claveMes()))return;
  boton.disabled=true;resultado.hidden=true;secreto.hidden=true;estado.textContent="La ruleta está girando… ✨";
  const premio=premioAleatorio();
  disco.style.transform=`rotate(${360*6+Math.floor(Math.random()*360)}deg)`;
  window.setTimeout(()=>{
    resultadoIcono.textContent=premio.icono;
    resultadoTitulo.textContent=premio.secreto?"Nuestro secreto ❤️‍🔥":premio.nombre;
    resultadoTexto.textContent=premio.texto;
    secreto.hidden=!premio.secreto;resultado.hidden=false;
    estado.textContent="¡Ya tenemos resultado! Esta versión todavía es una prueba local.";
    localStorage.setItem(claveMes(),JSON.stringify({premio:premio.nombre,fecha:new Date().toISOString(),prueba:true}));
    boton.textContent="❤️ Giro de prueba utilizado";
    resultado.scrollIntoView({behavior:"smooth",block:"nearest"});
  },5100);
});
actualizarEstado();
'''
js_path.parent.mkdir(parents=True, exist_ok=True)
js_path.write_text(js, encoding="utf-8")
html_path.write_text(html, encoding="utf-8")

print("OK: Ruleta añadida.")
print("Copia de seguridad:", backup)
print("Archivo creado:", js_path)
