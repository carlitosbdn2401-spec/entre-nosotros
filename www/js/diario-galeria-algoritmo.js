const ANCHO_PAGINA = 688;
const MARGEN_IZQUIERDO = 27;
const MARGEN_DERECHO = 27;
const SEPARACION = 4;

const HORIZONTAL = Object.freeze({ w: 164.51, h: 118.82 });
const VERTICAL = Object.freeze({ w: 107.33, h: 152.87 });

function tamanoFoto(foto) {
  return Number(foto.anchoOriginal) >= Number(foto.altoOriginal)
    ? { ...HORIZONTAL, orientacion: "H" }
    : { ...VERTICAL, orientacion: "V" };
}

export function distribuirGaleriaNueva(
  fotos,
  altoDisponible,
  anchoDisponible,
  inicioX = MARGEN_IZQUIERDO,
  inicioY = 151
) {
  const paginas = [[]];
  const limiteDerecho = ANCHO_PAGINA - MARGEN_DERECHO;
  const limiteInferior = inicioY + altoDisponible;
  const anchoUtil = limiteDerecho - inicioX;

  let pagina = 0;
  let filas = [];
  let filaActual = crearFila();

  function crearFila() {
    return { fotos: [], ancho: 0, x: inicioX };
  }

  function nuevaFila() {
    if (filaActual.fotos.length) filas.push(filaActual);
    filaActual = crearFila();
  }

  function nuevaPagina() {
    pagina++;
    paginas[pagina] = [];
    filas = [];
    filaActual = crearFila();
  }

  function puedeAnadir(orientacion, ancho) {
    const anteriores = filaActual.fotos;
    const verticales = anteriores.filter(p => p.orientacion === "V").length;
    const horizontales = anteriores.filter(p => p.orientacion === "H").length;

    let permitido = anteriores.length === 0;

    if (orientacion === "V" && horizontales === 0 && verticales < 3) {
      permitido = true;
    }

    if (orientacion === "H" && verticales === 0 && horizontales < 2) {
      permitido = true;
    }

    if (
      anteriores.length === 1 &&
      ((orientacion === "V" && horizontales === 1) ||
       (orientacion === "H" && verticales === 1))
    ) {
      permitido = true;
    }

    const anchoTotal = filaActual.ancho === 0
      ? ancho
      : filaActual.ancho + SEPARACION + ancho;

    return permitido && anchoTotal <= anchoUtil;
  }

  // Localiza la fotografía inmediatamente superior en la misma
  // zona horizontal. No utiliza el borde global de la fila.
  function buscarFotoSuperior(x, w, posiciones) {
    const centro = x + w / 2;
    const derecha = x + w;
    const candidatas = [];

    for (const anterior of posiciones) {
      const solapamiento =
        Math.min(derecha, anterior.x + anterior.w) -
        Math.max(x, anterior.x);

      if (solapamiento <= 0) continue;

      candidatas.push({
        foto: anterior,
        contieneCentro:
          centro >= anterior.x &&
          centro <= anterior.x + anterior.w,
        solapamiento
      });
    }

    if (!candidatas.length) return null;

    const centrales = candidatas.filter(c => c.contieneCentro);
    const grupo = centrales.length ? centrales : candidatas;

    grupo.sort((a, b) => {
      if (!centrales.length && b.solapamiento !== a.solapamiento) {
        return b.solapamiento - a.solapamiento;
      }

      return (b.foto.y + b.foto.h) - (a.foto.y + a.foto.h);
    });

    return grupo[0].foto;
  }

  function calcularY(x, w, posiciones) {
    const superior = buscarFotoSuperior(x, w, posiciones);

    return superior
      ? superior.y + superior.h + SEPARACION
      : inicioY;
  }

  // Zona protegida del Índice.
  const zonaIndice = {
    x: MARGEN_IZQUIERDO,
    y: inicioY + (VERTICAL.h * 3) + (SEPARACION * 2),
    w: VERTICAL.w,
    h: HORIZONTAL.h
  };

  let fotosDerechaIndice = [];

  function invadeIndice(x, y, w, h) {
    return x < zonaIndice.x + zonaIndice.w &&
      x + w > zonaIndice.x &&
      y < zonaIndice.y + zonaIndice.h &&
      y + h > zonaIndice.y;
  }

  function colisionConFoto(x, y, w, h, posiciones) {
    return posiciones.some(p =>
      x < p.x + p.w + SEPARACION &&
      x + w + SEPARACION > p.x &&
      y < p.y + p.h + SEPARACION &&
      y + h + SEPARACION > p.y
    );
  }

  function cabeDerechaIndice(x, y, tamano) {
    return x >= zonaIndice.x + zonaIndice.w + SEPARACION &&
      x + tamano.w <= limiteDerecho &&
      y + tamano.h <= limiteInferior &&
      !colisionConFoto(x, y, tamano.w, tamano.h, paginas[pagina]);
  }

  for (const foto of fotos) {
    const tamano = tamanoFoto(foto);

    if (!puedeAnadir(tamano.orientacion, tamano.w)) {
      nuevaFila();
    }

    let x;
    let y;
    let colocadaDerechaIndice = false;

    if (fotosDerechaIndice.length) {
      const anteriorIndice = fotosDerechaIndice[fotosDerechaIndice.length - 1];

      // A la derecha del Índice solo se admite:
      // una horizontal, o dos verticales.
      const segundaVertical =
        fotosDerechaIndice.length === 1 &&
        anteriorIndice.orientacion === "V" &&
        tamano.orientacion === "V";

      if (segundaVertical) {
        x = anteriorIndice.x + anteriorIndice.w + SEPARACION;
        y = calcularY(x, tamano.w, paginas[pagina]);

        if (cabeDerechaIndice(x, y, tamano)) {
          colocadaDerechaIndice = true;
        } else {
          nuevaPagina();
          fotosDerechaIndice = [];
          x = inicioX;
          y = inicioY;
        }
      } else {
        nuevaPagina();
        fotosDerechaIndice = [];
        x = inicioX;
        y = inicioY;
      }
    } else {
      x = filaActual.x;
      y = calcularY(x, tamano.w, paginas[pagina]);

      if (invadeIndice(x, y, tamano.w, tamano.h)) {
        nuevaFila();

        x = zonaIndice.x + zonaIndice.w + SEPARACION;
        y = calcularY(x, tamano.w, paginas[pagina]);

        if (cabeDerechaIndice(x, y, tamano)) {
          colocadaDerechaIndice = true;
        } else {
          nuevaPagina();
          fotosDerechaIndice = [];
          x = inicioX;
          y = inicioY;
        }
      } else if (y + tamano.h > limiteInferior) {
        nuevaPagina();
        fotosDerechaIndice = [];
        x = inicioX;
        y = inicioY;
      }
    }

    const posicion = {
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      w: tamano.w,
      h: tamano.h,
      orientacion: tamano.orientacion,
      foto
    };

    if (colocadaDerechaIndice) {
      fotosDerechaIndice.push(posicion);
    }

    paginas[pagina].push(posicion);
    filaActual.fotos.push(posicion);

    filaActual.ancho = filaActual.ancho === 0
      ? tamano.w
      : filaActual.ancho + SEPARACION + tamano.w;

    filaActual.x = x + tamano.w + SEPARACION;

    if (foto.entrada) {
      foto.entrada.galeriaPosicion = {
        x: posicion.x,
        y: posicion.y,
        w: posicion.w,
        h: posicion.h,
        pagina
      };

      foto._galeriaPosicionNueva = true;
    }

    console.log("[GALERIA_POSICION_REAL]", JSON.stringify({
      orden: foto.orden,
      orientacion: posicion.orientacion,
      pagina,
      x: posicion.x,
      y: posicion.y,
      w: posicion.w,
      h: posicion.h
    }));
  }

  return paginas;
}
