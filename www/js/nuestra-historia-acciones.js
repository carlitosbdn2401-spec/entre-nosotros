(() => {
  'use strict';

  const DB = 'entre-nosotros-historia';
  const STORE = 'recuerdos';
  const VERSION = 1;

  function normalizarTextoRecuerdo(texto) {
    return String(texto ?? '')
      .replace(/\\r\\n|\\n|\\r/g, '\n')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .trim();
  }

  function claveTextoRecuerdo(texto) {
    return normalizarTextoRecuerdo(texto)
      .replace(/\s+/g, ' ')
      .toLocaleLowerCase('es');
  }

  function normalizarDatosRecuerdos(datos) {
    let cambiado = false;
    const originales = Array.isArray(datos.memorias) ? datos.memorias : [];
    const unicas = [];
    const claves = new Set();

    for (const original of originales) {
      const texto = normalizarTextoRecuerdo(original);
      if (!texto) {
        cambiado = true;
        continue;
      }

      const clave = claveTextoRecuerdo(texto);
      if (claves.has(clave)) {
        cambiado = true;
        continue;
      }

      claves.add(clave);
      unicas.push(texto);
      if (texto !== original) cambiado = true;
    }

    datos.memorias = unicas;

    const textoActual = normalizarTextoRecuerdo(datos.texto);
    if (textoActual !== (datos.texto || '')) {
      datos.texto = textoActual;
      cambiado = true;
    }

    return cambiado;
  }

  const MARCO_V = '/assets/nuestra-historia/Mv1.webp';
  const MARCO_H = '/assets/nuestra-historia/Mh1.webp';

  const abrirDB = () => new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  async function obtener(indice) {
    const id = `nh-etapa-${String(indice + 1).padStart(2, '0')}`;
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(id);
      req.onsuccess = () => {
        const d = req.result || { id, texto: '', fotos: [] };
        d.fotos = Array.isArray(d.fotos) ? d.fotos : [];
        d.memorias = Array.isArray(d.memorias)
          ? d.memorias : (d.texto ? [d.texto] : []);
        resolve(d);
      };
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

  const seccion = () => document.querySelector(
    '.nuestra-historia[data-vista="nuestra-historia"]'
  );

  const contenedor = () => seccion()?.querySelector(
    '.nuestra-historia-container'
  );

  const idTarjeta = i =>
    `nh-etapa-${String(i + 1).padStart(2, '0')}`;

  const estilo = document.createElement('style');
  estilo.id = 'nh-acciones-estilos';
  estilo.textContent = `
    .nh-boton-tarjeta.nh-texto-guardado {
      opacity:1!important;
      visibility:visible!important;
      z-index:80!important;
      display:flex!important;
      box-sizing:border-box!important;
      text-align:center!important;
      padding:2px 5px!important;
      margin:0!important;
      color:#F3E5AB!important;
      -webkit-text-fill-color:#F3E5AB!important;
      white-space:pre-wrap!important;
      overflow-wrap:anywhere!important;
      word-break:normal!important;
      overflow:hidden!important;
      border:0!important;
      border-radius:0!important;
      background:none!important;
      background-image:none!important;
      box-shadow:none!important;
      text-shadow:0 1px 3px #10090d,0 0 4px #10090d!important;
    }

    .nh-boton-tarjeta.nh-escribiendo {
      overflow:visible!important;
      opacity:1!important;
      z-index:80!important;
      display:block!important;
      padding:5px!important;
      background-image:none!important;
      background-color:transparent!important;
      background:none!important;
      border:0!important;
      border-radius:2px!important;
      box-shadow:none!important;
    }
  `;
  document.head.appendChild(estilo);


  const nhEditorEstilo = document.createElement('style');
  nhEditorEstilo.id = 'nh-editor-ajustes-v1';
  nhEditorEstilo.textContent = `
  `;
  document.head.appendChild(nhEditorEstilo);



  const entradas = new Map();
  const archivos = new Map();
  const medidasOriginalesEscritura = new WeakMap();

  function restaurarMedidasEscritura(zona) {
    const medidas = medidasOriginalesEscritura.get(zona);
    if (!medidas) return;

    zona.style.setProperty('transform', medidas.transform[0], medidas.transform[1]);
    zona.style.setProperty('transform-origin', medidas.origen[0], medidas.origen[1]);
    zona.style.setProperty('clip-path', medidas.clipPath[0], medidas.clipPath[1]);

    medidasOriginalesEscritura.delete(zona);
  }

  function obtenerZona(indice, tipo) {
    const selector =
      `.nh-boton-tarjeta[data-card="${indice}"][data-tipo="${tipo}"]`;

    return seccion()?.querySelector(selector) ||
      document.querySelector(selector);
  }

  function mostrarTexto(indice, texto) {
    const zona = obtenerZona(indice, 'escribir');
    if (!zona) return false;

    const textoVisible = normalizarTextoRecuerdo(texto);

    // Una lectura antigua y vacía no debe borrar un recuerdo visible.
    if (!textoVisible && zona.classList.contains('nh-texto-guardado')) {
      return true;
    }

    zona.classList.remove('nh-escribiendo');
    zona.replaceChildren();
    zona.classList.toggle('nh-texto-guardado', !!textoVisible);

    if (!textoVisible) {
      zona.removeAttribute('title');
      zona.removeAttribute('aria-label');
      return true;
    }

    zona.title = textoVisible;
    zona.setAttribute('aria-label', textoVisible);
    zona.textContent = textoVisible;

    zona.style.setProperty('opacity', '1', 'important');
    zona.style.setProperty('visibility', 'visible', 'important');
    zona.style.setProperty('color', '#F3E5AB', 'important');
    zona.style.setProperty('-webkit-text-fill-color', '#F3E5AB', 'important');
    zona.style.setProperty('font-size', '23px', 'important');
    zona.style.setProperty('background', 'transparent', 'important');
    zona.style.setProperty('border', '0', 'important');
    zona.style.setProperty('box-shadow', 'none', 'important');

    requestAnimationFrame(() => {
      if (!zona.isConnected || zona.title !== textoVisible) return;
      if (!zona.clientWidth || !zona.clientHeight) return;

      const caracteres = Array.from(textoVisible);
      let cantidad = caracteres.length;

      while (cantidad > 0) {
        zona.textContent = caracteres.slice(0, cantidad).join('');

        if (
          zona.scrollHeight <= zona.clientHeight + 1 &&
          zona.scrollWidth <= zona.clientWidth + 1
        ) break;

        cantidad--;
      }

      if (cantidad < caracteres.length) {
        while (cantidad > 0) {
          zona.textContent =
            caracteres.slice(0, cantidad).join('').replace(/\\s+$/, '') + '…';

          if (
            zona.scrollHeight <= zona.clientHeight + 1 &&
            zona.scrollWidth <= zona.clientWidth + 1
          ) break;

          cantidad--;
        }

        if (cantidad === 0) zona.textContent = '…';
      }
    });

    return true;
  }

  async function abrirEscritura(indice, boton) {
    const botonZoom = window.NHZoomTarjetas?.abrir(indice, 'escribir');
    const zona = botonZoom || boton || obtenerZona(indice, 'escribir');
    if (!zona) return;
    if (zona.classList.contains('nh-escribiendo')) return;

    const datos = await obtener(indice);

    zona.classList.remove('nh-texto-guardado');
    zona.classList.add('nh-escribiendo');
    zona.replaceChildren();

    const campo = document.createElement('textarea');
    campo.className = 'nh-escritura-campo';
    campo.dataset.card = String(indice);
    campo.placeholder = 'Escribe aquí tu recuerdo...';
    campo.setAttribute('aria-label', `Escribir recuerdo ${indice + 1}`);
    campo.value = '';
    campo.setAttribute('wrap', 'soft');
    campo.setAttribute('rows', '3');

    // El campo ocupa exactamente la zona del botón de escritura del zoom.
    campo.style.setProperty('display', 'block', 'important');
    campo.style.setProperty('box-sizing', 'border-box', 'important');
    campo.style.setProperty('width', '100%', 'important');
    campo.style.setProperty('height', '100%', 'important');
    campo.style.setProperty('min-width', '0', 'important');
    campo.style.setProperty('max-width', '100%', 'important');
    campo.style.setProperty('min-height', '0', 'important');
    campo.style.setProperty('margin', '0', 'important');
    campo.style.setProperty('padding', '4px 8px', 'important');
    campo.style.setProperty('position', 'relative', 'important');
    campo.style.setProperty('z-index', '3', 'important');
    campo.style.setProperty('text-align', 'center', 'important');
    campo.style.setProperty('overflow', 'auto', 'important');
    campo.style.setProperty('font-size', indice <= 4 ? '23px' : '8px', 'important');
    campo.style.setProperty('font-weight', '400', 'important');
    campo.style.setProperty('line-height', '1.4', 'important');

    // Campo de escritura transparente: sin apariencia nativa de cuadro.
    campo.style.setProperty('background-color', 'transparent', 'important');
    campo.style.setProperty('background-image',
      'linear-gradient(135deg,#fff6c7 0%,#f5cf63 12%,#fff6c7 22%,#c89228 36%,#ffe999 48%,#f5cf63 60%,#fff6c7 72%,#c89228 82%,#b57c18 90%,#f7d774 100%)',
      'important');
    campo.style.setProperty('background-clip', 'text', 'important');
    campo.style.setProperty('-webkit-background-clip', 'text', 'important');
    campo.style.setProperty('color', 'transparent', 'important');
    campo.style.setProperty('-webkit-text-fill-color', 'transparent', 'important');
    campo.style.setProperty('-webkit-text-stroke', '0.45px rgba(245,207,99,.95)', 'important');
    campo.style.setProperty('font-family', "'Great Vibes', cursive", 'important');
    campo.style.setProperty('font-weight', '400', 'important');
    campo.style.setProperty('border', '0', 'important');
    campo.style.setProperty('outline', '0', 'important');
    campo.style.setProperty('box-shadow', 'none', 'important');
    campo.style.setProperty('border-radius', '0', 'important');
    campo.style.setProperty('appearance', 'none', 'important');
    campo.style.setProperty('-webkit-appearance', 'none', 'important');
    campo.style.setProperty('resize', 'none', 'important');
    campo.style.setProperty('text-shadow', 'none', 'important');
    campo.style.setProperty('caret-color', '#f5cf63', 'important');

    // Android: texto sólido y visible en las tarjetas 4 y 5.
    if (indice === 3 || indice === 4) {
      campo.style.setProperty('background-image', 'none', 'important');
      campo.style.setProperty('background-clip', 'border-box', 'important');
      campo.style.setProperty('-webkit-background-clip', 'border-box', 'important');
      campo.style.setProperty('color', '#F3E5AB', 'important');
      campo.style.setProperty('-webkit-text-fill-color', '#F3E5AB', 'important');
      campo.style.setProperty('-webkit-text-stroke', '0', 'important');
      campo.style.setProperty('text-shadow', '0 1px 3px #10090d', 'important');
    }

    let placeholderStyle = document.getElementById('nh-placeholder-metalico');
    if (!placeholderStyle) {
      placeholderStyle = document.createElement('style');
      placeholderStyle.id = 'nh-placeholder-metalico';
      placeholderStyle.textContent = `
        .nh-zoom-independiente .nh-escritura-campo[data-card="3"]::placeholder,
        .nh-zoom-independiente .nh-escritura-campo[data-card="4"]::placeholder {
          background-image:none!important;
          background-clip:border-box!important;
          -webkit-background-clip:border-box!important;
          color:#F3E5AB!important;
          -webkit-text-fill-color:#F3E5AB!important;
          -webkit-text-stroke:0!important;
          opacity:1!important;
          text-shadow:0 1px 3px #10090d!important;
        }
        .nh-zoom-independiente .nh-escritura-campo::placeholder {
          font-family:'Great Vibes',cursive!important;
          font-weight:400!important;
          background-image:linear-gradient(135deg,#fff6c7 0%,#f5cf63 12%,#fff6c7 22%,#c89228 36%,#ffe999 48%,#f5cf63 60%,#fff6c7 72%,#c89228 82%,#b57c18 90%,#f7d774 100%)!important;
          -webkit-background-clip:text!important;
          background-clip:text!important;
          color:transparent!important;
          -webkit-text-fill-color:transparent!important;
          opacity:1!important;
          text-shadow:none!important;
        }
      `;
      document.head.appendChild(placeholderStyle);
    }

    campo.addEventListener('click', e => e.stopPropagation());
    campo.addEventListener('pointerdown', e => e.stopPropagation());
    campo.addEventListener('keydown', e => e.stopPropagation());
    zona.appendChild(campo);
    campo.focus();
    campo.setSelectionRange(campo.value.length, campo.value.length);
  }

  async function guardarEscritura(indice) {
    const zona = document.querySelector(
      `.nh-zoom-independiente .nh-boton-tarjeta[data-card="${indice}"][data-tipo="escribir"]`
    ) || obtenerZona(indice, 'escribir');
    const campo = zona?.querySelector('.nh-escritura-campo');
    if (!campo) {
      mostrarEstado(indice, 'Abre primero el cuadrado para escribir.');
      return;
    }

    const texto = campo.value.trim();
    if (!texto) {
      mostrarEstado(indice, 'Escribe tu recuerdo antes de guardarlo.');
      campo.focus();
      return;
    }

    try {
      const datos = await obtener(indice);
      normalizarDatosRecuerdos(datos);

      if (datos.texto && claveTextoRecuerdo(datos.texto) !== claveTextoRecuerdo(texto) &&
          !datos.memorias.some(item =>
            claveTextoRecuerdo(item) === claveTextoRecuerdo(datos.texto)
          )) {
        datos.memorias.push(datos.texto);
      }

      if (!datos.memorias.some(item =>
        claveTextoRecuerdo(item) === claveTextoRecuerdo(texto)
      )) {
        datos.memorias.push(texto);
      }

      datos.texto = texto;
      await guardar(datos);

      restaurarMedidasEscritura(zona);
      window.NHZoomTarjetas?.cerrar();

      for (let tarjeta = 0; tarjeta < 5; tarjeta++) {
        const datosTarjeta = await obtener(tarjeta);
        const ultimoRecuerdo =
          datosTarjeta.texto ||
          datosTarjeta.memorias[datosTarjeta.memorias.length - 1] ||
          '';
        mostrarTexto(tarjeta, ultimoRecuerdo);
      }

      mostrarEstado(indice, 'Recuerdo guardado.');
      window.dispatchEvent(new CustomEvent('nh:tarjeta-guardado', { detail: { card: indice } }));
    } catch (_) {
      mostrarEstado(indice, 'No se pudo guardar el recuerdo.');
    }
  }

  function mostrarEstado(indice, mensaje) {
    const panel = archivos.get(indice);
    const estado = panel?.querySelector('.nh-archivo-estado');
    if (estado) estado.textContent = mensaje;
  }

  async function abrirGaleria(indice) {
    let entrada = entradas.get(indice);
    if (!entrada) {
      entrada = document.createElement('input');
      entrada.type = 'file';
      entrada.accept = 'image/*';
      entrada.multiple = true;
      entrada.hidden = true;
      document.body.appendChild(entrada);
      entradas.set(indice, entrada);

      entrada.addEventListener('change', async () => {
        const archivosSeleccionados = Array.from(entrada.files || [])
          .filter(f => f.type.startsWith('image/'));
        if (!archivosSeleccionados.length) return;

        try {
          const datos = await obtener(indice);
          for (const archivo of archivosSeleccionados) {
            const dimensiones = await new Promise((resolve, reject) => {
              const img = new Image();
              const url = URL.createObjectURL(archivo);
              img.onload = () => {
                resolve({
                  ancho: img.naturalWidth,
                  alto: img.naturalHeight
                });
                URL.revokeObjectURL(url);
              };
              img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error('Imagen no válida'));
              };
              img.src = url;
            });
            datos.fotos.push({
              blob: archivo,
              orientacion: dimensiones.alto >= dimensiones.ancho
                ? 'vertical' : 'horizontal'
            });
          }
          await guardar(datos);
          mostrarEstado(indice, 'Fotografías guardadas.');
        } catch (_) {
          mostrarEstado(indice, 'No se pudieron guardar las fotografías.');
        } finally {
          entrada.value = '';
        }
      });
    }
    entrada.click();
  }


  const NARRATIVAS_ORIGINALES = {"0": "Todo comenzó el 15 de septiembre de 2024, cuando sus caminos se cruzaron a través de la aplicación +40.\n\nElla tenía una foto de perfil en la que solo destacaban sus ojos. Una mirada capaz de llamar la atención sin necesidad de mostrar nada más. Él, por su parte, aparecía junto a una fuente, con una postura un tanto chulilla que seguramente decía mucho de su personalidad. Dos fotografías muy diferentes, dos personas que todavía no imaginaban lo que estaba a punto de comenzar.\n\nEn aquel momento, los dos tenían pareja y ninguno buscaba enamorarse. Su intención era simplemente divertirse, desconectar un poco de la rutina y disfrutar de algo diferente, sin compromisos ni expectativas. Lo último que podían imaginar era que aquel encuentro acabaría cambiando sus vidas.\n\nDesde aquel 15 de septiembre hasta el 4 de octubre no llegaron a verse en persona. Durante esos días, WhatsApp y Telegram se convirtieron en su punto de encuentro. Entre mensajes, conversaciones y ganas de seguir descubriéndose, fueron creando una conexión que iba creciendo poco a poco. Sin darse cuenta, cada conversación hacía que aquel primer encuentro estuviera un poquito más cerca.\n\nHasta que llegó el día de encontrarse cara a cara. El 4 de octubre de 2024, a las 14:30, se vieron por primera vez en la estación de Sants. Había nervios, emoción y muchísimas ganas de abrazarse, besarse y hablar sin pantallas de por medio. Y aquel primer encuentro llegó acompañado de ese primer beso que convirtió la ilusión en algo real.\n\nDespués compartieron una comida en un Burger King, continuaron la tarde entre cervezas, conversaciones y risas, descubriendo lo bien que podían sentirse estando juntos. La complicidad fue creciendo y también llegó su primer encuentro íntimo, otro momento de aquella jornada que ya estaba convirtiéndose en inolvidable.\n\nLo que había comenzado como una búsqueda de diversión, sin intención de ir más allá, empezó a transformarse en algo que ninguno había previsto. Los encuentros dejaron de ser simplemente una aventura, las conversaciones se hicieron cada vez más importantes y los sentimientos fueron ocupando un lugar que al principio ninguno esperaba.\n\nY así, lo que empezó con dos fotografías, una mirada de ojos que cautivaba y una pose algo chulilla junto a una fuente, terminó convirtiéndose en una historia de amor.\n\nPorque ninguno de los dos salió a buscar el amor aquel 15 de septiembre, pero la vida tenía otros planes. Y lo que comenzó como diversión acabó siendo el principio de una historia que todavía siguen escribiendo juntos.", "1": "Después de aquel primer encuentro del 4 de octubre, las ganas de volver a verse fueron creciendo. Comenzaron a quedar cada vez con más frecuencia, y al principio sus encuentros estaban marcados principalmente por la atracción física, el deseo y las ganas de disfrutar el uno del otro. No buscaban grandes promesas ni imaginaban todavía hasta dónde podía llegar aquella historia. Simplemente se dejaban llevar por lo que sentían cuando estaban juntos.\n\nPero, poco a poco, aquella conexión empezó a ocupar un lugar cada vez más importante en sus vidas. Lo que inicialmente parecía una aventura fue despertando sentimientos y haciendo que ambos comenzaran a imaginar algo que hasta entonces parecía demasiado lejano: construir una vida juntos. Ya habían hablado de ello en alguna ocasión, aunque los dos lo veían como un sueño complicado, casi imposible de alcanzar. Ella llevaba 24 años casada y dar un paso así suponía cambiar muchas cosas.\n\nHasta que llegó aquel día que lo cambió todo.\n\nElla se había dejado olvidado el bolso en casa, con el móvil dentro. Su marido lo cogió y encontró unas fotografías de los dos en la cama, desnudos, aunque en ellas no se veía nada. En aquel momento, lo que hasta entonces había permanecido en secreto salió a la luz de una manera inesperada.\n\nÉl se encontraba trabajando en Lyon cuando recibió aquella llamada desde el trabajo de ella. Al otro lado del teléfono estaba ella, llorando, intentando asimilar lo que acababa de suceder. Fue uno de esos momentos que marcan un antes y un después, de esos en los que la vida parece detenerse y obliga a tomar decisiones que hasta entonces parecían imposibles.\n\nAquel episodio hizo que empezaran a hablar mucho más seriamente de su futuro. Lo que antes parecía un sueño lejano comenzó a convertirse en un proyecto real. Pronto llegaron los trámites del divorcio y la búsqueda de un piso donde pudieran empezar su nueva vida juntos. Ya no se trataba solamente de imaginar cómo sería compartir un hogar, sino de empezar a hacer todo lo necesario para conseguirlo.\n\nEl piso en el que ella vivía estaba en venta, y encontrar una vivienda que les permitiera comenzar aquella nueva etapa parecía otro obstáculo más. Sin embargo, la vida les tenía preparada una sorpresa. La persona que compró aquel piso terminó alquilándoselo precisamente a ellos. Una coincidencia que parecía poner las cosas en su sitio y que les permitió convertir aquel lugar en el hogar que tanto necesitaban.\n\nÉl también decidió dar un paso importante. Cambió de trabajo y de ciudad para estar más cerca de ella y dejar atrás tantos viajes y desplazamientos. Mientras llegaba el momento de comenzar a vivir juntos, pasó aproximadamente cuatro meses en una habitación de alquiler. Fueron meses de espera, de cambios y de preparativos, con la ilusión de saber que al final de aquel camino les esperaba algo que ambos deseaban profundamente.\n\nY finalmente llegó el día.\n\nEl día de entrar juntos en su nuevo hogar, de cruzar aquella puerta sabiendo que ya no tenían que imaginar cómo sería compartir una vida, porque por fin estaban a punto de vivirla. Les parecía increíble que aquello que apenas unos meses antes veían tan lejano y difícil se hubiera convertido en realidad.\n\nHabían pasado de unos encuentros que comenzaron sin grandes expectativas a tomar decisiones que cambiarían sus vidas para siempre. Habían dejado atrás una etapa para abrir otra completamente nueva, llena de ilusiones, retos y experiencias por descubrir.\n\nY así, aquella historia que comenzó casi sin buscarla fue encontrando su verdadero camino. Porque a veces la vida no avisa, no espera al momento perfecto ni sigue los planes que uno tenía preparados. Simplemente pone a dos personas frente a una decisión que puede cambiarlo todo.\n\nY ellos decidieron apostar por lo que sentían.\n\nLo que tanto habían imaginado por fin comenzaba. Ya no eran solamente dos personas que deseaban encontrarse; ahora eran dos personas que habían decidido compartir un hogar, un futuro y una vida juntos. ❤️"};


  function recuerdosPortal() {
    let portal = document.getElementById('nh-recuerdos-portal');

    if (!portal) {
      portal = document.createElement('div');
      portal.id = 'nh-recuerdos-portal';
      portal.hidden = true;
      portal.style.cssText = [
        'position:fixed',
        'inset:0',
        'z-index:100000',
        'width:100%',
        'height:100dvh',
        'overflow-y:auto',
        'overflow-x:hidden',
        'background:#310811',
        'overscroll-behavior:contain'
      ].join(';');

      document.body.appendChild(portal);
    }

    return portal;
  }

  function crearArchivo(indice) {
    let panel = archivos.get(indice);
    if (panel) return panel;

    const titulos = [
      'Cuando nos conocimos',
      'Nuestros comienzos',
      'Nuestras aventuras',
      'Nuestra historia continúa',
      'Nuestro futuro'
    ];

    panel = document.createElement('section');
    panel.className = 'nh-archivo-historia';
    panel.hidden = true;

    panel.innerHTML = `
      <header class="nh-archivo-cabecera">
        <div class="nh-archivo-fecha"></div>
        <div class="nh-archivo-acciones">
          <button type="button" class="nh-archivo-volver" aria-label="Volver atrás">
            <img src="/assets/nuestra-historia/V.webp" alt="Volver atrás">
          </button>
          <button type="button" class="nh-archivo-eliminar" aria-label="Eliminar" disabled>
            <img src="/assets/nuestra-historia/E.webp" alt="Eliminar">
          </button>
        </div>
      </header>

      <main class="nh-archivo-contenido">

        <h2 class="nh-archivo-titulo-principal">Nuestra Historia</h2>
        <h3 class="nh-archivo-titulo-tarjeta">${titulos[indice]}</h3>

        <article class="nh-archivo-presentacion" hidden>
          <div class="nh-archivo-narrativa-texto"></div>
        </article>

        <section class="nh-archivo-recuerdos">
          <div class="nh-archivo-lista"></div>
        </section>

        <div class="nh-archivo-estado" role="status"></div>
        <button type="button" class="nh-archivo-volver-mundo"
          aria-label="Volver a nuestro mundo">
          <img src="/assets/nuestra-historia/tarjetas-nuevas/Boton.webp"
            alt="Volver a nuestro mundo">
        </button>
      </main>
    `;

    const fechaActual = new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    }).format(new Date());

    panel.querySelector('.nh-archivo-fecha').textContent =
      fechaActual.charAt(0).toLowerCase() + fechaActual.slice(1);

    const narrativa = NARRATIVAS_ORIGINALES[indice];
    if (narrativa) {
      panel.querySelector('.nh-archivo-presentacion').hidden = false;
      panel.querySelector('.nh-archivo-narrativa-texto').textContent = narrativa;
    }

    panel._nhUrls = [];
    archivos.set(indice, panel);
    recuerdosPortal().appendChild(panel);

    panel.querySelector('.nh-archivo-volver-mundo').addEventListener('click', () => {
      panel.querySelector('.nh-archivo-volver').click();
    });

    panel.querySelector('.nh-archivo-volver').addEventListener('click', () => {
      panel.hidden = true;
      recuerdosPortal().hidden = true;
      document.body.classList.remove('nh-archivo-abierto');
    });

    panel.querySelector('.nh-archivo-eliminar').addEventListener('click', async () => {
      const seleccion = panel._seleccion;
      if (!seleccion) return;

      try {
        const datos = await obtener(indice);

        if (seleccion.tipo === 'foto') {
          datos.fotos.splice(seleccion.indice, 1);
        } else {
          const claveEliminada = claveTextoRecuerdo(seleccion.texto);
          datos.memorias = datos.memorias.filter(
            texto => claveTextoRecuerdo(texto) !== claveEliminada
          );
          if (claveTextoRecuerdo(datos.texto) === claveEliminada) {
            datos.texto = datos.memorias.length
              ? datos.memorias[datos.memorias.length - 1] : '';
          }
        }

        await guardar(datos);
        panel._seleccion = null;
        mostrarTexto(indice, datos.texto, true);
        await pintarArchivo(indice);
        mostrarEstado(indice, 'Elemento eliminado.');
      } catch (error) {
        console.error(error);
        mostrarEstado(indice, 'No se pudo eliminar el elemento.');
      }
    });

    return panel;
  }

  async function pintarArchivo(indice) {
    const panel = crearArchivo(indice);
    const tituloPrincipal = panel.querySelector('.nh-archivo-titulo-principal');
    const tituloTarjeta = panel.querySelector('.nh-archivo-titulo-tarjeta');

    const lista = panel.querySelector('.nh-archivo-lista');
    const botonEliminar = panel.querySelector('.nh-archivo-eliminar');
    const datos = await obtener(indice);

    const acciones = panel.querySelector('.nh-archivo-acciones');

    panel._nhUrls.forEach(url => URL.revokeObjectURL(url));
    panel._nhUrls = [];
    lista.replaceChildren();
    panel._seleccion = null;
    botonEliminar.disabled = true;

    if (normalizarDatosRecuerdos(datos)) {
      await guardar(datos);
    }

    const memorias = datos.memorias
      .map((texto, indiceOriginal) => ({ texto, indiceOriginal }));

    if (datos.texto && !datos.memorias.some(item =>
      claveTextoRecuerdo(item) === claveTextoRecuerdo(datos.texto)
    )) {
      memorias.push({
        texto: datos.texto,
        indiceOriginal: null
      });
    }

    if (!memorias.length && !datos.fotos.length) {
      const vacio = document.createElement('p');
      vacio.className = 'nh-recuerdos-vacio';
      vacio.textContent = 'Todavía no hay recuerdos guardados.';
      lista.appendChild(vacio);
    }

    memorias.forEach(({ texto, indiceOriginal }) => {
      const elemento = document.createElement('article');
      elemento.className = 'nh-recuerdos-tarjeta nh-archivo-memoria';

      const contenido = document.createElement('span');
      contenido.className = 'nh-recuerdo-texto-metalico';
      contenido.textContent = texto;
      elemento.appendChild(contenido);

      elemento.addEventListener('click', () => seleccionar(
        panel, elemento, {
          tipo: 'memoria',
          indice: indiceOriginal,
          texto
        }
      ));
      lista.appendChild(elemento);
    });

    datos.fotos.forEach((foto, posicion) => {
      const tarjeta = document.createElement('article');
      tarjeta.className = 'nh-recuerdos-tarjeta nh-recuerdos-foto';

      const imagen = document.createElement('img');
      imagen.alt = 'Fotografía del recuerdo';

      const url = URL.createObjectURL(foto.blob);
      panel._nhUrls.push(url);
      imagen.src = url;

      tarjeta.appendChild(imagen);
      tarjeta.addEventListener('click', () => seleccionar(
        panel, tarjeta, { tipo: 'foto', indice: posicion }
      ));
      lista.appendChild(tarjeta);
    });

    const foto = lista.querySelector('.nh-recuerdos-foto');
    if (foto && acciones) {
      const anchoFoto = foto.getBoundingClientRect().width;

      const fila = document.createElement('div');
      fila.className = 'nh-recuerdos-foto-fila';
      fila.style.setProperty('display', 'flex', 'important');
      fila.style.setProperty('flex-direction', 'row', 'important');
      fila.style.setProperty('align-items', 'center', 'important');
      fila.style.setProperty('justify-content', 'center', 'important');
      fila.style.setProperty('gap', '12px', 'important');
      fila.style.setProperty('width', '100%', 'important');
      fila.style.setProperty('grid-column', '1 / -1', 'important');

      foto.replaceWith(fila);
      fila.append(foto, acciones);

      foto.style.setProperty('flex', '0 0 ' + anchoFoto + 'px', 'important');
      foto.style.setProperty('width', anchoFoto + 'px', 'important');
      foto.style.setProperty('max-width', 'none', 'important');

      acciones.style.setProperty('position', 'static', 'important');
      acciones.style.setProperty('display', 'flex', 'important');
      acciones.style.setProperty('flex-direction', 'column', 'important');
      acciones.style.setProperty('flex', '0 0 90px', 'important');
      acciones.style.setProperty('width', '90px', 'important');
      acciones.style.setProperty('gap', '18px', 'important');
      acciones.style.setProperty('margin', '0', 'important');

      acciones.querySelectorAll('button').forEach(boton => {
        boton.style.setProperty('width', '90px', 'important');
        boton.style.setProperty('height', 'auto', 'important');
        boton.style.setProperty('padding', '0', 'important');
        boton.style.setProperty('border', '0', 'important');
        boton.style.setProperty('background', 'transparent', 'important');
        boton.style.setProperty('box-shadow', 'none', 'important');
      });
    } else if (acciones) {
      panel.querySelector('.nh-archivo-cabecera').appendChild(acciones);
    }
  }

  function seleccionar(panel, elemento, seleccion) {
    panel.querySelectorAll('.nh-recuerdos-seleccionado')
      .forEach(e => e.classList.remove('nh-recuerdos-seleccionado'));

    elemento.classList.add('nh-recuerdos-seleccionado');
    panel._seleccion = seleccion;
    panel.querySelector('.nh-archivo-eliminar').disabled = false;
  }

  async function abrirArchivo(indice) {
    try {
      const panel = crearArchivo(indice);

      document.querySelectorAll('.nh-archivo-historia').forEach(otro => {
        otro.hidden = true;
      });

      await pintarArchivo(indice);

      recuerdosPortal().hidden = false;
      document.body.classList.add('nh-archivo-abierto');
      panel.hidden = false;
      panel.scrollTop = 0;
      window.scrollTo(0, 0);
    } catch (error) {
      console.error('No se pudo abrir Recuerdos:', error);
      mostrarEstado(indice, 'No se pudo abrir el archivo local.');
    }
  }

  const nhEstilosRecuerdos = document.createElement('style');
  nhEstilosRecuerdos.id = 'nh-recuerdos-interfaz-nueva';
  nhEstilosRecuerdos.textContent = `
    .nuestra-historia-container.nh-detalle-activo > .nh-historia,
    .nuestra-historia-container.nh-detalle-activo > .nh-marco-principal,
    .nuestra-historia-container.nh-detalle-activo > .nh-tarjetas-nuevas,
    .nuestra-historia-container.nh-detalle-activo > .nh-boton-final {
      display: none !important;
    }

    .nh-archivo-historia {
      position: relative;
      box-sizing: border-box;
      width: 100%;
      min-height: 100dvh;
      padding: 22px 15px 48px;
      overflow: visible;
      color: #F7D9A5;
      background-color: #310811 !important;
      background-image: url('/assets/nuestra-historia/Aterciopeladocereza-final.webp') !important;
      background-position: center center !important;
      background-size: cover !important;
      background-repeat: no-repeat !important;
      font-family: Georgia, serif;
    }

    .nh-archivo-historia[hidden],
    .nh-archivo-presentacion[hidden] {
      display: none !important;
    }

    .nh-archivo-cabecera {
      width: 100%;
      max-width: 850px;
      margin: 0 auto 20px;
      text-align: center;
    }

    .nh-archivo-marca h1 {
      margin: 0;
      color: #F7D9A5;
      font-family: 'Quigley', 'Great Vibes', cursive;
      font-size: clamp(43px, 10vw, 68px);
      font-weight: normal;
      line-height: 1.05;
      text-shadow: 0 2px 4px #000b, 0 0 12px #D4AF3755;
    }

    .nh-archivo-subtitulo {
      margin-top: 3px;
      color: #D4AF37;
      font-family: Georgia, serif;
      font-size: clamp(12px, 3.5vw, 17px);
      letter-spacing: 2px;
      text-shadow: 0 2px 3px #000;
    }

    .nh-archivo-fecha {
      margin: 17px 0 12px;
      color: #F3E5AB;
      font-family: Georgia, serif;
      font-size: 14px;
      text-align: center;
      text-shadow: 0 2px 3px #000;
    }

    .nh-archivo-acciones {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      max-width: 620px;
      margin: 0 auto;
    }

    .nh-archivo-acciones button {
      display: block;
      flex: 0 0 90px;
      width: 90px;
      max-width: 90px;
      padding: 0;
      border: 0;
      background: transparent;
      cursor: pointer;
    }

    .nh-archivo-acciones button img {
      display: block;
      width: 100%;
      height: auto;
      object-fit: contain;
    }

    .nh-archivo-acciones button:disabled {
      opacity: .38;
      cursor: default;
    }

    .nh-archivo-contenido {
      width: 100%;
      max-width: 850px;
      margin: 0 auto;
      text-align: center;
    }
.nh-archivo-titulo-principal {
      margin: 8px 0 3px;
      font-family: 'Great Vibes', cursive !important;
      font-size: 44px !important;
      font-weight: normal !important;
      background-image: linear-gradient(
        135deg,
        #fff6c7 0%,
        #f5cf63 12%,
        #fff6c7 22%,
        #c89228 36%,
        #ffe999 48%,
        #f5cf63 60%,
        #fff6c7 72%,
        #c89228 82%,
        #b57c18 90%,
        #f7d774 100%
      ) !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke: .45px rgba(245,207,99,.95) !important;
      text-shadow: 0 1px 3px rgba(181,124,24,.35) !important;
    }

    .nh-archivo-titulo-tarjeta {
      margin: 8px 0 3px;
      font-family: 'Great Vibes', cursive !important;
      font-size: 38px !important;
      font-weight: normal !important;
      background-image: linear-gradient(
        135deg,
        #fff6c7 0%,
        #f5cf63 12%,
        #fff6c7 22%,
        #c89228 36%,
        #ffe999 48%,
        #f5cf63 60%,
        #fff6c7 72%,
        #c89228 82%,
        #b57c18 90%,
        #f7d774 100%
      ) !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke: .45px rgba(245,207,99,.95) !important;
      text-shadow: 0 1px 3px rgba(181,124,24,.35) !important;
    }

    .nh-archivo-presentacion {
      box-sizing: border-box;
      width: 100%;
      margin: 0 auto 24px;
      padding: clamp(17px, 4vw, 30px);
      border: 3px solid #B38F27;
      border-radius: 12px;
      background-color: #211018;
      background-image: url('/assets/nuestra-historia/Fondo.webp');
      background-position: center;
      background-size: 100% 100%;
      background-repeat: no-repeat;
      box-shadow:
        inset 0 0 12px #0009,
        0 5px 13px #000a,
        0 0 0 1px #F3E5AB66;
      text-align: left;
    }

    .nh-archivo-narrativa-texto {
      white-space: pre-line;
      overflow-wrap: anywhere;
      font-family: 'Great Vibes', cursive;
      font-size: clamp(21px, 5vw, 29px);
      line-height: 1.55;
      background: linear-gradient(
        180deg,
        #FFF8D9 0%,
        #D4AF37 16%,
        #F3E5AB 30%,
        #9A7B1C 46%,
        #F7D978 60%,
        #B38F27 76%,
        #FFF1B8 90%,
        #D4AF37 100%
      );
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      -webkit-text-fill-color: transparent;
      text-shadow: none;
    }

    .nh-archivo-recuerdos {
      width: 100%;
      margin: 20px auto 0;
    }

    .nh-archivo-lista {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 14px;
      text-align: left;
    }

    .nh-recuerdos-tarjeta {
      box-sizing: border-box;
      padding: 17px;
      border: 1px solid #B38F27;
      border-radius: 12px;
      background: #211018dd;
      color: #F7D9A5;
      white-space: pre-line;
      line-height: 1.6;
      overflow-wrap: anywhere;
      cursor: pointer;
      box-shadow: 0 4px 12px #0007;
    }

    .nh-recuerdos-tarjeta.nh-recuerdos-seleccionado {
      border: 2px solid #F3E5AB;
      box-shadow: 0 0 15px #D4AF37aa;
    }

    .nh-recuerdos-foto {
      padding: 9px;
      text-align: center;
    }

    .nh-recuerdos-foto img {
      display: block;
      width: 100%;
      max-height: 360px;
      object-fit: contain;
      border-radius: 7px;
    }

    .nh-recuerdos-vacio,
    .nh-archivo-estado {
      padding: 15px;
      color: #F3E5AB;
      text-align: center;
      text-shadow: 0 2px 3px #000;
    }

    @media (max-width: 480px) {
      .nh-archivo-historia {
        padding: 17px 11px 35px;
      }
.nh-archivo-presentacion {
        padding: 15px;
      }
    }
  `;


  nhEstilosRecuerdos.textContent += `
    .nh-archivo-historia {
      background: transparent !important;
      background-image: none !important;
    }

    .nh-recuerdos-foto-fila {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) 90px !important;
      align-items: center !important;
      gap: 12px !important;
      grid-column: 1 / -1 !important;
      width: 100% !important;
      max-width: 850px !important;
      margin: 0 auto 14px !important;
    }

    .nh-recuerdos-foto-fila > .nh-recuerdos-foto {
      position: relative !important;
      width: 100% !important;
      min-width: 0 !important;
      margin: 0 !important;
    }

    .nh-recuerdos-foto-fila > .nh-archivo-acciones {
      position: static !important;
      transform: none !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 18px !important;
      width: 90px !important;
      margin: 0 !important;
    }

    .nh-recuerdos-foto-fila > .nh-archivo-acciones button {
      display: block !important;
      flex: 0 0 90px !important;
      width: 90px !important;
      max-width: 90px !important;
      padding: 0 !important;
      margin: 0 !important;
      border: 0 !important;
      border-image: none !important;
      border-radius: 0 !important;
      outline: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
    }

    .nh-recuerdos-foto-fila > .nh-archivo-acciones button img {
      display: block !important;
      width: 100% !important;
      height: auto !important;
      border: 0 !important;
      box-shadow: none !important;
    }
`;


nhEstilosRecuerdos.textContent += `
  .nh-archivo-historia .nh-archivo-acciones {
    display: none !important;
  }

  .nh-archivo-historia .nh-archivo-titulo-principal {
      margin: 8px 0 3px;
      font-family: 'Great Vibes', cursive !important;
      font-size: 44px !important;
      font-weight: normal !important;
      background-image: linear-gradient(
        135deg,
        #fff6c7 0%,
        #f5cf63 12%,
        #fff6c7 22%,
        #c89228 36%,
        #ffe999 48%,
        #f5cf63 60%,
        #fff6c7 72%,
        #c89228 82%,
        #b57c18 90%,
        #f7d774 100%
      ) !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke: .45px rgba(245,207,99,.95) !important;
      text-shadow: 0 1px 3px rgba(181,124,24,.35) !important;
    }

  .nh-archivo-historia .nh-archivo-titulo-tarjeta {
      margin: 8px 0 3px;
      font-family: 'Great Vibes', cursive !important;
      font-size: 38px !important;
      font-weight: normal !important;
      background-image: linear-gradient(
        135deg,
        #fff6c7 0%,
        #f5cf63 12%,
        #fff6c7 22%,
        #c89228 36%,
        #ffe999 48%,
        #f5cf63 60%,
        #fff6c7 72%,
        #c89228 82%,
        #b57c18 90%,
        #f7d774 100%
      ) !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke: .45px rgba(245,207,99,.95) !important;
      text-shadow: 0 1px 3px rgba(181,124,24,.35) !important;
    }
`;

document.getElementById(nhEstilosRecuerdos.id)?.remove();

  nhEstilosRecuerdos.textContent += `
    #nh-recuerdos-portal {
      background-color: #310811 !important;
      background-image: url('/assets/nuestra-historia/Aterciopeladocereza-final.jpg') !important;
      background-position: center center !important;
      background-size: cover !important;
      background-repeat: no-repeat !important;
      background-attachment: fixed !important;
    }

    #nh-recuerdos-portal .nh-archivo-historia {
      position: relative !important;
      box-sizing: border-box !important;
      width: 100% !important;
      min-height: max(100dvh, 233.28125vw) !important;
      padding: 0 6% 42px !important;
      overflow: visible !important;

      background-color: transparent !important;
      background-image: url('/assets/nuestra-historia/interfaz-recuerdos.jpg') !important;
      background-position: top center !important;
      background-size: 100% auto !important;
      background-repeat: no-repeat !important;
      background-attachment: scroll !important;
    }

    #nh-recuerdos-portal .nh-archivo-cabecera {
      position: absolute !important;
      inset: 0 !important;
      width: 100% !important;
      height: 100% !important;
      max-width: none !important;
      margin: 0 !important;
      pointer-events: none !important;
    }

    #nh-recuerdos-portal .nh-archivo-fecha {
      position: absolute !important;
      top: calc(28vw + 80px) !important;
      left: 10% !important;
      width: 80% !important;
      margin: 0 !important;
      font-family: 'Great Vibes', cursive !important;
      font-size: clamp(22px, 6vw, 30px) !important;
      font-weight: normal !important;
      line-height: 1.2 !important;
      text-align: center !important;
      background: linear-gradient(135deg,
        #fff6c7 0%, #f5cf63 12%, #fff6c7 22%,
        #c89228 36%, #ffe999 48%, #fff6c6 55%,
        #b57c18 68%, #f5cf63 82%, #b57c18 90%,
        #f7d774 100%) !important;
      background-size: 1em 100% !important;
      background-repeat: repeat !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke: .45px rgba(245,207,99,.95) !important;
      text-shadow: 0 1px 3px rgba(181,124,24,.35) !important;
    }

    #nh-recuerdos-portal .nh-archivo-acciones {
      display: block !important;
      position: absolute !important;
      inset: 0 !important;
      width: 100% !important;
      max-width: none !important;
      margin: 0 !important;
      pointer-events: none !important;
    }

    #nh-recuerdos-portal .nh-archivo-acciones button {
      position: absolute !important;
      top: calc(35vw + 120px) !important;
      width: 20% !important;
      height: 18vw !important;
      max-width: none !important;
      padding: 0 !important;
      border: 0 !important;
      background: transparent !important;
      opacity: 0 !important;
      pointer-events: auto !important;
    }

    #nh-recuerdos-portal .nh-archivo-volver {
      left: 5% !important;
    }

    #nh-recuerdos-portal .nh-archivo-eliminar {
      right: 5% !important;
    }

    #nh-recuerdos-portal .nh-archivo-volver,
    #nh-recuerdos-portal .nh-archivo-eliminar {
      opacity: 1 !important;
      background: transparent !important;
      border: 0 !important;
      border-radius: 0 !important;
      z-index: 20 !important;
    }

    #nh-recuerdos-portal .nh-archivo-acciones img {
      display: block !important;
      width: 100% !important;
      height: 100% !important;
      object-fit: contain !important;
      pointer-events: none !important;
    }

    #nh-recuerdos-portal .nh-archivo-contenido {
      position: relative !important;
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      margin: 0 auto !important;
      padding-top: 131.8vw !important;
      text-align: center !important;
    }

    #nh-recuerdos-portal .nh-archivo-titulo-principal {
      display: none !important;
    }

    #nh-recuerdos-portal .nh-archivo-titulo-tarjeta {
      display: block !important;
      transform: translateY(-15px) !important;
      background-image: linear-gradient(
        135deg,
        #fff6c7 0%,
        #f5cf63 12%,
        #fff6c7 22%,
        #c89228 36%,
        #ffe999 48%,
        #f5cf63 60%,
        #fff6c7 72%,
        #c89228 82%,
        #b57c18 90%,
        #f7d774 100%
      ) !important;
      background-size: 200% 100% !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke: .45px rgba(245,207,99,.95) !important;
      text-shadow: 0 1px 3px rgba(181,124,24,.35) !important;
    }

    #nh-recuerdos-portal .nh-archivo-narrativa-texto {
      font-size: clamp(23px, calc(5vw + 2px), 31px) !important;
      background-image: linear-gradient(
        135deg,
        #fff6c7 0%,
        #f5cf63 12%,
        #fff6c7 22%,
        #c89228 36%,
        #ffe999 48%,
        #f5cf63 60%,
        #fff6c7 72%,
        #c89228 82%,
        #b57c18 90%,
        #f7d774 100%
      ) !important;
      background-size: 200% 100% !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke: .45px rgba(245,207,99,.95) !important;
      text-shadow: 0 1px 3px rgba(181,124,24,.35) !important;
    }

    #nh-recuerdos-portal .nh-archivo-presentacion {
      width: 100% !important;
      margin: 0 auto 22px !important;
    }

    #nh-recuerdos-portal .nh-archivo-recuerdos {
      margin: 20px auto 0 !important;
    }

    #nh-recuerdos-portal .nh-archivo-volver-mundo {
      display: block !important;
      width: min(90%, 340px) !important;
      margin: 30px auto 12px !important;
      padding: 13px 18px !important;
      border: 2px solid #D4AF37 !important;
      border-radius: 16px !important;
      background: linear-gradient(145deg, #4a1723, #210810) !important;
      color: #F3E5AB !important;
      font-family: Georgia, serif !important;
      font-size: 16px !important;
      box-shadow: inset 0 1px 3px #fff5, 0 4px 10px #0009 !important;
    }
  `;


  nhEstilosRecuerdos.textContent += `
    /* Marco metálico aplicado a cada recuerdo, solo en el portal */
    #nh-recuerdos-portal .nh-recuerdos-tarjeta.nh-archivo-memoria {
      text-align: center !important;
    }

    #nh-recuerdos-portal .nh-recuerdo-texto-metalico {
      display: block !important;
      font-family: 'Great Vibes', cursive !important;
      font-size: clamp(23px, calc(5vw + 2px), 31px) !important;
      font-weight: normal !important;
      line-height: 1.55 !important;
      white-space: pre-line !important;
      overflow-wrap: anywhere !important;
      background-image: linear-gradient(
        135deg,
        #fff6c7 0%,
        #f5cf63 12%,
        #fff6c7 22%,
        #c89228 36%,
        #ffe999 48%,
        #f5cf63 60%,
        #fff6c7 72%,
        #c89228 82%,
        #b57c18 90%,
        #f7d774 100%
      ) !important;
      background-size: 200% 100% !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke: .45px rgba(245,207,99,.95) !important;
      text-shadow: 0 1px 3px rgba(181,124,24,.35) !important;
    }

    #nh-recuerdos-portal .nh-recuerdos-tarjeta {
      border: 2px solid #D4AF37 !important;
      border-radius: 16px !important;
      border-image: none !important;
      background-color: transparent !important;
      background-image: url('/assets/nuestra-historia/Fondo.webp') !important;
      background-position: center center !important;
      background-size: cover !important;
      background-repeat: no-repeat !important;
      box-shadow:
        inset 0 1px 0 rgba(255,245,200,.85),
        inset 0 -1px 0 rgba(255,245,195,.95),
        inset 0 2px 2px rgba(255,239,207,.28),
        inset 0 -5px 8px rgba(0,0,0,.32),
        inset 0 0 0 1px rgba(212,175,55,.10),
        0 4px 0 #8b6938,
        0 6px 0 #34202a,
        0 10px 0 #170c13,
        0 14px 23px rgba(0,0,0,.50) !important;
    }

    /* La imagen original continúa con el aterciopelado cereza auténtico */
    #nh-recuerdos-portal .nh-archivo-historia {

      background-color: transparent !important;
      background-image: url('/assets/nuestra-historia/interfaz-recuerdos.jpg') !important;
      background-position: top center !important;
      background-size: 100% auto !important;
      background-repeat: no-repeat !important;
      background-attachment: scroll !important;
    }

    /* Botón gráfico original, sin alterar el botón de la pantalla principal */
    #nh-recuerdos-portal .nh-archivo-volver-mundo {
      display: block !important;
      width: min(90%, 340px) !important;
      height: auto !important;
      margin: 30px auto 12px !important;
      padding: 0 !important;
      border: 0 !important;
      border-radius: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
      line-height: 0 !important;
    }

    #nh-recuerdos-portal .nh-archivo-volver-mundo img {
      display: block !important;
      width: 100% !important;
      height: auto !important;
      object-fit: contain !important;
    }
  `;

  nhEstilosRecuerdos.textContent += `
    /* Halo dorado de selección: prioridad sobre el marco de las tarjetas */
    #nh-recuerdos-portal .nh-recuerdos-tarjeta.nh-recuerdos-seleccionado {
      outline: 2px solid #F3E5AB !important;
      outline-offset: 3px !important;
      box-shadow:
        0 0 8px #D4AF37,
        0 0 18px rgba(212,175,55,.95),
        0 0 30px rgba(212,175,55,.75),
        inset 0 0 12px rgba(212,175,55,.35) !important;
      transition: box-shadow .25s ease, outline .25s ease !important;
    }
  `;

  document.head.appendChild(nhEstilosRecuerdos);

  // Compatibilidad con llamadas antiguas de inicialización.
  function nhAplicarMedidasRecuperadas() {}
  function nhAplicarTodosAjustes() {}
  window.addEventListener('nh:tarjeta-accion', async evento => {
    const { card, type } = evento.detail || {};
    if (!Number.isInteger(card) || card < 0 || card > 4) return;

    try {
      if (type === 'escribir') {
        await abrirEscritura(card, evento.detail.button);
      } else if (type === 'guardar') {
        await guardarEscritura(card);
      } else if (type === 'fotos') {
        await abrirGaleria(card);
      } else if (type === 'entrar') {
        await abrirArchivo(card);
      }
    } catch (error) {
      console.error('Nuestra Historia:', error);
    }
  });

  async function limpiarRecuerdosPruebaUnaVez() {
    // Migración no destructiva: normaliza formatos y elimina solo duplicados.
    // No borra textos ni fotografías almacenados.
    for (let i = 0; i < 5; i++) {
      const datos = await obtener(i);
      if (normalizarDatosRecuerdos(datos)) {
        await guardar(datos);
      }
    }
  }

  async function iniciar() {
    try {
      await limpiarRecuerdosPruebaUnaVez();
    } catch (error) {
      console.error('No se pudieron limpiar los recuerdos de prueba:', error);
      return;
    }

    for (let i = 0; i < 5; i++) {
      try {
        let datos = await obtener(i);
        if (i === 0) {
          const iniciales = [
            'Nuestro primer encuentro virtual\n15 de septiembre de 2024\nNos conocimos a través de la aplicación +40.',
            'Nuestro primer encuentro en persona\n4 de octubre de 2024 · 14:30\nEstación de Sants\nMuchos nervios y emoción, ganas de besarla, abrazarla y hablar mucho con ella.'
          ];
          let actualizado = false;
          normalizarDatosRecuerdos(datos);
          for (const recuerdo of iniciales) {
            const clave = claveTextoRecuerdo(recuerdo);
            if (!datos.memorias.some(item =>
              claveTextoRecuerdo(item) === clave
            )) {
              datos.memorias.push(normalizarTextoRecuerdo(recuerdo));
              actualizado = true;
            }
          }
          if (actualizado) await guardar(datos);
        }
        mostrarTexto(i, datos.texto || datos.memorias[datos.memorias.length - 1] || '');
      } catch (error) {
        console.error('No se pudo cargar el recuerdo', i + 1, error);
      }
    }
  }

  window.addEventListener('nh:tarjetas-listas', async () => {
    for (let i = 0; i < 5; i++) {
      try {
        const datos = await obtener(i);
        mostrarTexto(i, datos.texto || datos.memorias[datos.memorias.length - 1] || '');
      } catch (error) {
        console.error('Error restaurando recuerdo de tarjeta', i + 1, error);
      }
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
