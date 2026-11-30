import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

if (Capacitor.getPlatform() === 'android') {
  const confirmarAplicacionLista = async () => {
    try {
      await CapacitorUpdater.notifyAppReady();
      console.info('[Capgo] Aplicación iniciada correctamente.');
    } catch (error) {
      console.error('[Capgo] No se pudo confirmar el arranque:', error);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', confirmarAplicacionLista, {
      once: true
    });
  } else {
    confirmarAplicacionLista();
  }
}
