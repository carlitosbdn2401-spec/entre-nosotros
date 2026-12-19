(() => {
  'use strict';

  const KEY = 'nh-editor-botones-tarjetas-v1';
  const SECTION = '.nuestra-historia[data-vista="nuestra-historia"]';
  const tipos = [
    {id:'entrar', nombre:'Entrar en la sección', forma:'rectangular'},
    {id:'escribir', nombre:'Escribir recuerdo', forma:'cuadrado'},
    {id:'guardar', nombre:'Guardar recuerdo', forma:'capsula'},
    {id:'fotos', nombre:'Añadir fotografías', forma:'capsula'}
  ];

  let section, overlay, layer, cards = [], buttons = [];
  let geometry = [], selected = null, step = 1, mode = 'mover';
  let editing = false, panel, toggle, status, observer;
  let tarjetaAmpliada = null, estadoZoom = null, fondoZoom = null;

  const css = document.createElement('style');
  css.textContent = `
    .nh-botones-capa {
      position:absolute!important;inset:0!important;
      width:100%!important;height:100%!important;
      z-index:60!important;pointer-events:none!important;
    }
    .nh-boton-tarjeta {
      opacity:0!important;position:absolute;box-sizing:border-box;
      display:flex;align-items:center;justify-content:center;
      text-align:center;overflow:hidden;padding:2px 5px;
      border:2px solid #f7d9a5;border-radius:13px;
      background:linear-gradient(145deg,#76243c,#35101e);
      color:#fff0d5;font-family:'Great Vibes',cursive;
      font-size:clamp(11px,2.7vw,19px);line-height:1.05;
      text-shadow:0 1px 3px #000;
      box-shadow:inset 0 1px 3px #ffffff55,0 3px 7px #0009;
      pointer-events:auto;touch-action:manipulation;
    }
    body.nh-editor-botones-activo .nh-boton-tarjeta {
      opacity:0!important;cursor:pointer;
    }
    .nh-boton-tarjeta.nh-texto-guardado {
      opacity:1!important;
      visibility:visible!important;
      background:transparent!important;
      background-image:none!important;
      border:0!important;
      box-shadow:none!important;
      color:#fff6c7!important;
      text-shadow:0 1px 3px rgba(0,0,0,.8)!important;
      pointer-events:auto!important;
    }
    body.nh-editor-botones-activo .nh-boton-tarjeta.nh-texto-guardado {
      opacity:1!important;
      visibility:visible!important;
    }
    .nh-boton-tarjeta.nh-texto-guardado .nh-texto-tarjeta-guardado {
      display:block!important;
      width:100%!important;
      max-height:100%!important;
      overflow:hidden!important;
      font-family:'Great Vibes',cursive!important;
      font-size:inherit!important;
      line-height:inherit!important;
      white-space:pre-wrap!important;
      overflow-wrap:anywhere!important;
      text-align:center!important;
    }
    .nh-boton-tarjeta[data-forma="capsula"] {border-radius:999px}
    .nh-boton-tarjeta[data-forma="cuadrado"]:not(.nh-escribiendo):not(.nh-texto-guardado) {
      border-radius:0!important;
    }
    .nh-boton-tarjeta.nh-seleccionado {
      outline:3px dashed #fff0a8!important;
      outline-offset:3px;z-index:3;
    }

    .nh-editor-botones-toggle {
      display:none!important;
      position:fixed;right:12px;bottom:110px;z-index:100010;
      padding:9px 14px;border:1px solid #D4AF37;border-radius:10px;
      background:#211018;color:#F7D9A5;
      font:19px 'Great Vibes',cursive;
    }
    .nh-editor-botones-panel {
      display:none!important;
      position:fixed;left:0;right:0;top:8px;z-index:100011;
      box-sizing:border-box;padding:8px 10px;
      background:#211018;border-top:2px solid #D4AF37;
      color:#F7D9A5;font-family:'Great Vibes',cursive;
      display:flex;flex-direction:column;gap:7px;
      box-shadow:0 -4px 14px #0009;
    }
    .nh-editor-botones-panel[hidden],
    .nh-editor-botones-toggle[hidden] {display:none!important}
    .nh-editor-botones-cabecera {
      min-height:22px;display:flex;align-items:center;
      justify-content:center;position:relative;
    }
    .nh-editor-botones-titulo {font-size:19px;line-height:22px}
    .nh-editor-botones-cerrar {
      position:absolute;right:0;top:-2px;
      min-width:34px!important;min-height:28px!important;
      padding:1px 8px!important;font-size:17px!important;
    }
    .nh-editor-botones-status {
      text-align:center;font-size:16px;line-height:19px;
      min-height:19px;
    }
    .nh-editor-botones-controles {
      display:flex;align-items:center;justify-content:center;
      flex-wrap:wrap;gap:9px;
    }
    .nh-editor-botones-grupo {
      display:flex;align-items:center;justify-content:center;
      gap:5px;flex-wrap:wrap;
    }
    .nh-editor-botones-panel button {
      box-sizing:border-box;min-height:37px;min-width:39px;
      padding:4px 9px;border:1px solid #D4AF37;
      border-radius:8px;background:#10090d;color:#F7D9A5;
      font:17px 'Great Vibes',cursive;
      touch-action:manipulation;
    }
    .nh-editor-botones-panel button.active {
      background:#681b32;box-shadow:0 0 7px #D4AF37;
    }
    .nh-editor-botones-cruceta {
      display:grid;grid-template-columns:repeat(3,39px);
      grid-template-rows:repeat(2,37px);gap:4px;
    }
    .nh-editor-botones-cruceta button {
      min-width:39px;padding:2px;font-family:sans-serif;
      font-size:21px;line-height:1;
    }
    .nh-editor-botones-guardar {
      min-width:82px!important;
      background:linear-gradient(145deg,#c9a65c,#80602d)!important;
      color:#241018!important;font-size:19px!important;
    }
    @media(max-width:420px) {
      .nh-editor-botones-panel {padding:7px 5px;gap:5px}
      .nh-editor-botones-controles {gap:5px}
      .nh-editor-botones-grupo {gap:3px}
      .nh-editor-botones-panel button {
        min-width:34px;padding:3px 6px;font-size:15px;
      }
      .nh-editor-botones-cruceta {
        grid-template-columns:repeat(3,35px);
        grid-template-rows:repeat(2,35px);gap:3px;
      }
      .nh-editor-botones-cruceta button {min-width:35px}
      .nh-editor-botones-guardar {min-width:68px!important}
    }
  `;
  document.head.appendChild(css);

  function visible(el) {
    return !!el && el.getClientRects().length > 0;
  }

  function defaults(card) {
    const r = card.getBoundingClientRect();
    const w = r.width, h = r.height;
    const squareW = w * .17;
    return [
      {x:w*.26,y:h*.07,w:w*.48,h:h*.15},
      {x:w*.415,y:h*.40,w:squareW,h:squareW},
      {x:w*.04,y:h*.83,w:w*.40,h:h*.09},
      {x:w*.55,y:h*.83,w:w*.40,h:h*.09}
    ];
  }

  function loadGeometry() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch (_) {}

    geometry = [];
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const base = defaults(card);
      for (let j = 0; j < 4; j++) {
        const old = Array.isArray(saved) ? saved[i * 4 + j] : null;
        geometry.push(
          old && ['x','y','w','h'].every(k => Number.isFinite(old[k]))
            ? {
                x:old.x*r.width/100,
                y:old.y*r.height/100,
                w:old.w*r.width/100,
                h:old.h*r.height/100
              }
            : {...base[j]}
        );
      }
    });
  }

  function apply(i) {
    if (tarjetaAmpliada !== null) return;
    const b = buttons[i], g = geometry[i];
    const card = cards[Math.floor(i / 4)];
    if (!b || !g || !card || !layer) return;

    const r = card.getBoundingClientRect();
    const o = layer.getBoundingClientRect();
    const tarjetaIndex = Math.floor(i / 4);
    const tipo = i % 4;
    const ampliarArriba = tarjetaIndex === 0 && (tipo === 2 || tipo === 3);
    const subirAcciones = (tarjetaIndex === 1 || tarjetaIndex === 2 || tarjetaIndex === 3) && (tipo === 2 || tipo === 3);
    const ampliarEscritura = tarjetaIndex === 1 && tipo === 1;
    const ajustarEscrituraCuatro = tarjetaIndex === 3 && tipo === 1;
    const ampliarAccionesCuatro = tarjetaIndex === 3 && (tipo === 2 || tipo === 3);
    const subirEscrituraCinco = tarjetaIndex === 4 && tipo === 1;
    const subirAccionesCinco = tarjetaIndex === 4 && (tipo === 2 || tipo === 3);
    const ajustarGuardarCinco = tarjetaIndex === 4 && tipo === 2;
    const ajustarFotosCinco = tarjetaIndex === 4 && tipo === 3;

    b.style.left = (r.left - o.left + g.x
      - (ampliarEscritura ? 50 : 0)
      + (ajustarGuardarCinco ? 20 : 0)) + 'px';
    b.style.top = (r.top - o.top + g.y
      - (ampliarArriba ? 10 : 0)
      - (subirAcciones ? 60 : 0)
      - (ampliarEscritura ? 60 : 0)
      - (ampliarAccionesCuatro ? 10 : 0)
      - (subirEscrituraCinco ? 50 : 0)
      - (subirAccionesCinco ? 140 : 0)
      + (ajustarEscrituraCuatro ? 10 : 0)
      - (ajustarGuardarCinco ? 10 : 0)
      - (ajustarFotosCinco ? 7 : 0)) + 'px';
    b.style.width = (g.w
      + (ampliarEscritura ? 100 : 0)
      + (ajustarEscrituraCuatro ? 20 : 0)
      - (ajustarGuardarCinco ? 10 : 0)
      - (ajustarFotosCinco ? 20 : 0)) + 'px';
    b.style.height = (g.h
      + (ampliarArriba ? 10 : 0)
      + (ampliarEscritura ? 100 : 0)
      + (ajustarEscrituraCuatro ? 30 : 0)
      + (ampliarAccionesCuatro ? 10 : 0)
      - (tarjetaIndex === 4 && tipo === 1 ? 20 : 0)
      + (ajustarGuardarCinco ? 20 : 0)
      + (ajustarFotosCinco ? 14 : 0)) + 'px';

    // Ajustes adicionales de tamaño y posición por tarjeta.
    const ajustes = {
      0: [
        {x:-20, w:40},
        {x:-20, y:-20, w:40, h:60},
        {h:6},
        {h:6}
      ],
      1: [
        {x:-20, y:-15, w:40, h:-5},
        {},
        {x:0, y:55, w:0, h:10},
        {x:0, y:55, w:0, h:10}
      ],
      2: [
        {x:-20, y:-10, w:40, h:-5},
        {x:-20, y:-50, w:40, h:110},
        {y:50},
        {y:50}
      ],
      3: [
        {x:-20, h:7},
        {x:-25, y:-10, w:40, h:10},
        {y:50},
        {y:50}
      ],
      4: [
        {x:-30, w:60, h:5},
        {x:-60, y:15, w:120, h:50},
        {y:100},
        {y:100}
      ]
    };

    const ajuste = ajustes[tarjetaIndex][tipo];
    if (ajuste.x) b.style.left = (parseFloat(b.style.left) + ajuste.x) + 'px';
    if (ajuste.y) b.style.top = (parseFloat(b.style.top) + ajuste.y) + 'px';
    if (ajuste.w) b.style.width = (parseFloat(b.style.width) + ajuste.w) + 'px';
    if (ajuste.h) b.style.height = (parseFloat(b.style.height) + ajuste.h) + 'px';

    // Segundo ajuste fino solicitado.
    const retoques = {
      0: [
        {},
        {x:-10, y:-5, w:20, h:10},
        {},
        {}
      ],
      1: [
        {},
        {h:40},
        {},
        {}
      ],
      2: [
        {},
        {x:-10, w:20, h:10},
        {y:15},
        {y:15}
      ],
      3: [
        {w:30},
        {x:-20, y:-10, w:20},
        {y:15},
        {y:15}
      ],
      4: [
        {},
        {x:-30, y:10, w:60, h:5},
        {y:40},
        {y:40}
      ]
    };

    const retoque = retoques[tarjetaIndex][tipo];
    if (retoque.x) b.style.left = (parseFloat(b.style.left) + retoque.x) + 'px';
    if (retoque.y) b.style.top = (parseFloat(b.style.top) + retoque.y) + 'px';
    if (retoque.w) b.style.width = (parseFloat(b.style.width) + retoque.w) + 'px';
    if (retoque.h) b.style.height = (parseFloat(b.style.height) + retoque.h) + 'px';

    // Fijar la geometría final de los botones normales con prioridad máxima.
    ['left', 'top', 'width', 'height'].forEach(propiedad => {
      const valor = b.style.getPropertyValue(propiedad);
      b.style.setProperty(propiedad, valor, 'important');
    });

    const coloresNormales = {
      entrar: 'rgba(150, 70, 190, 0.55)',
      escribir: 'rgba(0, 130, 255, 0.48)',
      guardar: 'rgba(0, 190, 90, 0.48)',
      fotos: 'rgba(255, 135, 0, 0.48)'
    };

    b.style.setProperty('visibility', 'visible', 'important');
    b.style.setProperty('opacity', '0', 'important');
    b.style.setProperty('background', 'transparent', 'important');
    b.style.setProperty('border', '0', 'important');
    b.style.setProperty('color', 'transparent', 'important');
    b.style.setProperty('text-shadow', 'none', 'important');
    b.style.setProperty('box-shadow', 'none', 'important');
    b.style.setProperty('pointer-events', 'auto', 'important');
  }


  function guardarEstiloInline(elemento) {
    return { elemento, estilo: elemento.getAttribute('style') };
  }

  function restaurarEstiloInline(registro) {
    if (!registro) return;
    if (registro.estilo === null) {
      registro.elemento.removeAttribute('style');
    } else {
      registro.elemento.setAttribute('style', registro.estilo);
    }
  }


  // Coordenadas independientes del zoom, recuperadas de los JSON.
  // No modifican las posiciones de los botones de la pantalla principal.
  const ZOOM_GEOMETRY = [
    {
      escribir:{x:25.8848,y:26.5672,w:52.4234,h:30.0781},
      guardar:{x:5.79904,y:79.2258,w:39.9969,h:15.038},
      fotos:{x:54.3979,y:79.2258,w:39.9969,h:15.038}
    },
    {
      escribir:{x:37.16427,y:27.7728,w:51.6645,h:51.924},
      guardar:{x:6.52022,y:83.8884,w:39.9972,h:11.9627},
      fotos:{x:54.369,y:84.4811,w:39.9972,h:11.0736}
    },
    {
      escribir:{x:20.3248,y:29.6829,w:60.5467,h:54.715},
      guardar:{x:3.99644,y:84.7026,w:40,h:8.99871},
      fotos:{x:54.9991,y:84.7026,w:40,h:8.99871}
    },
    {
      escribir:{x:22.5387,y:58.5947,w:58.4384,h:40.2067},
      guardar:{x:6.99765,y:77.1722,w:39.9972,h:17.1387},
      fotos:{x:51.3742,y:77.6349,w:39.9972,h:16.676}
    },
    {
      escribir:{x:20.55594,y:83.8874,w:59.9688,h:36.7405},
      guardar:{x:7.05272,y:75.5245,w:39.9993,h:17.7913},
      fotos:{x:52.2508,y:75.9641,w:38.4728,h:17.7913}
    }
  ];

  function abrirZoomTarjeta(ci, tipoSolicitado = 'escribir') {
    if (tarjetaAmpliada !== null && tarjetaAmpliada !== ci) {
      cerrarZoomTarjeta();
    }

    if (tarjetaAmpliada === ci && fondoZoom) {
      return fondoZoom.querySelector(
        `.nh-zoom-independiente-boton[data-tipo="${tipoSolicitado}"]`
      );
    }

    const tarjeta = cards[ci];
    if (!tarjeta) return null;

    const original = tarjeta.getBoundingClientRect();
    if (!original.width || !original.height) return null;

    tarjetaAmpliada = ci;

    const ventana = document.createElement('div');
    ventana.className = 'nh-zoom-independiente';
    Object.assign(ventana.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '999999',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '12px',
      boxSizing: 'border-box',
      background: 'rgba(0,0,0,.92)',
      overflow: 'auto'
    });

    const marco = document.createElement('div');
    Object.assign(marco.style, {
      position: 'relative',
      display: 'inline-block',
      width: 'fit-content',
      maxWidth: '96vw',
      maxHeight: ci === 4 ? 'none' : '88vh',
      lineHeight: '0'
    });

    const imagen = document.createElement('img');
    imagen.src = tarjeta.currentSrc || tarjeta.src;
    imagen.alt = `Tarjeta ${ci + 1}`;
    Object.assign(imagen.style, {
      display: 'block',
      width: 'auto',
      height: 'auto',
      maxWidth: '96vw',
      maxHeight: '88vh',
      objectFit: 'contain',
      pointerEvents: 'none'
    });

    const ampliarImagenTarjeta5 = () => {
      if (ci !== 4) return;

      const rect = imagen.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      imagen.style.maxHeight = 'none';
      imagen.style.width = `${rect.width}px`;
      imagen.style.height = `${rect.height + 130}px`;
      imagen.style.objectFit = 'fill';
    };

    if (ci === 4) {
      imagen.addEventListener('load', ampliarImagenTarjeta5);
    }

    marco.appendChild(imagen);
    ventana.appendChild(marco);

    if (ci === 4 && imagen.complete && imagen.naturalWidth) {
      ampliarImagenTarjeta5();
    }

    const definiciones = [
      { tipo: 'escribir', nombre: 'Escribir recuerdo', color: 'rgba(0,130,255,.48)' },
      { tipo: 'guardar', nombre: 'Guardar recuerdo', color: 'rgba(0,190,90,.48)' },
      { tipo: 'fotos', nombre: 'Añadir fotografías', color: 'rgba(255,135,0,.48)' }
    ];

    definiciones.forEach(def => {
      const geometriaZoom = ZOOM_GEOMETRY[ci]?.[def.tipo];
      if (!geometriaZoom) return;

      const boton = document.createElement('div');
      boton.className = 'nh-boton-tarjeta nh-zoom-independiente-boton';
      boton.dataset.card = String(ci);
      boton.dataset.tipo = def.tipo;
      boton.textContent =
        def.tipo === 'guardar' || def.tipo === 'fotos'
          ? ''
          : def.nombre;
      boton.setAttribute('role', 'button');
      boton.setAttribute('tabindex', '0');
      boton.setAttribute('aria-label', `Tarjeta ${ci + 1}: ${def.nombre}`);

      Object.assign(boton.style, {
        position: 'absolute',
        left: ci === 0 && def.tipo === 'escribir'
          ? `calc(${geometriaZoom.x}% - 40px)`
          : ci === 1 && def.tipo === 'escribir'
            ? `calc(${geometriaZoom.x}% - 100px)`
            : ci === 2 && def.tipo === 'escribir'
              ? `calc(${geometriaZoom.x}% - 35px)`
              : ci === 3 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.x}% - 40px)`
        : ci === 4 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.x}% - 60px)`
        : `${geometriaZoom.x}%`,
        top: ci === 1 && def.tipo === 'escribir'
          ? `calc(${geometriaZoom.y}% - 50px)`
          : ci === 2 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.y}% - 60px)`
        : ci === 3 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.y}% - 70px)`
        : ci === 4 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.y}% - 150px)`
        : `${geometriaZoom.y}%`,
        width: ci === 0 && def.tipo === 'escribir'
          ? `calc(${geometriaZoom.w}% + 65px)`
          : ci === 1 && def.tipo === 'escribir'
            ? `calc(${geometriaZoom.w}% + 100px)`
            : ci === 2 && def.tipo === 'escribir'
              ? `calc(${geometriaZoom.w}% + 65px)`
              : ci === 3 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.w}% + 60px)`
        : ci === 4 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.w}% + 110px)`
        : `${geometriaZoom.w}%`,
        height: ci === 0 && def.tipo === 'escribir'
          ? `calc(${geometriaZoom.h}% + 55px)`
          : ci === 1 && def.tipo === 'escribir'
            ? `calc(${geometriaZoom.h}% + 50px)`
            : ci === 2 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.h}% + 40px)`
        : ci === 3 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.h}% + 10px)`
        : ci === 4 && def.tipo === 'escribir'
        ? `calc(${geometriaZoom.h}% + 20px)`
        : `${geometriaZoom.h}%`,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2px 5px',
        border: '0',
        borderRadius: '0',
        background: 'transparent',
        color: 'white',
        fontFamily: "'Great Vibes', cursive",
        fontSize: 'clamp(13px,3vw,22px)',
        lineHeight: '1.05',
        textAlign: 'center',
        textShadow: '0 1px 3px black',
        boxShadow: 'none',
        opacity: '1',
        visibility: 'visible',
        zIndex: '2',
        pointerEvents: 'auto',
        touchAction: 'manipulation',
        transform: 'none'
      });

      const ejecutar = event => {
        event.preventDefault();
        event.stopPropagation();
        window.dispatchEvent(new CustomEvent('nh:tarjeta-accion', {
          detail: { card: ci, type: def.tipo, button: boton }
        }));
      };

      boton.addEventListener('click', ejecutar);
      boton.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') ejecutar(event);
      });

      boton.style.setProperty('opacity', '1', 'important');
      boton.style.setProperty('visibility', 'visible', 'important');
      boton.style.setProperty('display', 'flex', 'important');

      marco.appendChild(boton);
    });

    document.body.appendChild(ventana);
    fondoZoom = ventana;

    return ventana.querySelector(
      `.nh-zoom-independiente-boton[data-tipo="${tipoSolicitado}"]`
    );
  }

  function cerrarZoomTarjeta() {
    if (fondoZoom) fondoZoom.remove();

    fondoZoom = null;
    estadoZoom = null;
    tarjetaAmpliada = null;
  }

  window.NHZoomTarjetas = {
    abrir: abrirZoomTarjeta,
    cerrar: cerrarZoomTarjeta
  };

  window.addEventListener('nh:tarjeta-guardado', evento => {
    if (tarjetaAmpliada === evento.detail?.card) {
      cerrarZoomTarjeta();
    }
  });

  function build() {
    section = document.querySelector(SECTION);
    if (!visible(section)) return false;

    overlay = section.querySelector('.nh-tarjetas-nuevas');
    if (!overlay) return false;

    cards = Array.from(overlay.querySelectorAll(':scope > img')).slice(0, 5);
    if (cards.length !== 5) return false;

    layer = overlay.querySelector('.nh-botones-capa');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'nh-botones-capa';
      overlay.appendChild(layer);
    }

    layer.replaceChildren();
    buttons = [];
    loadGeometry();

    cards.forEach((card, ci) => {
      tipos.forEach((tipo, ti) => {
        const i = ci * 4 + ti;
        const b = document.createElement('div');
        b.setAttribute('role', 'button');
        b.setAttribute('tabindex', '0');
        b.className = 'nh-boton-tarjeta';
        b.dataset.card = ci;
        b.dataset.tipo = tipo.id;
        b.dataset.forma = tipo.forma;
        b.textContent = tipo.nombre;
        b.setAttribute('aria-label', `Tarjeta ${ci + 1}: ${tipo.nombre}`);

        const ejecutarAccion = event => {
          event.preventDefault();
          event.stopPropagation();

          if (tipo.id === 'entrar') {
            window.dispatchEvent(new CustomEvent('nh:tarjeta-accion', {
              detail:{card:ci, type:tipo.id, button:b}
            }));
            return;
          }

          const botonNuevo = abrirZoomTarjeta(ci, tipo.id);
          if (!botonNuevo) return;

          window.dispatchEvent(new CustomEvent('nh:tarjeta-accion', {
            detail:{card:ci, type:tipo.id, button:botonNuevo}
          }));
        };

        b.addEventListener('click', ejecutarAccion);
        b.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') ejecutarAccion(event);
        });

        layer.appendChild(b);
        buttons.push(b);
      });
    });

    buttons.forEach((_, i) => apply(i));
    window.dispatchEvent(new Event('nh:tarjetas-listas'));
    return true;
  }

  function scan() {
    const currentSection = document.querySelector(SECTION);

    if (currentSection !== section) {
      section = currentSection;
      buttons = [];
      layer = null;
    }

    if (!visible(section)) return;

    if (!buttons.length || !layer || !layer.isConnected) {
      build();
    }
  }

  function start() {
    scan();

    document.addEventListener('vista-cambiada', () => {
      window.setTimeout(scan, 80);
    });

    window.addEventListener('resize', () => {
      if (visible(section)) {
        buttons.forEach((_, i) => apply(i));
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {once:true});
  } else {
    start();
  }
})();
