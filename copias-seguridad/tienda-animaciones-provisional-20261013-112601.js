import { crearEscena3D } from "./escenas-3d.js";
const escenas = {
r1:["💌","💋","Lluvia de besos"],
r2:["🫂","💕","Abrazo para dos"],
r3:["💑","👐","Momento de relax"],
r4:["🍽️","🥂","Nuestra cena especial"],
r5:["🎬","🍿","Noche de película"],
r6:["🌹","🌸","Una rosa para ti"],
r7:["❤️‍🔥","🔥","Se enciende la pasión"],
r8:["👑","💎","Premio exclusivo"]
};

export function mostrarAnimacionCanje(recompensa, estado) {
  document.getElementById("animacion-canje")?.remove();
  const e = escenas[recompensa.id] || ["🎁","💖","Sorpresa especial"];
  const modal = document.createElement("div");
  const escenasExtra = {
    r1:"<div class=\"extra-besos\">😘　💋　😘<br>💖　💕　💖</div>",
    r2:"<div class=\"extra-abrazo\">🫂　💑<br>💕　✨　💕</div>",
    r3:"<div class=\"extra-masaje\">🛏️　💆　👐<br>🌿　✨　🌿</div>",
    r4:"<div class=\"extra-cena\">🍴　🍽️　🥂<br>🕯️　🌹　🕯️</div>",
    r5:"<div class=\"extra-pelicula\">🎬　🍿　🥤<br>🌟　🎞️　🌟</div>",
    r6:"<div class=\"extra-rosa\">🌹　🌹　🌹<br>🌸　🌺　🌸</div>",
    r7:"<div class=\"extra-pasion\">❤️‍🔥　💋　❤️‍🔥<br>💘　✨　💘</div>",
    r8:"<div class=\"extra-premio\">🎁　👑　💎<br>✨　🌟　✨</div>"
  };
  const escenaExtra = escenasExtra[recompensa.id] || "";
  modal.id = "animacion-canje";
  modal.classList.add(recompensa.id || "r8");
  modal.innerHTML = `
  <style>
  #animacion-canje{position:fixed;inset:0;z-index:99999;background:#160812ed;display:grid;place-items:center;padding:20px}
  #animacion-canje .tarjeta{background:linear-gradient(145deg,#6b2348,#24101f);color:#fff0f6;text-align:center;padding:30px 20px;border-radius:25px;border:2px solid #e9a5c7;max-width:330px;width:100%;box-shadow:0 0 40px #ff69b477;animation:entrada .6s ease}
  #animacion-canje .icono{font-size:75px;animation:flotar 1.5s infinite}
  #animacion-canje .destellos{height:22px;margin:18px;position:relative} #animacion-canje .destellos:before{content:"✦  ✧  ✦";color:#e9b949;font-size:24px;letter-spacing:12px}
  #animacion-canje button{background:#f5b5d2;color:#42142d;border:0;border-radius:20px;padding:12px 25px;font-weight:bold}
  @keyframes entrada{from{transform:scale(.3) rotate(-8deg);opacity:0}to{transform:scale(1);opacity:1}}
  @keyframes flotar{50%{transform:translateY(-10px) scale(1.08)}}
  
  #animacion-canje .sobre{position:relative;width:260px;height:175px;margin:25px auto 15px;background:linear-gradient(145deg,#6b3459,#32182d);border:1px solid #d8b56a;border-radius:18px;box-shadow:inset 0 0 22px #e9b94922,0 8px 25px #0006;perspective:700px;overflow:visible}
  #animacion-canje .foto-premio{display:block;width:218px;height:145px;object-fit:cover;object-position:center;margin:14px auto;border:2px solid #d8b56a;border-radius:12px;box-shadow:0 5px 20px #0008;animation:foto-revelada 1.3s 0.85s both}
  @keyframes foto-revelada{from{opacity:0;transform:translateY(16px) scale(.94);filter:brightness(.55) blur(3px)}to{opacity:1;transform:translateY(0) scale(1);filter:brightness(1) blur(0)}}
  #animacion-canje .escena-3d{display:block;width:210px;height:160px;margin:auto;filter:drop-shadow(0 10px 12px #0005);animation:escena-flotante 2.5s ease-in-out infinite}
  @keyframes escena-flotante{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-7px) rotate(1deg)}}
  #animacion-canje .solapa{position:absolute;z-index:3;inset:0;background:linear-gradient(145deg,#d6a45b,#7e3c57);clip-path:polygon(0 0,100% 0,50% 65%);transform-origin:top;animation:abrir-sobre .9s .4s forwards;pointer-events:none}
  #animacion-canje.r6 .sobre:not(.abierto) .solapa{animation:none;pointer-events:auto;cursor:pointer}\n  #animacion-canje.r6 .misterio-rosa{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f5d477;font-size:23px;text-shadow:0 0 12px #e9b949;cursor:pointer}\n  #animacion-canje.r6 .misterio-rosa strong{font-size:76px;color:#ffdf78;line-height:1.05}\n  #animacion-canje.r6 .misterio-rosa small{font-size:12px;color:#fff0f6}\n  #animacion-canje.r6 .sobre.abierto .misterio-rosa{display:none}\n  #animacion-canje.r6 .sobre:not(.abierto) .revelacion{visibility:hidden;animation:none}\n  #animacion-canje.r6 .sobre.abierto .solapa{animation:abrir-sobre .9s forwards}\n  #animacion-canje .revelacion{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:visible;animation:salir-sobre 1s 1s both}
  #animacion-canje .revelacion .icono{font-size:65px}
  #animacion-canje .extra-cena,#animacion-canje .extra-masaje,#animacion-canje .extra-besos,#animacion-canje .extra-abrazo,#animacion-canje .extra-pelicula,#animacion-canje .extra-rosa,#animacion-canje .extra-pasion,#animacion-canje .extra-premio{font-size:27px;line-height:1.8;animation:salir-sobre 1.2s 1.2s both;filter:drop-shadow(0 0 8px #ffd66b)}
  #animacion-canje .brillo{font-size:25px;filter:drop-shadow(0 0 8px #ffd66b);animation:destello 1s infinite alternate}
  @keyframes abrir-sobre{to{transform:rotateX(180deg);z-index:0}}
  @keyframes salir-sobre{from{transform:translateY(45px) scale(.35);opacity:0}to{transform:translateY(-18px) scale(1);opacity:1}}
  @keyframes destello{to{filter:drop-shadow(0 0 15px #ffd66b);transform:scale(1.12)}}
  #animacion-canje.r1 .extra-besos{animation:besos 1.5s infinite alternate}
  #animacion-canje.r2 .extra-abrazo{animation:abrazo 1.2s infinite alternate}
  #animacion-canje.r3 .extra-masaje{animation:relax 3s infinite alternate}
  #animacion-canje.r4 .extra-cena{animation:brillo 1.5s infinite alternate}
  #animacion-canje.r5 .extra-pelicula{animation:flotar 2s infinite}
  #animacion-canje.r6 .extra-rosa{animation:rosa 2s infinite alternate}
  #animacion-canje.r7 .extra-pasion{animation:brillo .8s infinite alternate}
  #animacion-canje.r8 .extra-premio{animation:brillo 1s infinite alternate}
  @keyframes besos{to{transform:translateY(-10px) scale(1.1)}}
  @keyframes abrazo{to{transform:scale(1.12)}}
  @keyframes relax{to{transform:translateY(-5px)}}
  @keyframes rosa{to{transform:scale(1.15) rotate(5deg)}}
  @keyframes brillo{to{transform:scale(1.15);filter:drop-shadow(0 0 15px #ffd66b)}}

#animacion-canje .sobre:after{content:"";position:absolute;z-index:8;left:50%;top:40%;width:240px;height:240px;pointer-events:none;background:radial-gradient(circle,#fff8b0 1px,transparent 2px),radial-gradient(circle,#e9b949 1.5px,transparent 3px),radial-gradient(circle,#fff 1px,transparent 2px);background-size:17px 19px,29px 31px,11px 13px;transform:translate(-50%,-50%) scale(.15);opacity:0;animation:purpurina-dorada 2.4s 1.1s ease-out forwards}
@keyframes purpurina-dorada{0%{transform:translate(-50%,-50%) scale(.15);opacity:0}15%{opacity:1}60%{transform:translate(-50%,-20%) scale(1.2);opacity:.9}100%{transform:translate(-50%,35%) scale(1.6);opacity:0}}
</style>
  <div class="tarjeta">
  <div class="cabecera-premio">UNA RECOMPENSA PARA VOSOTROS</div>
  <div class="sobre"><div class="solapa"></div>${recompensa.id==="r6"?'<div class="misterio-rosa">🌹 🌸 🌹<strong>?</strong>🌸 🌹 🌸<small>Tu sorpresa te espera…</small></div>':""}<div class="revelacion">${crearEscena3D(recompensa.id)}</div></div>
  <h2>${e[2]}</h2>
  <div class="destellos"></div>
  <p>${estado==="pendiente"?"¡Canje registrado! Pendiente de aprobación.":"¡Recompensa canjeada! Disfrutad vuestro momento."}</p>
  <button id="cerrar-animacion">Continuar</button>
  </div>`;
  document.body.appendChild(modal);
  if(recompensa.id==="r6"){const sobre=modal.querySelector(".sobre");sobre.addEventListener("click",()=>sobre.classList.add("abierto"));}
  modal.querySelector("#cerrar-animacion").onclick = () => modal.remove();
}
