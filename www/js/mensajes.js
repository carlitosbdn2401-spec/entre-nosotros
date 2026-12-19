import { auth, db } from "./firebase.js";
import { ponerTextoConIconos } from "./iconos-texto.js";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc
} from "firebase/firestore";

const UID_MIEMBROS = [
  "BO9OTnpEPCSCrljTUjRfs2qu39i2",
  "j1mbdehEbCansXpAl3Awwc5azcB3"
];

const mensajes = [
  { tipo: "Romántico", texto: "Entre todas las casualidades de mi vida, tú eres mi favorita. ❤️" },
  { tipo: "Tierno", texto: "Ojalá pudiera darte ahora mismo un abrazo de esos que hacen que todo esté bien. 🥰" },
  { tipo: "Divertido", texto: "Aviso importante: alguien increíble acaba de aparecer en mis pensamientos. Sí, eres tú. 😘" },
  { tipo: "Picante", texto: "Tengo una idea para cuando estemos juntos… pero prefiero susurrártela al oído. 💋" },
  { tipo: "Profundo", texto: "No necesito que todos los días sean perfectos; me basta con saber que podemos afrontarlos juntos. ❤️‍🔥" },
  { tipo: "Romántico", texto: "Si pudiera elegir dónde terminar el día, elegiría a tu lado. 🌙" },
  { tipo: "Tierno", texto: "Espero que hoy encuentres un motivo para sonreír. Y, si no aparece ninguno, aquí tienes uno: yo me acuerdo de ti. 💗" },
  { tipo: "Divertido", texto: "Mi cabeza tenía cosas que hacer, pero tú te has colado otra vez. No pienso presentar una queja. 😂💕" },
  { tipo: "Picante", texto: "Te debo un beso. Bueno, quizá varios. Ya negociaremos las condiciones. 😏💋" },
  { tipo: "Profundo", texto: "Me gusta poder ser yo contigo, sin fingir y sin miedo. Eso también es amor. 🖤" },
  { tipo: "Romántico", texto: "Aunque ahora no esté a tu lado, quería hacerme un huequito en tu día. 💌" },
  { tipo: "Tierno", texto: "Cuídate mucho, cariño. Hay alguien que quiere seguir compartiendo contigo un montón de momentos bonitos. 🌹" },
  { tipo: "Divertido", texto: "Se busca: una persona para recibir besos inesperados. La recompensa es ilimitada. 🥰" },
  { tipo: "Profundo", texto: "Gracias por ser parte de mi historia. Me encanta que todavía nos queden tantas páginas por escribir. 📖❤️" },
  { tipo: "Romántico", texto: "Si te llega este mensaje, imagina que también te llega un abrazo mío. 🤗💖" }
];

const coleccionMensajes = () =>
  collection(db, "parejas", "nuestro-espacio", "mensajes");

const boton = document.getElementById("boton-acordado");
const estado = document.getElementById("estado-mensajes");
const tarjeta = document.getElementById("mensaje-sorpresa");
const textoSorpresa = document.getElementById("texto-sorpresa");
const lista = document.getElementById("lista-mensajes");
const contadorNoLeidos = document.getElementById("contador-no-leidos");
const contadorNoLeidosMenu = document.getElementById("contador-no-leidos-menu");
const avisoRomantico = document.getElementById("aviso-romantico");
let documentosActuales = [];

function claveLeidos() {
  return usuarioActual ? "entre-nosotros-leidos-" + usuarioActual.uid : "";
}

function idsLeidos() {
  try {
    return JSON.parse(localStorage.getItem(claveLeidos()) || "[]");
  } catch {
    return [];
  }
}

function guardarLeidos(ids) {
  if (!usuarioActual) return;
  localStorage.setItem(claveLeidos(), JSON.stringify([...new Set(ids)]));
}

function actualizarContador() {
  if (!usuarioActual || !contadorNoLeidos) return;

  const leidos = new Set(idsLeidos());
  const pendientes = documentosActuales.filter(m =>
    m.para === usuarioActual.uid &&
    !(Array.isArray(m.leidoPor) && m.leidoPor.includes(usuarioActual.uid)) &&
    !leidos.has(m.id)
  ).length;

  if (avisoRomantico) avisoRomantico.style.display = pendientes ? "block" : "none";

  const texto = pendientes > 99 ? "99+" : String(pendientes);
  for (const contador of [contadorNoLeidos, contadorNoLeidosMenu]) {
    if (!contador) continue;
    contador.textContent = texto;
    contador.style.display = pendientes ? "inline-block" : "none";
    contador.setAttribute("aria-label", pendientes + (pendientes === 1 ? " mensaje sin leer" : " mensajes sin leer"));
  }
}

async function marcarMensajesComoLeidos() {
  if (!usuarioActual) return;

  const uid = usuarioActual.uid;
  const recibidos = documentosActuales.filter(m => m.para === uid);

  guardarLeidos([...idsLeidos(), ...recibidos.map(m => m.id)]);
  actualizarContador();

  const pendientes = recibidos.filter(
    m => !Array.isArray(m.leidoPor) || !m.leidoPor.includes(uid)
  );

  await Promise.all(pendientes.map(async mensaje => {
    try {
      await updateDoc(
        doc(db, "parejas", "nuestro-espacio", "mensajes", mensaje.id),
        { leidoPor: arrayUnion(uid) }
      );
    } catch (error) {
      console.error(
        "Error sincronizando lectura:",
        mensaje.id,
        error.code,
        error.message
      );
    }
  }));
}

document.addEventListener("vista-cambiada", evento => {
  if (evento.detail?.nombre === "mensajes") {
    marcarMensajesComoLeidos();
  }
});


let usuarioActual = null;
let cancelarEscucha = null;
let ultimoTexto = "";

function mostrarEstado(texto) {
  if (estado) ponerTextoConIconos(estado, texto);
}

function fechaLegible(fecha) {
  if (!fecha) return "Ahora mismo";
  return fecha.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function escaparYMostrarMensajes(documentos) {
  if (!lista) return;

  const propios = documentos
    .filter(m => m.de === usuarioActual.uid || m.para === usuarioActual.uid)
    .sort((a, b) => {
      const ta = a.creado?.toMillis?.() || 0;
      const tb = b.creado?.toMillis?.() || 0;
      return tb - ta;
    })
    .slice(0, 30);

  lista.replaceChildren();

  if (!propios.length) {
    ponerTextoConIconos(lista, "Todavía no hay cartitas. ¡Puedes enviar la primera! 💌");
    return;
  }

  for (const [indice, mensaje] of propios.entries()) {
    const tarjetaMensaje = document.createElement("div");
    tarjetaMensaje.style.cssText =
      "margin:10px 0;padding:14px;border-radius:15px;box-sizing:border-box;position:relative;background-color:transparent;background-image:linear-gradient(90deg,transparent,#F7D9A5,transparent),linear-gradient(90deg,transparent,#F7D9A5,transparent);background-size:68% 1px,68% 1px;background-position:center top,center bottom;background-repeat:no-repeat;border:2px solid #D4AF37;box-shadow:inset 0 1px 0 rgba(255,250,220,.98),inset 0 2px 3px rgba(255,239,190,.42),inset 0 -1px 0 rgba(255,248,210,.98),inset 0 -2px 3px rgba(120,83,19,.55),inset 0 0 0 1px rgba(255,230,150,.38),0 1px 0 rgba(255,231,160,.65),0 3px 0 #9A7426,0 5px 0 #4A321B,0 9px 16px rgba(0,0,0,.48),0 0 9px rgba(232,194,91,.22);";
    // Las cartitas transparentes dejan ver el fondo de la interfaz.
    tarjetaMensaje.style.setProperty("background-color", "transparent", "important");

    // Alternar fondos: JPG en una y transparente en la siguiente.
    if (indice % 2 === 0) {
      tarjetaMensaje.style.backgroundImage =
        "linear-gradient(90deg,transparent,#F7D9A5,transparent)," +
        "linear-gradient(90deg,transparent,#F7D9A5,transparent)," +
        "url('/assets/nuestra-historia/Fondo.webp')";
      tarjetaMensaje.style.backgroundSize = "68% 1px,68% 1px,cover";
      tarjetaMensaje.style.backgroundPosition = "center top,center bottom,center";
      tarjetaMensaje.style.backgroundRepeat = "no-repeat,no-repeat,no-repeat";
    }


    const etiqueta = document.createElement("div");
    etiqueta.style.cssText = "margin-bottom:6px;";

    const etiquetaTexto = document.createElement("span");
    etiquetaTexto.className = "mensaje-etiqueta-oro";
    etiquetaTexto.textContent =
      mensaje.de === usuarioActual.uid ? "Tú enviaste" : "Para ti";

    const fechaTexto = document.createElement("span");
    fechaTexto.style.cssText = "font-size:12px;opacity:.8;";
    fechaTexto.textContent =
      " · " + fechaLegible(mensaje.creado?.toDate?.());

    etiqueta.append(etiquetaTexto, fechaTexto);

    const contenido = document.createElement("div");
    contenido.className = "mensaje-contenido-oro";
    contenido.style.cssText = "white-space:pre-wrap;line-height:1.6;font-size:20px;";
    ponerTextoConIconos(contenido, mensaje.texto || "");

    // Aplicar el dorado solo a las palabras, conservando los emojis originales.
    const recorrido = document.createTreeWalker(contenido, NodeFilter.SHOW_TEXT);
    const nodosTexto = [];
    while (recorrido.nextNode()) nodosTexto.push(recorrido.currentNode);

    const patronEmoji = /\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)*/gu;

    for (const nodo of nodosTexto) {
      if (!nodo.parentNode) continue;
      const partes = nodo.textContent.split(patronEmoji);
      const emojis = nodo.textContent.match(patronEmoji) || [];
      if (!emojis.length) continue;

      const fragmento = document.createDocumentFragment();
      partes.forEach((parte, i) => {
        if (parte) {
          const oro = document.createElement("span");
          oro.className = "mensaje-contenido-oro";
          oro.textContent = parte;
          fragmento.append(oro);
        }
        if (emojis[i]) fragmento.append(document.createTextNode(emojis[i]));
      });
      nodo.parentNode.replaceChild(fragmento, nodo);
    }

    tarjetaMensaje.append(etiqueta, contenido);
    lista.append(tarjetaMensaje);
  }
}

onAuthStateChanged(auth, usuario => {
  usuarioActual = usuario;

  if (cancelarEscucha) {
    cancelarEscucha();
    cancelarEscucha = null;
  }

  if (!usuario) {
    if (lista) ponerTextoConIconos(lista, "Inicia sesión para ver vuestras cartitas.");
    if (boton) boton.disabled = true;
    return;
  }

  if (!UID_MIEMBROS.includes(usuario.uid)) {
    if (boton) boton.disabled = true;
    mostrarEstado("Esta cuenta no pertenece al espacio privado de la pareja.");
    return;
  }

  if (boton) boton.disabled = false;

  cancelarEscucha = onSnapshot(
    coleccionMensajes(),
    snapshot => {
      documentosActuales = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      escaparYMostrarMensajes(documentosActuales);

      if (document.body.dataset.vistaActual === "mensajes") {
        marcarMensajesComoLeidos();
      } else {
        actualizarContador();
      }
    },
    error => {
      console.error("Error leyendo cartitas:", error.code, error.message);
      if (lista) lista.textContent =
        "No se han podido cargar las cartitas. Comprueba la conexión.";
    }
  );
});

if (boton) {
  boton.addEventListener("click", async () => {
    if (!usuarioActual) {
      mostrarEstado("Inicia sesión para enviar una cartita. ❤️");
      return;
    }

    const destinatario = UID_MIEMBROS.find(uid => uid !== usuarioActual.uid);

    if (!destinatario) {
      mostrarEstado("No hemos encontrado la cuenta de tu pareja.");
      return;
    }

    const disponibles = mensajes.filter(m => m.texto !== ultimoTexto);
    const elegido = disponibles[Math.floor(Math.random() * disponibles.length)];
    ultimoTexto = elegido.texto;

    boton.disabled = true;
    mostrarEstado("Preparando una sorpresa para tu persona favorita… 💗");

    try {
      const referenciaMensaje = await addDoc(coleccionMensajes(), {
        de: usuarioActual.uid,
        para: destinatario,
        texto: elegido.texto,
        tipo: elegido.tipo,
        creado: serverTimestamp()
      });

      try {
        const tokenFirebase = await usuarioActual.getIdToken();
        const respuestaAviso = await fetch(
          "https://avisos123.carlitos-bdn9836.workers.dev/notificar",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${tokenFirebase}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              messageId: referenciaMensaje.id
            })
          }
        );

        const resultadoAviso = await respuestaAviso.json().catch(() => ({}));

        if (!respuestaAviso.ok) {
          console.error(
            "La cartita se guardó, pero falló la notificación:",
            respuestaAviso.status,
            resultadoAviso.error || "Error desconocido"
          );
        } else {
          console.log("Solicitud de notificación completada.");
        }
      } catch (errorAviso) {
        console.error(
          "La cartita se guardó, pero no se pudo solicitar el aviso:",
          errorAviso.message
        );
      }

      if (textoSorpresa) ponerTextoConIconos(textoSorpresa, elegido.texto);
      if (tarjeta) tarjeta.style.display = "block";

      mostrarEstado("¡Tu cartita se ha enviado! ❤️");
    } catch (error) {
      console.error("Error enviando cartita:", error.code, error.message);
      mostrarEstado(
        error.code === "permission-denied"
          ? "Firebase ha rechazado el envío. Revisaremos los permisos."
          : "No se ha podido enviar. Comprueba la conexión e inténtalo de nuevo."
      );
    } finally {
      boton.disabled = false;
    }
  });
}
