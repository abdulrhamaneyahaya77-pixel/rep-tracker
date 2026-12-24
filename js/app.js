import { homeScreen } from './ui/homeScreen.js';
import { workoutScreen } from './ui/workoutScreen.js';
import { historyScreen } from './ui/historyScreen.js';
import { precisionScreen } from './ui/precisionScreen.js';

// Une adresse par écran. Le bouton « Retour » du téléphone suit donc l'historique
// du navigateur sans code en plus.
const routes = { '#/': homeScreen, '#/seance': workoutScreen, '#/historique': historyScreen, '#/precision': precisionScreen };
const screen = document.getElementById('screen');
let leave = null; // fonction de nettoyage de l'écran affiché (arrêt de la caméra, minuteurs…)

function show() {
  const hash = location.hash || '#/';
  leave?.();
  leave = null;
  screen.replaceChildren();
  document.body.classList.toggle('in-workout', hash === '#/seance');
  document.querySelectorAll('#tabs a').forEach((link) => {
    if (link.getAttribute('href') === hash) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  leave = (routes[hash] ?? homeScreen)(screen) ?? null;
  window.scrollTo(0, 0);
}

function showConnection() {
  document.getElementById('offline').hidden = navigator.onLine;
}

window.addEventListener('hashchange', show);
window.addEventListener('online', showConnection);
window.addEventListener('offline', showConnection);
showConnection();
show();

navigator.serviceWorker?.register('sw.js').catch((error) => console.error('Mode hors ligne indisponible', error));
