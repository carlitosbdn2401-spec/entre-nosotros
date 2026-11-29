
/*
 * GALERÍA: DISTRIBUCIÓN POR FILAS CON LÍMITES DE COMPOSICIÓN.
 * Máximo 2 horizontales, 3 verticales o 1 de cada orientación.
 * Las posiciones guardadas nunca se modifican.
 */

const ANCHO_PAGINA = 688;
const MARGEN_DERECHO = 27;
const SEPARACION = 4;

const HORIZONTAL = Object.freeze({ w: 164.51, h: 118.82 });
const VERTICAL = Object.freeze({ w: 107.33, h: 152.87 });

function tamanoFoto(foto) {
  return Number(foto.anchoOriginal) >= Number(foto.altoOriginal)
    ? HORIZONTAL
    : VERTICAL;
}

function esHorizontal(foto) {
  return Number(foto.anchoOriginal) >= Number(foto.altoOriginal);
}

function posicionGuardada(foto) {
  return foto.galeriaPosicion || foto.entrada?.galeriaPosicion || null;
}

function numeroPagina(posicion) {
  const n = Number(posicion.pagina);
  return Number.isInteger(n) && n >= 0 ? n : 0;
}

function crearFila(y, reservarIndice = false) {
  return {
    y,
    derecha: reservarIndice ? 195.51 : 27,
    reservarIndice,
    inferior: y,
    horizontales: 0,
    verticales: 0,
    tipoInicial: null,
    elementos: []
  };
}

function puedeEntrar(fila, horizontal) {
  if (!fila.tipoInicial) return true;

  // Última fila con índice reservado:
  // solo 1 horizontal o 2 verticales, sin mezclar.
  if (fila.reservarIndice) {
    if (horizontal) return fila.horizontales === 0 && fila.verticales === 0;
    return fila.horizontales === 0 && fila.verticales < 2;
  }

  // Una fila mixta de una horizontal y una vertical queda completa.
  if (fila.horizontales > 0 && fila.verticales > 0) return false;

  if (fila.tipoInicial === 'H') {
    if (horizontal) return fila.horizontales < 2 && fila.verticales === 0;
    return fila.horizontales === 1 && fila.verticales === 0;
  }

  if (fila.tipoInicial === 'V') {
    if (!horizontal) return fila.verticales < 3 && fila.horizontales === 0;
    return fila.verticales === 1 && fila.horizontales === 0;
  }

  return false;
}

function registrarEnFila(fila, posicion, horizontal) {
  if (!fila.tipoInicial) {
    fila.tipoInicial = horizontal ? 'H' : 'V';
  }

  if (horizontal) fila.horizontales++;
  else fila.verticales++;

  fila.elementos.push(posicion);
  fila.derecha = Math.max(fila.derecha, posicion.x + posicion.w + SEPARACION);
  fila.inferior = Math.max(fila.inferior, posicion.y + posicion.h);
}

export function distribuirGaleriaNueva(
  fotos,
  altoDisponible,
  anchoDisponible,
  inicioX = 27,
  inicioY = 151
) {
  const paginas = [];
  const filasPorPagina = [];

  function asegurarPagina(indice) {
    while (paginas.length <= indice) {
      paginas.push([]);
      filasPorPagina.push([]);
    }
  }

  // Recuperar las posiciones anteriores sin cambiarlas.
  let ultimaPagina = 0;

  for (const foto of fotos) {
    const guardada = posicionGuardada(foto);
    if (!guardada) continue;

    const pagina = numeroPagina(guardada);
    asegurarPagina(pagina);
    ultimaPagina = Math.max(ultimaPagina, pagina);

    const posicion = {
      x: Number(guardada.x),
      y: Number(guardada.y),
      w: Number(guardada.w),
      h: Number(guardada.h),
      foto
    };

    paginas[pagina].push(posicion);

    let fila = filasPorPagina[pagina].find(
      f => Math.abs(f.y - posicion.y) < 1
    );

    if (!fila) {
      fila = crearFila(posicion.y);
      filasPorPagina[pagina].push(fila);
    }

    registrarEnFila(fila, posicion, esHorizontal(foto));
  }

  // Ordenar las filas recuperadas de arriba abajo.
  for (const filas of filasPorPagina) {
    filas.sort((a, b) => a.y - b.y);
  }

  // Incorporar nuevas fotos en orden de subida.
  for (const foto of fotos) {
    if (posicionGuardada(foto)) continue;

    const tamano = tamanoFoto(foto);
    const horizontal = esHorizontal(foto);
    let pagina = ultimaPagina;

    asegurarPagina(pagina);

    let filas = filasPorPagina[pagina];
    let fila = filas.length ? filas[filas.length - 1] : null;

    let puedeUsarFila = fila && puedeEntrar(fila, horizontal);

    if (puedeUsarFila) {
      const x = fila.derecha;
      puedeUsarFila =
        x + tamano.w <= ANCHO_PAGINA - MARGEN_DERECHO + 0.001 &&
        fila.y + tamano.h <= inicioY + altoDisponible + 0.001;
    }

    if (!puedeUsarFila) {
      const y = fila
        ? fila.inferior + SEPARACION
        : inicioY;

      if (y + tamano.h > inicioY + altoDisponible + 0.001) {
        pagina++;
        asegurarPagina(pagina);
        filas = filasPorPagina[pagina];
        fila = null;
      } else {
        fila = null;
      }

      if (!fila) {
        const nuevaY = filas.length
          ? Math.max(inicioY, filas[filas.length - 1].inferior + SEPARACION)
          : inicioY;

        if (nuevaY + tamano.h > inicioY + altoDisponible + 0.001) {
          throw new Error("La fotografía no cabe en la nueva página.");
        }

        const finalPagina = inicioY + altoDisponible;
        const reservarIndice =
          nuevaY + tamano.h + SEPARACION + tamano.h >
          finalPagina + 0.001;

        fila = crearFila(nuevaY, reservarIndice);
        filas.push(fila);
      }
    }

    const x = fila.elementos.length
      ? fila.derecha
      : (fila.reservarIndice
          ? (horizontal ? 195.51 : 139)
          : inicioX);

    if (x + tamano.w > ANCHO_PAGINA - MARGEN_DERECHO + 0.001) {
      throw new Error("La fotografía supera el margen derecho.");
    }

    const posicion = {
      x: Number(x.toFixed(2)),
      y: Number(fila.y.toFixed(2)),
      w: tamano.w,
      h: tamano.h,
      foto
    };

    paginas[pagina].push(posicion);
    registrarEnFila(fila, posicion, horizontal);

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

    console.log(
      "[GALERIA_POSICION_REAL]",
      JSON.stringify({
        orden: foto.orden,
        pagina,
        x: posicion.x,
        y: posicion.y,
        w: posicion.w,
        h: posicion.h
      })
    );

    ultimaPagina = pagina;
  }

  return paginas;
}
