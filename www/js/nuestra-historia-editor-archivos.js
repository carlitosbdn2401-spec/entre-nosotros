(() => {
  'use strict';

  const KEY = 'nh-editor-archivos-geometria-v1';
  const SELECTOR = '.nuestra-historia';
  const TARGETS = [
    { selector: '.nh-archivo-volver', name: 'Botón Volver atrás' },
    { selector: '.nh-archivo-eliminar', name: 'Botón Eliminar' },
    { selector: '.nh-archivo-presentacion', name: 'Narrativa completa' }
  ];

  let panelEditor, toggle, status;
  let editing = false;
  let selected = -1;
  let step = 1;
  let mode = 'mover';
  let activePanel = null;
  let observer;
  const geometries = new WeakMap();
  const originals = new WeakMap();

  function readSaved() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '{}');
    } catch (_) {
      return {};
    }
  }

  function panelKey(panel) {
    return String(Array.from(
      document.querySelectorAll('.nh-archivo-historia')
    ).indexOf(panel));
  }

  function getGeometry(element) {
    if (!geometries.has(element)) {
      const saved = readSaved();
      const key = `${panelKey(element.closest('.nh-archivo-historia'))}:${TARGETS[selected]?.selector}`;
      const initial = saved[key];

      geometries.set(element, initial && ['x','y','w','h'].every(k =>
        Number.isFinite(initial[k])
      ) ? {...initial} : {x:0,y:0,w:100,h:100});

      originals.set(element, {
        transform: element.style.transform,
        position: element.style.position,
        left: element.style.left,
        top: element.style.top,
        width: element.style.width,
        height: element.style.height
      });
    }
    return geometries.get(element);
  }

  function currentTarget() {
    if (!activePanel || selected < 0) return null;
    return activePanel.querySelector(TARGETS[selected].selector);
  }

  function applyGeometry(element) {
    const g = geometries.get(element);
    if (!g) return;

    element.style.transformOrigin = 'top left';
    element.style.transform =
      `translate(${g.x}%, ${g.y}%) scale(${g.w / 100}, ${g.h / 100})`;
  }

  function select(index, element) {
    activePanel?.querySelectorAll('.nh-editor-archivos-selected')
      .forEach(el => el.classList.remove('nh-editor-archivos-selected'));

    selected = index;
    const target = element || currentTarget();
    if (target) {
      getGeometry(target);
      target.classList.add('nh-editor-archivos-selected');
    }
    updateStatus();
  }

  function updateStatus(message) {
    if (!status) return;
    status.textContent = message || (
      selected < 0
        ? 'Toca Volver atrás, Eliminar o la narrativa'
        : `${TARGETS[selected].name} seleccionado`
    );
  }

  function change(dx, dy) {
    const element = currentTarget();
    if (!element) return;

    const g = getGeometry(element);
    const rect = element.getBoundingClientRect();
    const parent = activePanel.getBoundingClientRect();
    const px = step / Math.max(parent.width, 1) * 100;
    const py = step / Math.max(parent.height, 1) * 100;

    if (mode === 'mover') {
      g.x += dx * px;
      g.y += dy * py;
    } else {
      const direction = mode === 'aumentar' ? 1 : -1;
      if (dx < 0) {
        g.x -= direction * px;
        g.w += direction * px;
      } else if (dx > 0) {
        g.w += direction * px;
      }
      if (dy < 0) {
        g.y -= direction * py;
        g.h += direction * py;
      } else if (dy > 0) {
        g.h += direction * py;
      }
    }

    g.w = Math.max(10, Math.min(250, g.w));
    g.h = Math.max(10, Math.min(250, g.h));
    applyGeometry(element);
  }

  function save() {
    const saved = readSaved();

    activePanel?.querySelectorAll(TARGETS.map(t => t.selector).join(','))
      .forEach(element => {
        const index = TARGETS.findIndex(t => element.matches(t.selector));
        if (index < 0) return;
        const g = geometries.get(element);
        if (g) saved[`${panelKey(activePanel)}:${TARGETS[index].selector}`] = {...g};
      });

    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
      updateStatus('Cambios guardados correctamente');
    } catch (_) {
      updateStatus('No se pudieron guardar los cambios');
    }
  }

  function button(label, action, parent, active = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (active) b.classList.add('active');
    b.addEventListener('click', action);
    parent.appendChild(b);
    return b;
  }

  function createEditor() {
    if (panelEditor) return;

    const style = document.createElement('style');
    style.textContent = `
      .nh-editor-archivos-toggle {
        position:fixed;right:12px;bottom:110px;z-index:100001;
        padding:8px 13px;border:1px solid #D4AF37;border-radius:10px;
        background:#211018;color:#F7D9A5;font:18px 'Great Vibes',cursive;
      }
      .nh-editor-archivos-panel {
        position:fixed;left:0;right:0;bottom:0;z-index:100002;
        min-height:94px;padding:7px 8px 9px;box-sizing:border-box;
        background:#211018;border-top:2px solid #D4AF37;
        color:#F7D9A5;font-family:'Great Vibes',cursive;
        display:flex;flex-direction:column;gap:5px;
      }
      .nh-editor-archivos-panel[hidden],
      .nh-editor-archivos-toggle[hidden] {display:none!important}
      .nh-editor-archivos-panel button {
        min-height:27px;padding:2px 9px;border:1px solid #D4AF37;
        border-radius:7px;background:#10090d;color:#F7D9A5;
        font:16px 'Great Vibes',cursive;
      }
      .nh-editor-archivos-panel button.active {
        background:#681b32;box-shadow:0 0 7px #D4AF37;
      }
      .nh-editor-archivos-title {
        text-align:center;font-size:17px;line-height:18px;
      }
      .nh-editor-archivos-status {
        text-align:center;font-size:15px;line-height:17px;
      }
      .nh-editor-archivos-row {
        display:flex;justify-content:center;align-items:center;
        flex-wrap:wrap;gap:5px;
      }
      .nh-editor-archivos-arrows {
        display:grid;grid-template-columns:repeat(3,34px);
        justify-content:center;gap:3px;
      }
      .nh-editor-archivos-arrows button {min-height:25px}
      .nh-editor-archivos-save {flex:1}
      .nh-editor-archivos-close {position:absolute;right:8px;top:5px}
      .nh-editor-archivos-selected {
        outline:2px dashed #F7D9A5!important;
        outline-offset:3px;
      }
    `;
    document.head.appendChild(style);

    toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nh-editor-archivos-toggle';
    toggle.textContent = 'Editar archivos';
    toggle.hidden = true;
    document.body.appendChild(toggle);

    panelEditor = document.createElement('div');
    panelEditor.className = 'nh-editor-archivos-panel';
    panelEditor.hidden = true;
    panelEditor.innerHTML = `
      <div class="nh-editor-archivos-title">Ajustar panel de recuerdos</div>
      <button type="button" class="nh-editor-archivos-close">×</button>
      <div class="nh-editor-archivos-status"></div>
      <div class="nh-editor-archivos-row nh-editor-archivos-steps"></div>
      <div class="nh-editor-archivos-row nh-editor-archivos-modes"></div>
      <div class="nh-editor-archivos-arrows">
        <span></span><button type="button" data-dir="up">↑</button><span></span>
        <button type="button" data-dir="left">←</button>
        <button type="button" data-dir="down">↓</button>
        <button type="button" data-dir="right">→</button>
      </div>
      <div class="nh-editor-archivos-row">
        <button type="button" class="nh-editor-archivos-save">Guardar cambios</button>
      </div>`;
    document.body.appendChild(panelEditor);

    status = panelEditor.querySelector('.nh-editor-archivos-status');

    const steps = panelEditor.querySelector('.nh-editor-archivos-steps');
    [1,3,5].forEach(value => {
      const b = button(`${value} px`, () => {
        step = value;
        steps.querySelectorAll('button').forEach(x =>
          x.classList.toggle('active', x === b));
      }, steps, value === 1);
    });

    const modes = panelEditor.querySelector('.nh-editor-archivos-modes');
    [['MOVER','mover'],['AUMENTAR','aumentar'],['DISMINUIR','disminuir']]
      .forEach(([label,value]) => {
        const b = button(label, () => {
          mode = value;
          modes.querySelectorAll('button').forEach(x =>
            x.classList.toggle('active', x === b));
        }, modes, value === 'mover');
      });

    panelEditor.querySelectorAll('[data-dir]').forEach(b => {
      b.addEventListener('click', () => {
        const dir = b.dataset.dir;
        change(dir === 'left' ? -1 : dir === 'right' ? 1 : 0,
               dir === 'up' ? -1 : dir === 'down' ? 1 : 0);
      });
    });

    panelEditor.querySelector('.nh-editor-archivos-save')
      .addEventListener('click', save);
    panelEditor.querySelector('.nh-editor-archivos-close')
      .addEventListener('click', closeEditor);

    toggle.addEventListener('click', () => {
      editing = true;
      panelEditor.hidden = false;
      toggle.hidden = true;
      updateStatus();
    });
  }

  function closeEditor() {
    editing = false;
    selected = -1;
    activePanel?.querySelectorAll('.nh-editor-archivos-selected')
      .forEach(el => el.classList.remove('nh-editor-archivos-selected'));
    panelEditor.hidden = true;
    toggle.hidden = false;
  }

  function bindPanel(panel) {
    if (panel.dataset.nhEditorArchivosBound === '1') return;
    panel.dataset.nhEditorArchivosBound = '1';

    TARGETS.forEach((target, index) => {
      const element = panel.querySelector(target.selector);
      if (!element) return;

      const saved = readSaved();
      const key = `${panelKey(panel)}:${target.selector}`;
      const g = saved[key];

      if (g && ['x','y','w','h'].every(k => Number.isFinite(g[k]))) {
        geometries.set(element, {...g});
        originals.set(element, {
          transform: element.style.transform,
          position: element.style.position,
          left: element.style.left,
          top: element.style.top,
          width: element.style.width,
          height: element.style.height
        });
        applyGeometry(element);
      }

      element.addEventListener('click', event => {
        if (!editing) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        activePanel = panel;
        select(index, element);
      }, true);
    });
  }

  function scan() {
    createEditor();
    document.querySelectorAll('.nh-archivo-historia').forEach(bindPanel);

    const visiblePanel = Array.from(
      document.querySelectorAll('.nh-archivo-historia')
    ).find(panel => !panel.hidden && panel.getClientRects().length);

    if (visiblePanel) {
      toggle.hidden = false;
      if (activePanel !== visiblePanel && !editing) {
        activePanel = visiblePanel;
        selected = -1;
        updateStatus();
      }
    } else {
      toggle.hidden = true;
      if (editing) closeEditor();
    }
  }

  function start() {
    createEditor();
    scan();

    observer = new MutationObserver(scan);
    observer.observe(document.body, {
      subtree:true,
      childList:true,
      attributes:true,
      attributeFilter:['hidden','class','style']
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {once:true});
  } else {
    start();
  }
})();
