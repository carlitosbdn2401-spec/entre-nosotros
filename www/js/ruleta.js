import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";

const boton = document.getElementById("boton-girar-ruleta");
const disco = document.getElementById("ruleta-disco");
const estado = document.getElementById("ruleta-estado");
const resultado = document.getElementById("ruleta-resultado");
const resultadoIcono = document.getElementById("ruleta-resultado-icono");
const resultadoTitulo = document.getElementById("ruleta-resultado-titulo");
const resultadoTexto = document.getElementById("ruleta-resultado-texto");
const secreto = document.getElementById("ruleta-secreto-revelado");


const MODO_PRUEBAS_RULETA = true;

let girando = false;
let estadoValido = false;
let disponibles = 0;
let rotacionActual = 0;
let solicitudPendiente = null;
const CLAVE_SOLICITUD_PENDIENTE = "entre-nosotros-ruleta-pendiente";

const premios = [
  {
    nombre: "Puntos extra",
    icono: "🪙",
    texto: "¡Has conseguido la categoría de puntos extra! La cantidad se configurará al conectar los premios."
  },
  {
    nombre: "Vale romántico",
    icono: "💋",
    texto: "¡Un vale romántico os espera! Los vales se definirán en la tienda de la pareja."
  },
  {
    nombre: "Cena o experiencia",
    icono: "🍽️",
    texto: "¡Ha salido una cena o experiencia para compartir juntos!"
  },
  {
    nombre: "Premio picante normal",
    icono: "🔥",
    texto: "¡Ha salido un premio picante normal! Deberá respetar las preferencias acordadas por ambos."
  },
  {
    nombre: "Nuestro secreto ❤️‍🔥",
    icono: "🖤❔",
    secreto: true,
    texto: "Ha salido el premio picante secreto."
  },
  {
    nombre: "Premio exclusivo legendario",
    icono: "👑",
    texto: "¡Ha salido un premio exclusivo legendario!"
  }
];


const capaGajos = document.getElementById("ruleta-gajos");

function crearGajosRuleta() {
  if (!capaGajos) return;

  // Distribución definitiva indicada para los 24 gajos.
  // Los índices conservan los premios originales de la aplicación.
  const distribucion = [
    [3,50.55,8.99],
    [1,63.42,8.75],
    [5,75.56,14.30],
    [0,84.74,22.16],
    [3,90.25,30.90],
    [0,94.02,42.03],
    [2,96.91,53.10],
    [1,95.24,63.16],
    [3,89.94,76.18],
    [0,83.05,83.76],
    [5,73.71,90.75],
    [2,62.22,97.00],
    [4,50.17,96.28],
    [0,37.83,93.68],
    [5,25.86,90.41],
    [2,17.05,84.04],
    [3,10.83,75.53],
    [0,7.25,63.28],
    [2,5.97,51.52],
    [1,8.70,41.63],
    [3,11.47,30.33],
    [1,19.03,21.31],
    [2,27.47,13.48],
    [1,36.66,9.71]
  ];

  capaGajos.replaceChildren();

  distribucion.forEach(([premioIndice, x, y], gajoIndice) => {
    const marca = document.createElement("span");
    marca.className = "ruleta-marca";
    marca.dataset.premioIndice = premioIndice;
    marca.dataset.gajoIndice = gajoIndice;
    marca.dataset.x = x;
    marca.dataset.y = y;
    marca.textContent = premios[premioIndice].icono;
    marca.style.left = `${x}%`;
    marca.style.top = `${y}%`;
    capaGajos.appendChild(marca);
  });
}
crearGajosRuleta();

function actualizarContador() {
  const restantes = MODO_PRUEBAS_RULETA ? 2 : Math.max(0, Math.min(2, disponibles));

  document.querySelectorAll("#ruleta-contador .ruleta-tirada")
    .forEach((corazon, i) => {
      const usada = i >= restantes;
      corazon.classList.toggle("usada", usada);

    });

  const cuenta = document.getElementById("ruleta-tiradas-texto");

  if (cuenta) {
    const mensaje = MODO_PRUEBAS_RULETA
      ? "Tiradas de prueba ilimitadas"
      : restantes === 2
      ? "Tienes 2 tiradas disponibles este mes"
      : restantes === 1
        ? "Te queda 1 tirada este mes"
        : "Has utilizado tus 2 tiradas mensuales";

    cuenta.innerHTML = `${mensaje} <img src="./assets/iconos-realistas/Icono1.webp" alt="" class="ruleta-icono-tiradas">`;
  }

  if (boton) {
    boton.disabled = girando || !estadoValido || (!MODO_PRUEBAS_RULETA && restantes === 0);
    boton.textContent = girando
      ? "✨ La ruleta está girando…"
      : MODO_PRUEBAS_RULETA
        ? "✨ Girar mi ruleta"
        : restantes
          ? `✨ Girar mi ruleta (${restantes})`
          : "❤️ Has utilizado tus 2 tiradas";
  }

  if (!MODO_PRUEBAS_RULETA && estado && !girando && estadoValido && restantes === 0) {
    estado.textContent = "Volverás a tener 2 tiradas el próximo mes.";
  }
}

async function consultarEstado() {
  if (MODO_PRUEBAS_RULETA) {
    disponibles = Infinity;
    estadoValido = true;
    actualizarContador();
    if (estado && !girando) estado.textContent = "Ruleta de pruebas preparada. ¡Puedes girar sin límite! ❤️";
    return;
  }

  estadoValido = false;
  actualizarContador();
  if (estado) estado.textContent = "Consultando tus tiradas… ❤️";

  try {
    const usuario = auth.currentUser;
    if (!usuario) throw new Error("Inicia sesión para consultar tus tiradas.");

    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Madrid",
      year: "numeric",
      month: "2-digit"
    }).formatToParts(new Date());
    const valores = Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
    const mes = `${valores.year}-${valores.month}`;
    const referencia = doc(db, "parejas", "nuestro-espacio", "ruletaSegura", `${usuario.uid}_${mes}`);
    const snapshot = await getDoc(referencia);
    const giros = snapshot.exists() && Array.isArray(snapshot.data().giros)
      ? snapshot.data().giros : [];

    disponibles = Math.max(0, 2 - giros.length);
    estadoValido = true;
    actualizarContador();

    if (estado && disponibles > 0) {
      estado.textContent = "Tu ruleta está preparada. ¡Mucha suerte! ❤️";
    }
  } catch (error) {
    console.error("No se pudo consultar la ruleta:", error);
    if (estado) estado.textContent =
      "No se han podido consultar tus tiradas. Comprueba tu conexión e inténtalo de nuevo.";
  }

  actualizarContador();
}

function crearRequestId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
}

function mostrarPremio(nombre) {
  const premio = premios.find(p => p.nombre === nombre);
  if (!premio) {
    throw new Error("El servidor ha devuelto un premio desconocido.");
  }

  const imagenesPremio = [
    "./assets/ruleta-amor/premios/E1.webp",
    "./assets/ruleta-amor/premios/R1.webp",
    "./assets/ruleta-amor/premios/C1.webp",
    "./assets/ruleta-amor/premios/P1.webp",
    "./assets/ruleta-amor/premios/S1.webp",
    "./assets/ruleta-amor/premios/L1.webp"
  ];

  const tarjeta = document.getElementById("ruleta-premio-tarjeta");
  const indice = premios.indexOf(premio);
  const imagen = imagenesPremio[indice];

  // Imagen individual que corresponde al vale ganado.
  const imagenesVales = [
  "./assets/ruleta-amor/premios/E1.webp",
  "./assets/ruleta-amor/premios/R1.webp",
  "./assets/ruleta-amor/premios/C1.webp",
  "./assets/ruleta-amor/premios/P1.webp",
  "./assets/ruleta-amor/premios/S1.webp",
  "./assets/ruleta-amor/premios/L1.webp"
];

  const imagenVale = imagenesVales[indice];

  // Registrar cada premio como un vale independiente.
  if (imagenVale && typeof window.registrarValeRuleta === "function") {
    window.registrarValeRuleta({
      id: crearRequestId(),
      nombre: premio.nombre,
      imagen: imagenVale
    });
  } else {
    console.error("No se pudo registrar el premio en el almacén.");
  }

  if (!tarjeta || !imagen) return;

  const clave = "ruleta_premios_historial_v1";
  let datos = { actual: null, historial: [] };

  try {
    datos = JSON.parse(localStorage.getItem(clave)) || datos;
    if (!Array.isArray(datos.historial)) datos.historial = [];
  } catch (error) {
    console.warn("No se pudo leer el historial de premios:", error);
  }

  if (datos.actual) datos.historial.push(datos.actual);

  datos.actual = {
    nombre: premio.nombre,
    imagen,
    texto: premio.texto,
    fecha: new Date().toISOString()
  };

  try {
    localStorage.setItem(clave, JSON.stringify(datos));
  } catch (error) {
    console.error("No se pudo guardar el historial de premios:", error);
  }

  tarjeta.src = imagen;
  tarjeta.alt = "Premio conseguido: " + premio.nombre;
  tarjeta.hidden = false;
}


function restaurarPremioActual() {
  const tarjeta = document.getElementById("ruleta-premio-tarjeta");
  if (!tarjeta) return;

  try {
    const datos = JSON.parse(
      localStorage.getItem("ruleta_premios_historial_v1")
    );

    if (datos && datos.actual && datos.actual.imagen) {
      tarjeta.src = datos.actual.imagen;
      tarjeta.alt = "Premio conseguido: " + datos.actual.nombre;
      tarjeta.hidden = false;
    }
  } catch (error) {
    console.warn("No se pudo recuperar el último premio:", error);
  }
}

restaurarPremioActual();

async function girarRuleta() {
  if (girando || !estadoValido || (!MODO_PRUEBAS_RULETA && disponibles <= 0)) return;

  girando = true;
  actualizarContador();



  if (estado) estado.textContent = "La ruleta está girando… ✨";

  try {
    // Las pruebas no crean solicitudes ni consumen tiradas definitivas.
    if (!MODO_PRUEBAS_RULETA) {
      if (!solicitudPendiente) {
        solicitudPendiente = sessionStorage.getItem(CLAVE_SOLICITUD_PENDIENTE);
        if (!solicitudPendiente) {
          solicitudPendiente = crearRequestId();
          sessionStorage.setItem(CLAVE_SOLICITUD_PENDIENTE, solicitudPendiente);
        }
      }

      const usuario = auth.currentUser;
      if (!usuario) throw new Error("Inicia sesión para girar la ruleta.");
    }

    const pesos = [30, 25, 20, 19, 1, 5];
    let datos;

    if (MODO_PRUEBAS_RULETA) {
      let sorteo = Math.random() * 100;
      let indicePremio = pesos.findIndex(peso => {
        sorteo -= peso;
        return sorteo < 0;
      });
      if (indicePremio < 0) indicePremio = pesos.length - 1;
      datos = { premio: premios[indicePremio].nombre, disponibles: Infinity };
    } else {
      const usuario = auth.currentUser;
      const partes = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Madrid",
        year: "numeric",
        month: "2-digit"
      }).formatToParts(new Date());
      const valores = Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
      const mes = `${valores.year}-${valores.month}`;
      const referencia = doc(db, "parejas", "nuestro-espacio", "ruletaSegura", `${usuario.uid}_${mes}`);

      datos = await runTransaction(db, async transaccion => {
      const snapshot = await transaccion.get(referencia);
      const guardado = snapshot.exists() ? snapshot.data() : {};
      const giros = Array.isArray(guardado.giros) ? guardado.giros : [];
      const repetida = giros.find(giro => giro.requestId === solicitudPendiente);

      if (repetida) {
        return { premio: repetida.premio, disponibles: Math.max(0, 2 - giros.length) };
      }
      if (giros.length >= 2) {
        const error = new Error("Ya has utilizado tus dos tiradas de este mes ❤️");
        error.code = "ruleta/sin-tiradas";
        throw error;
      }

      let sorteo = Math.random() * 100;
      let indicePremio = pesos.findIndex(peso => {
        sorteo -= peso;
        return sorteo < 0;
      });
      if (indicePremio < 0) indicePremio = pesos.length - 1;

      const premio = premios[indicePremio].nombre;
      const nuevosGiros = [...giros, {
        requestId: solicitudPendiente,
        premio,
        fecha: new Date().toISOString()
      }];

      transaccion.set(referencia, {
        uid: usuario.uid,
        mes,
        giros: nuevosGiros,
        updatedAt: serverTimestamp()
      }, { merge: true });

      return { premio, disponibles: 2 - nuevosGiros.length };
      });
    }

    if (!datos || typeof datos.premio !== "string") {
      throw new Error("No se ha podido obtener un premio válido.");
    }

    disponibles = datos.disponibles;
    estadoValido = true;
    // Animamos la ruleta solo después de confirmar la tirada.
    const indice = premios.findIndex(p => p.nombre === datos.premio);

    if (indice < 0) {
      throw new Error("El servidor ha devuelto un premio desconocido.");
    }

    // La respuesta es valida: eliminamos la solicitud pendiente.
    if (!MODO_PRUEBAS_RULETA) {
      sessionStorage.removeItem(CLAVE_SOLICITUD_PENDIENTE);
      solicitudPendiente = null;
    }

    const marcas = [...(capaGajos?.querySelectorAll(".ruleta-marca") || [])]
      .filter(marca => Number(marca.dataset.premioIndice) === indice);

    let anguloFinal;

    if (marcas.length) {
      const marcaElegida = marcas[Math.floor(Math.random() * marcas.length)];
      const gajoIndice = Number(marcaElegida.dataset.gajoIndice);
      const x = Number(marcaElegida.dataset.x);
      const y = Number(marcaElegida.dataset.y);
      const centroGajo = (Math.atan2(x - 50, 50 - y) * 180 / Math.PI + 360) % 360;
      anguloFinal = (360 - centroGajo + 360) % 360;
    } else {
      const gradosAntes = pesos.slice(0, indice).reduce((a, b) => a + b, 0) * 3.6;
      const gradosSector = pesos[indice] * 3.6;
      const centroSector = gradosAntes + gradosSector / 2;
      anguloFinal = (360 - centroSector + 360) % 360;
    }

    const posicionActual = ((rotacionActual % 360) + 360) % 360;
    const ajuste = (anguloFinal - posicionActual + 360) % 360;
    const vueltas = rotacionActual + 360 * 6 + ajuste;

    if (disco) {
      rotacionActual = vueltas;
      disco.style.transform = `rotate(${rotacionActual}deg)`;
      disco.closest(".ruleta-contenedor")?.classList.add("girando");
    }

    window.setTimeout(() => {
      try {
        mostrarPremio(datos.premio);

        if (estado) {

        }
      } catch (error) {
        console.error("Error mostrando el premio:", error);
        if (estado) estado.textContent = error.message;
      } finally {
        disco?.closest(".ruleta-contenedor")?.classList.remove("girando");
        girando = false;
        actualizarContador();
      }
    }, 7600);

  } catch (error) {
    console.error("Error al girar la ruleta:", error);

    girando = false;
    await consultarEstado();

    if (estado) {
      estado.textContent =
        error.code === "ruleta/sin-tiradas"
          ? "Ya has utilizado tus dos tiradas de este mes ❤️"
          : "No se ha podido completar el giro. Comprueba tu conexión e inténtalo de nuevo.";
    }
  }
}

boton?.addEventListener("click", girarRuleta);

onAuthStateChanged(auth, usuario => {
  if (usuario || MODO_PRUEBAS_RULETA) {
    consultarEstado();
  } else {
    estadoValido = false;
    disponibles = 0;
    actualizarContador();

    if (estado) {
      estado.textContent = "Inicia sesión para consultar tus tiradas. ❤️";
    }
  }
});
