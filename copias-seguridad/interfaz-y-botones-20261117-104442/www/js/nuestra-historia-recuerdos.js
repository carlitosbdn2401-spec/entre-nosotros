(function () {
  'use strict';

  const DB_NAME = 'entre-nosotros-historia';
  const STORE = 'recuerdos';
  const DB_VERSION = 1;
  const MARCO_V = '/assets/nuestra-historia/Mv1.png';
  const MARCO_H = '/assets/nuestra-historia/Mh1.png';

  const estilos = `
    .nh-recuerdos {
      margin-top: 18px;
      padding: 15px;
      border: 1px solid #80613f;
      border-radius: 14px;
      background: #180b12;
      color: #f8e9df;
    }
    .nh-recuerdos h4 {
      margin: 0 0 12px;
      color: #F7D9A5;
      font-size: 29px;
      font-weight: normal;
    }
    .nh-recuerdos textarea {
      display: block;
      width: 100%;
      min-height: 110px;
      box-sizing: border-box;
      padding: 12px;
      border: 1px solid #80613f;
      border-radius: 10px;
      background: #10090d;
      color: #f8e9df;
      font: inherit;
      font-size: 23px;
      resize: vertical;
    }
    .nh-recuerdos button,
    .nh-recuerdos .nh-subir {
      display: inline-block;
      margin: 10px 5px 5px 0;
      padding: 9px 15px;
      border: 1px solid #F7D9A5;
      border-radius: 9px;
      background: #681b32;
      color: #fff0df;
      font: inherit;
      font-size: 22px;
      cursor: pointer;
    }
    .nh-recuerdos .nh-estado {
      min-height: 22px;
      margin-top: 7px;
      color: #F7D9A5;
      font-size: 19px;
    }
    .nh-galeria {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
      gap: 12px;
      margin-top: 15px;
    }
    .nh-foto {
      position: relative;
      min-width: 0;
      padding-bottom: 34px;
      box-sizing: border-box;
      overflow: hidden;
      border-radius: 8px;
      background: transparent;
    }
    .nh-foto-imagen {
      padding: 0;
      position: relative;
      width: 100%;
      height: 190px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .nh-foto-contenido {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .nh-foto-contenido img.nh-imagen,
    .nh-foto-contenido img.nh-marco {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 102%;
      object-fit: cover;
    }
    .nh-foto-contenido img.nh-marco {
      pointer-events: none;
      right: auto;
      bottom: auto;
    }
    .nh-foto-contenido img.nh-imagen {
      object-fit: cover;
      right: auto;
      bottom: auto;
    }

.nh-foto-contenido.vertical img.nh-imagen {
  left: 0% !important;
  top: 0% !important;
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  object-position: center center !important;
}

.nh-foto-contenido.horizontal .nh-foto-ventana {
  position: absolute;
  overflow: hidden;
  left: 0%;
  top: 0%;
  width: 100%;
  height: 102%;
}
.nh-foto-contenido.horizontal .nh-foto-ventana img.nh-imagen {
  position: absolute !important;
  left: 0 !important;
  top: -1.5% !important;
  right: auto !important;
  bottom: auto !important;
  width: 100% !important;
  height: 100% !important;
  object-fit: contain !important;
  object-position: center center !important;
}

    .nh-foto-contenido.vertical img.nh-marco {
      width: 100%;
      height: 102%;
      left: 0;
      top: -1%;
    }
    .nh-foto-contenido.horizontal img.nh-marco {
      width: 100%;
      height: 102%;
      left: 0;
      top: -1%;
      object-fit: fill;
    }

    .nh-foto button {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      position: absolute;
      right: 6px;
      bottom: 6px;
      z-index: 2;
      margin: 0;
      padding: 0;
      border: 1px solid #10090d;
      border-radius: 50%;
      background: #c52c4b;
      color: #10090d;
      font-size: 21px;
      line-height: 1;
    }
    .nh-subir input {
      display: none;
    }
    .nh-recuerdos button:disabled {
      opacity: .5;
      cursor: wait;
    }
  `;

  function abrirDB() {
    return new Promise((resolve, reject) => {
      const solicitud = indexedDB.open(DB_NAME, DB_VERSION);
      solicitud.onupgradeneeded = () => {
        const db = solicitud.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      solicitud.onsuccess = () => resolve(solicitud.result);
      solicitud.onerror = () => reject(solicitud.error);
    });
  }

  async function obtener(id) {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(id);
      req.onsuccess = () => resolve(req.result || {
        id, texto: '', fotos: []
      });
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  }

  async function guardar(datos) {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(datos);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }


  function crearInterfaz(seccion, indice) {
    const numero = String(indice + 1).padStart(2, '0');
    const id = 'nh-etapa-' + numero;
    const contenedor = seccion.querySelector('.nuestra-historia-container');

    let panel = contenedor.querySelector('#' + id);
    if (panel) return panel;

    panel = document.createElement('div');
    panel.id = id;
    panel.className = 'nh-detalle-etapa';
    panel.hidden = true;

    panel.innerHTML = `
      <button type="button" class="nh-volver-etapas">
        Volver a las cinco etapas
      </button>
      <div class="nh-recuerdos">
        <h4>Recuerdo ${numero}</h4>
        <textarea class="nh-experiencia-textarea"
          aria-label="Mi experiencia en el recuerdo ${numero}"
          placeholder="Escribe cómo viviste este momento..."></textarea>
        <div class="nh-botones-recuerdo">
          <button type="button" class="nh-btn-textura nh-btn-guardar">
            Guardar mi recuerdo
          </button>
          <button type="button" class="nh-btn-textura nh-btn-anadir">
            Añadir fotografías
          </button>
          <input class="nh-entrada-fotos" type="file"
            accept="image/*" multiple hidden>
        </div>
        <div class="nh-estado" role="status" aria-live="polite"></div>
        <div class="nh-galeria"></div>
      </div>
    `;

    contenedor.appendChild(panel);

    const textarea = panel.querySelector('textarea');
    const botonGuardar = panel.querySelector('.nh-btn-guardar');
    const botonAnadir = panel.querySelector('.nh-btn-anadir');
    const entrada = panel.querySelector('.nh-entrada-fotos');
    const estado = panel.querySelector('.nh-estado');
    const galeria = panel.querySelector('.nh-galeria');
    const botonVolver = panel.querySelector('.nh-volver-etapas');

    let datos = { id, texto: '', fotos: [] };
    let urls = [];

    function mostrarEstado(mensaje) {
      estado.textContent = mensaje;
    }

    function pintarFotos() {
      urls.forEach(url => URL.revokeObjectURL(url));
      urls = [];
      galeria.replaceChildren();

      datos.fotos.forEach((foto, posicion) => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'nh-foto';

        const zonaImagen = document.createElement('div');
        zonaImagen.className = 'nh-foto-imagen';

        const contenido = document.createElement('div');
        const vertical = foto.orientacion === 'vertical';
        contenido.className = 'nh-foto-contenido ' +
          (vertical ? 'vertical' : 'horizontal');

        const ventana = document.createElement('div');
        ventana.className = 'nh-foto-ventana';

        const imagen = document.createElement('img');
        imagen.className = 'nh-imagen';
        imagen.alt = 'Fotografía del recuerdo';
        const url = URL.createObjectURL(foto.blob);
        urls.push(url);
        imagen.src = url;

        const marco = document.createElement('img');
        marco.className = 'nh-marco';
        marco.src = vertical ? MARCO_V : MARCO_H;
        marco.alt = '';
        marco.setAttribute('aria-hidden', 'true');

        ventana.appendChild(imagen);
        contenido.append(ventana, marco);
        zonaImagen.appendChild(contenido);

        const eliminar = document.createElement('button');
        eliminar.type = 'button';
        eliminar.className = 'nh-eliminar-foto';
        eliminar.textContent = '×';
        eliminar.setAttribute('aria-label', 'Eliminar fotografía');
        eliminar.addEventListener('click', async () => {
          datos.fotos.splice(posicion, 1);
          try {
            await guardar(datos);
            pintarFotos();
            mostrarEstado('Fotografía eliminada.');
          } catch (_) {
            mostrarEstado('No se pudo eliminar la fotografía.');
          }
        });

        tarjeta.append(zonaImagen, eliminar);
        galeria.appendChild(tarjeta);

        const ajustarContenido = () => {
          const anchoDisponible = zonaImagen.clientWidth;
          const altoDisponible = zonaImagen.clientHeight;
          if (!anchoDisponible || !altoDisponible) return;

          const proporcion = vertical ? (896 / 1174) : (1716 / 917);
          let ancho = anchoDisponible;
          let alto = ancho / proporcion;

          if (alto > altoDisponible) {
            alto = altoDisponible;
            ancho = alto * proporcion;
          }

          contenido.style.width = ancho + 'px';
          contenido.style.height = alto + 'px';
        };

        marco.addEventListener('load', ajustarContenido);
        imagen.addEventListener('load', ajustarContenido);
        requestAnimationFrame(ajustarContenido);
      });
    }

    botonGuardar.addEventListener('click', async () => {
      botonGuardar.disabled = true;
      try {
        datos.texto = textarea.value;
        await guardar(datos);
        mostrarEstado('Recuerdo guardado en este móvil.');
      } catch (_) {
        mostrarEstado('No se pudo guardar el recuerdo.');
      } finally {
        botonGuardar.disabled = false;
      }
    });

    botonAnadir.addEventListener('click', () => entrada.click());

    entrada.addEventListener('change', async () => {
      const archivos = Array.from(entrada.files || [])
        .filter(archivo => archivo.type.startsWith('image/'));

      if (!archivos.length) return;

      botonAnadir.disabled = true;
      mostrarEstado('Preparando fotografías...');

      try {
        for (const archivo of archivos) {
          const dimensiones = await new Promise((resolve, reject) => {
            const imagen = new Image();
            const url = URL.createObjectURL(archivo);

            imagen.onload = () => {
              resolve({
                ancho: imagen.naturalWidth,
                alto: imagen.naturalHeight
              });
              URL.revokeObjectURL(url);
            };

            imagen.onerror = () => {
              URL.revokeObjectURL(url);
              reject(new Error('Imagen no válida'));
            };

            imagen.src = url;
          });

          datos.fotos.push({
            blob: archivo,
            orientacion: dimensiones.alto >= dimensiones.ancho
              ? 'vertical' : 'horizontal'
          });
        }

        await guardar(datos);
        pintarFotos();
        mostrarEstado('Fotografías guardadas con sus marcos.');
      } catch (_) {
        mostrarEstado('No se pudieron guardar todas las fotografías.');
      } finally {
        botonAnadir.disabled = false;
        entrada.value = '';
      }
    });

    botonVolver.addEventListener('click', () => {
      panel.hidden = true;
      contenedor.classList.remove('nh-detalle-activo');
    });

    obtener(id).then(resultado => {
      datos = {
        id,
        texto: resultado.texto || '',
        fotos: Array.isArray(resultado.fotos) ? resultado.fotos : []
      };
      textarea.value = datos.texto;
      pintarFotos();
    }).catch(() => {
      mostrarEstado('No se pudo abrir el almacenamiento local.');
    });

    return panel;
  }

  function abrirEtapa(seccion, indice) {
    const contenedor = seccion.querySelector('.nuestra-historia-container');
    const panel = crearInterfaz(seccion, indice);

    contenedor.classList.add('nh-detalle-activo');
    panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function iniciar() {
    const seccion = document.querySelector(
      '.nuestra-historia[data-vista="nuestra-historia"]'
    );
    if (!seccion) return;

    if (!document.getElementById('nh-estilos-recuerdos')) {
      const estilo = document.createElement('style');
      estilo.id = 'nh-estilos-recuerdos';
      estilo.textContent = estilos + `
        .nh-detalle-activo > .nh-historia,
        .nh-detalle-activo > .nh-marco-principal,
        .nh-detalle-activo > .nh-tarjetas-nuevas,
        .nh-detalle-activo > .nh-boton-final,
        .nh-detalle-activo > .nh-frase-final {
          display: none !important;
        }
        .nh-detalle-etapa {
          width: 94%;
          max-width: 720px;
          margin: 20px auto;
          padding: 15px;
          box-sizing: border-box;
          color: #f8e9df;
          font-family: 'Great Vibes', cursive;
        }
        .nh-detalle-etapa[hidden] {
          display: none !important;
        }
        .nh-detalle-activo > .nh-detalle-etapa:not([hidden]) {
          display: block !important;
        }
        .nh-volver-etapas {
          display: block;
          margin: 0 auto 18px;
          padding: 10px 20px;
          border: 1px solid #F7D9A5;
          border-radius: 10px;
          background: #681b32;
          color: #F7D9A5;
          font: 22px 'Great Vibes', cursive;
        }
        .nh-detalle-etapa .nh-recuerdos {
          margin-top: 0;
        }
        .nh-detalle-etapa .nh-recuerdos h4 {
          text-align: center;
          font-family: 'Great Vibes', cursive;
        }
        .nh-detalle-etapa .nh-experiencia-textarea {
          min-height: 130px;
          height: auto;
          font-family: 'Great Vibes', cursive;
          font-size: 23px;
        }
        .nh-botones-recuerdo {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-top: 12px;
        }
        .nh-detalle-etapa .nh-btn-textura {
          min-height: 48px;
          height: 48px;
          font-size: 19px;
        }
        .nh-detalle-etapa .nh-foto-imagen {
          height: 190px;
        }
        .nh-detalle-etapa .nh-eliminar-foto {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          position: absolute;
          right: 6px;
          bottom: 6px;
          z-index: 3;
          margin: 0;
          padding: 0;
          border: 1px solid #10090d;
          border-radius: 50%;
          background: #c52c4b;
          color: #10090d;
          font-size: 21px;
        }
        .nh-tarjetas-nuevas img {
          cursor: pointer !important;
          pointer-events: auto !important;
        }
        @media(max-width:380px) {
          .nh-botones-recuerdo {
            grid-template-columns: 1fr;
          }
        }
      `;
      document.head.appendChild(estilo);
    }

    const tarjetas = Array.from(
      seccion.querySelectorAll('.nh-tarjetas-nuevas img')
    ).slice(0, 5);

    tarjetas.forEach((tarjeta, indice) => {
      tarjeta.setAttribute('role', 'button');
      tarjeta.setAttribute('tabindex', '0');
      tarjeta.setAttribute(
        'aria-label',
        'Abrir recuerdo de la etapa ' + String(indice + 1).padStart(2, '0')
      );

      tarjeta.addEventListener('click', () => {
        abrirEtapa(seccion, indice);
      });

      tarjeta.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          abrirEtapa(seccion, indice);
        }
      });
    });

    console.log('Nuestra Historia: cinco etapas activadas.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
