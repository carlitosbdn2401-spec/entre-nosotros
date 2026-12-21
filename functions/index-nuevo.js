const {setGlobalOptions} = require("firebase-functions");
const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {initializeApp, getApps} = require("firebase-admin/app");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");
const crypto = require("crypto");

setGlobalOptions({region: "europe-west1", maxInstances: 3});

if (getApps().length === 0) initializeApp();

const db = getFirestore();

const MIEMBROS_AUTORIZADOS = [
  "BO9OTnpEPCSCrljTUjRfs2qu39i2",
  "j1mbdehEbCansXpAl3Awwc5azcB3",
];

const PREMIOS = [
  {nombre: "Puntos extra", peso: 30},
  {nombre: "Vale romántico", peso: 25},
  {nombre: "Cena o experiencia", peso: 20},
  {nombre: "Premio picante normal", peso: 19},
  {nombre: "Nuestro secreto ❤️‍🔥", peso: 1},
  {nombre: "Premio exclusivo legendario", peso: 5},
];

function obtenerMesMadrid() {
  const partes = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const anio = partes.find(p => p.type === "year").value;
  const mes = partes.find(p => p.type === "month").value;
  return `${anio}-${mes}`;
}

function elegirPremio() {
  const numero = crypto.randomInt(0, 100);
  let acumulado = 0;

  for (const premio of PREMIOS) {
    acumulado += premio.peso;
    if (numero < acumulado) return premio.nombre;
  }

  throw new Error("No se pudo determinar el premio.");
}

exports.ruletaPareja = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Debes iniciar sesión para utilizar la ruleta."
    );
  }

  const uid = request.auth.uid;

  if (!MIEMBROS_AUTORIZADOS.includes(uid)) {
    throw new HttpsError(
      "permission-denied",
      "No tienes permiso para utilizar esta ruleta."
    );
  }

  const accion = request.data?.accion;

  if (accion !== "estado" && accion !== "girar") {
    throw new HttpsError(
      "invalid-argument",
      "La acción solicitada no es válida."
    );
  }

  const mes = obtenerMesMadrid();
  const referencia = db.collection("ruletaSegura")
      .doc(`${uid}_${mes}`);

  if (accion === "estado") {
    const documento = await referencia.get();
    const datos = documento.exists ? documento.data() : {};
    const giros = Array.isArray(datos.giros) ? datos.giros : [];

    return {
      mes,
      utilizadas: giros.length,
      disponibles: Math.max(0, 2 - giros.length),
      giros: giros.map(g => ({
        premio: g.premio,
        fecha: g.fecha,
      })),
    };
  }

  const requestId = request.data?.requestId;

  if (
    typeof requestId !== "string" ||
    !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)
  ) {
    throw new HttpsError(
      "invalid-argument",
      "La identificación de la tirada no es válida."
    );
  }

  return db.runTransaction(async (transaccion) => {
    const documento = await transaccion.get(referencia);
    const datos = documento.exists ? documento.data() : {};
    const giros = Array.isArray(datos.giros) ? datos.giros : [];

    const repetida = giros.find(g => g.requestId === requestId);

    if (repetida) {
      return {
        premio: repetida.premio,
        mes,
        utilizadas: giros.length,
        disponibles: Math.max(0, 2 - giros.length),
        repetida: true,
      };
    }

    if (giros.length >= 2) {
      throw new HttpsError(
        "resource-exhausted",
        "Ya has utilizado tus dos tiradas de este mes."
      );
    }

    const premio = elegirPremio();

    const nuevosGiros = [
      ...giros,
      {
        requestId,
        premio,
        fecha: new Date().toISOString(),
      },
    ];

    transaccion.set(referencia, {
      uid,
      mes,
      giros: nuevosGiros,
      updatedAt: FieldValue.serverTimestamp(),
      ...(documento.exists
        ? {}
        : {createdAt: FieldValue.serverTimestamp()}),
    });

    return {
      premio,
      mes,
      utilizadas: nuevosGiros.length,
      disponibles: 2 - nuevosGiros.length,
      repetida: false,
    };
  });
});
