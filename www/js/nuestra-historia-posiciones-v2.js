(() => {
  'use strict';

  const STORAGE_KEY = 'nh-posiciones-tarjetas-v2';
  const SECTION = '.nuestra-historia[data-vista="nuestra-historia"]';

  let section = null;
  let overlay = null;
  let cards = [];

  function obtenerGeometria() {
    return cards.map(card => ({
      x: card.style.left,
      y: card.style.top,
      w: card.style.width,
      h: card.style.height
    }));
  }

  function geometriaValida(items) {
    return Array.isArray(items) &&
      items.length === 5 &&
      items.every(g => g &&
        ['x', 'y', 'w', 'h'].every(k =>
          typeof g[k] === 'string' && g[k].trim() !== ''
        )
      );
  }

  function aplicarGeometria(items) {
    if (!geometriaValida(items)) return false;

    items.forEach((g, i) => {
      cards[i].style.left = g.x;
      cards[i].style.top = g.y;
      cards[i].style.width = g.w;
      cards[i].style.height = g.h;
    });
    return true;
  }

  function guardar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obtenerGeometria()));
      return true;
    } catch (error) {
      console.error('No se pudieron guardar las nuevas posiciones:', error);
      return false;
    }
  }

  function restablecerBase() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
      return true;
    } catch (error) {
      console.error('No se pudieron restablecer las posiciones:', error);
      return false;
    }
  }

  function iniciar() {
    section = document.querySelector(SECTION);
    if (!section) return false;

    overlay = section.querySelector('.nh-tarjetas-nuevas');
    if (!overlay) return false;

    cards = Array.from(overlay.querySelectorAll('img'));
    if (cards.length !== 5) {
      console.error('Sistema de posiciones nuevo: se esperaban cinco tarjetas.');
      return false;
    }

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (geometriaValida(saved)) aplicarGeometria(saved);
    } catch (error) {
      console.error('No se pudieron recuperar las nuevas posiciones:', error);
    }

    window.NHPosiciones = Object.freeze({
      guardar,
      restablecer: restablecerBase,
      obtener: obtenerGeometria
    });

    console.log('Sistema nuevo de posiciones de Nuestra Historia iniciado.');
    return true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
