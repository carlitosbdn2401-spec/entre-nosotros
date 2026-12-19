(() => {
  'use strict';

  const SECTION = '.nuestra-historia[data-vista="nuestra-historia"]';
  const KEY = 'nh-editor-posiciones-v3';

  const items = [
    ['Tarjeta 1', '.nh-tarjetas-nuevas img:nth-child(1)'],
    ['Tarjeta 2', '.nh-tarjetas-nuevas img:nth-child(2)'],
    ['Tarjeta 3', '.nh-tarjetas-nuevas img:nth-child(3)'],
    ['Tarjeta 4', '.nh-tarjetas-nuevas img:nth-child(4)'],
    ['Tarjeta 5', '.nh-tarjetas-nuevas img:nth-child(5)'],
    ['Marco ornamental exterior', '.nh-marcos-dorados', true],
    ['Marco principal con fotografía', '.nh-marco-principal'],
    ['Frase superior', '.nh-frase-texto'],
    ['Frase inferior', '.pie > span'],
    ['Volver a nuestro mundo', '.nh-boton-final']
  ];

  let section;
  let panel;
  let acceso;
  let selector;
  let informacion;
  let paso = 1;
  let actual = 0;
  let estados = {};
  const bases = new WeakMap();

  function leerEstados() {
    estados = {
      "0": {"x":-5,"y":16.5,"sx":1.0673961887257826,"sy":0.8900341070564358},
      "1": {"x":5,"y":-39.5,"sx":1.0673098501355476,"sy":0.7360607945905925},
      "2": {"x":-5.5,"y":-73.5,"sx":1.0469886236300892,"sy":0.7440590160947573},
      "3": {"x":6,"y":-117.5,"sx":1.081029369066133,"sy":0.8963109769488111},
      "4": {"x":2.5,"y":-142,"sx":0.830179124198672,"sy":0.9266752676964862},
      "6": {"x":-5,"y":-49,"sx":1,"sy":1},
      "7": {"x":0,"y":-3,"sx":1.0417415496439906,"sy":1.75},
      "8": {"x":-6,"y":-6,"sx":1.126249338397871,"sy":1.4444444444444446},
      "9": {"x":0,"y":-140,"sx":1,"sy":1}
    };

    try {
      localStorage.setItem(KEY, JSON.stringify(estados));
    } catch (e) {
      console.error('Error guardando posiciones definitivas:', e);
    }
  }

  function elemento(i) {
    return document.querySelector(items[i][1]);
  }

  function estado(i) {
    if (!estados[i]) estados[i] = { x: 0, y: 0, sx: 1, sy: 1 };
    return estados[i];
  }

  function numero(valor) {
    const n = parseFloat(valor);
    return Number.isFinite(n) ? n : 0;
  }

  function capturarBase(el) {
    if (bases.has(el)) return bases.get(el);

    const css = getComputedStyle(el);
    const traducir = css.translate;
    const escala = css.scale;

    const t = traducir && traducir !== 'none'
      ? traducir.split(/\s+/)
      : ['0px', '0px'];

    const s = escala && escala !== 'none'
      ? escala.split(/\s+/)
      : ['1', '1'];

    const base = {
      x: numero(t[0]),
      y: numero(t[1] || t[0]),
      sx: numero(s[0]) || 1,
      sy: numero(s[1] || s[0]) || 1
    };

    bases.set(el, base);
    return base;
  }

  function aplicar(i) {
    const el = elemento(i);
    if (!el) return false;

    const base = capturarBase(el);
    const e = estado(i);

    if (i === 8 && getComputedStyle(el).display === 'inline') {
      el.style.display = 'inline-block';
    }

    el.style.setProperty(
      'translate',
      `${base.x + e.x}px ${base.y + e.y}px`,
      'important'
    );

    el.style.setProperty(
      'scale',
      `${base.sx * e.sx} ${base.sy * e.sy}`,
      'important'
    );

    return true;
  }

  function aplicarTodos() {
    items.forEach((_, i) => aplicar(i));
  }

  function actualizarInformacion() {
    const el = elemento(actual);
    const e = estado(actual);

    if (!el) {
      informacion.textContent = items[actual][2]
        ? 'Elemento pendiente: todavía no existe en el HTML.'
        : 'No se encuentra el elemento seleccionado.';
      return;
    }

    informacion.textContent =
      `X: ${e.x}px · Y: ${e.y}px · Ancho: ${Math.round(e.sx * 100)}% · Alto: ${Math.round(e.sy * 100)}%`;
  }

  function mover(x, y) {
    if (!elemento(actual)) return;

    const e = estado(actual);
    e.x += x * paso;
    e.y += y * paso;

    aplicar(actual);
    actualizarInformacion();
  }

  function cambiarTamano(dx, dy, direccion) {
    const el = elemento(actual);
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const e = estado(actual);
    const deltaX = dx * direccion * paso;
    const deltaY = dy * direccion * paso;
    const factorX = (rect.width + deltaX) / rect.width;
    const factorY = (rect.height + deltaY) / rect.height;

    if (e.sx * factorX < 0.05 || e.sy * factorY < 0.05) return;

    e.sx *= factorX;
    e.sy *= factorY;

    e.x += dx * deltaX / 2;
    e.y += dy * deltaY / 2;

    aplicar(actual);
    actualizarInformacion();
  }

  function guardar() {
    try {
      localStorage.setItem(KEY, JSON.stringify(estados));
      informacion.textContent = 'Posiciones guardadas correctamente.';
    } catch (e) {
      console.error(e);
      informacion.textContent = 'No se pudieron guardar las posiciones.';
    }
  }

  function restablecer() {
    if (!confirm('¿Restablecer los ajustes del editor y recuperar la geometría original?')) return;

    localStorage.removeItem(KEY);
    estados = {};
    aplicarTodos();
    actualizarInformacion();
  }

  function exportar() {
    const datos = {
      proyecto: 'Entre Nosotros',
      editor: 'Nuestra Historia',
      version: 3,
      posiciones: estados
    };

    const blob = new Blob(
      [JSON.stringify(datos, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'posiciones-nuestra-historia.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    informacion.textContent = 'Archivo JSON exportado.';
  }

  function boton(texto, accion) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    b.addEventListener('click', accion);
    return b;
  }

  function cerrar() {
    panel.classList.remove('visible');
    document.body.classList.remove('nh-pos-editor-abierto');
  }

  function crearInterfaz() {
    acceso = boton('Editar posiciones', () => {
      panel.classList.add('visible');
      document.body.classList.add('nh-pos-editor-abierto');
      actualizarInformacion();
    });
    acceso.id = 'nh-pos-editor-acceso';

    panel = document.createElement('section');
    panel.id = 'nh-pos-editor-panel';

    const cabecera = document.createElement('div');
    cabecera.className = 'nh-pos-editor-cabecera';

    const titulo = document.createElement('strong');
    titulo.textContent = 'Editor de Nuestra Historia';

    const cerrarBtn = boton('X', cerrar);
    cerrarBtn.className = 'nh-pos-editor-cerrar';
    cabecera.append(titulo, cerrarBtn);

    selector = document.createElement('select');
    selector.id = 'nh-pos-editor-selector';

    items.forEach((item, i) => {
      const opcion = document.createElement('option');
      opcion.value = i;
      opcion.textContent = item[0];

      if (item[2] && !document.querySelector(item[1])) {
        opcion.disabled = true;
        opcion.textContent += ' (pendiente)';
      }

      selector.appendChild(opcion);
    });

    selector.addEventListener('change', () => {
      actual = Number(selector.value);
      actualizarInformacion();
    });

    const pasos = document.createElement('div');
    pasos.className = 'nh-pos-editor-fila';

    [1, 3, 5, 10].forEach(n => {
      const b = boton(`${n} px`, () => {
        paso = n;
        pasos.querySelectorAll('button').forEach(x => {
          x.classList.toggle('activo', Number(x.dataset.paso) === paso);
        });
      });
      b.dataset.paso = n;
      if (n === 1) b.classList.add('activo');
      pasos.appendChild(b);
    });

    const controles = document.createElement('div');
    controles.className = 'nh-pos-editor-controles';
    controles.style.display = 'grid';
    controles.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';

    let modoControl = 'mover';

    function seleccionarModo(modo) {
      modoControl = modo;
      btnMover.classList.toggle('activo', modo === 'mover');
      btnAumentar.classList.toggle('activo', modo === 'aumentar');
      btnDisminuir.classList.toggle('activo', modo === 'disminuir');
    }

    function accionarFlecha(dx, dy) {
      if (modoControl === 'mover') {
        mover(dx, dy);
      } else {
        cambiarTamano(dx, dy, modoControl === 'aumentar' ? 1 : -1);
      }
    }

    controles.append(
      boton('↑', () => accionarFlecha(0, -1)),
      boton('←', () => accionarFlecha(-1, 0)),
      boton('→', () => accionarFlecha(1, 0)),
      boton('↓', () => accionarFlecha(0, 1))
    );

    const btnAumentar = boton('Aumentar +', () => seleccionarModo('aumentar'));
    btnAumentar.style.gridColumn = '1 / span 2';

    const btnDisminuir = boton('Disminuir −', () => seleccionarModo('disminuir'));
    btnDisminuir.style.gridColumn = '3 / span 2';

    const btnMover = boton('Mover', () => seleccionarModo('mover'));
    btnMover.style.gridColumn = '3 / span 2';

    controles.append(btnAumentar, btnDisminuir, btnMover);
    seleccionarModo('mover');

    informacion = document.createElement('div');
    informacion.id = 'nh-pos-editor-informacion';

    const acciones = document.createElement('div');
    acciones.className = 'nh-pos-editor-fila';
    acciones.append(
      boton('Guardar', guardar),
      boton('Restablecer', restablecer),
      boton('Exportar JSON', exportar)
    );

    panel.append(cabecera, selector, pasos, controles, informacion, acciones);
    document.body.append(acceso, panel);
  }

  function comprobarVista() {
    if (!section || !acceso) return;

    const visible = getComputedStyle(section).display !== 'none';
    acceso.style.display = visible ? 'block' : 'none';

    if (!visible) cerrar();
  }

  function iniciar() {
    section = document.querySelector(SECTION);
    if (!section) {
      console.error('No se encuentra la sección Nuestra Historia.');
      return;
    }

    leerEstados();
    aplicarTodos();

    console.log('Posiciones definitivas de Nuestra Historia aplicadas.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
