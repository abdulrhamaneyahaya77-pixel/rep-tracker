import { EXERCISES } from '../logic/exercises.js';
import { RepTracker } from '../logic/repTracker.js';
import { errorPercent } from '../logic/stats.js';
import { loadSettings, saveSettings } from '../data/storage.js';
import { PoseAnalyzer } from '../pose/poseAnalyzer.js';
import { el, message } from './dom.js';
import { drawPose } from './poseDrawing.js';

// Critère S2 : passe des séries filmées dans le même comptage que la caméra,
// puis compare avec le nombre réel, compté à la main.
export function precisionScreen(root) {
  let rows = loadSettings().precision ?? [];
  let tracker = null;
  let counted = 0;
  let left = false;
  const analyzer = new PoseAnalyzer(({ landmarks, world, time }) => {
    const result = tracker.process(landmarks, world, time);
    if (result.event === 'rep') counted++;
    drawPose(canvas, video, result, false);
    live.textContent = `${counted} comptées`;
  });

  const video = el('video', { muted: true, playsInline: true });
  const canvas = el('canvas', { ariaHidden: 'true' });
  const live = el('p', { class: 'live', role: 'status' });
  const player = el('div', { class: 'player', hidden: true }, video, canvas, live);
  const notice = el('div', {});
  const exercise = el('select', { id: 'exercise' }, Object.values(EXERCISES).map((e) => el('option', { value: e.id }, e.name)));
  const real = el('input', { id: 'real', type: 'number', min: 1, max: 200, inputMode: 'numeric', required: true });
  const file = el('input', { id: 'file', type: 'file', accept: 'video/*', required: true });
  const button = el('button', { class: 'primary', type: 'submit' }, 'Analyser la vidéo');
  const results = el('div', {});

  async function analyse(event) {
    event.preventDefault();
    const url = URL.createObjectURL(file.files[0]);
    const row = { exercise: exercise.value, real: Number(real.value) };
    button.disabled = true;
    notice.replaceChildren(message('loading', 'Chargement du modèle'));
    try {
      await analyzer.load();
      video.src = url;
      await video.play();
      if (left) return;
      notice.replaceChildren();
      player.hidden = false;
      player.scrollIntoView({ block: 'center' });
      counted = 0;
      tracker = new RepTracker(EXERCISES[row.exercise]);
      analyzer.start(video);
      await new Promise((resolve, reject) => {
        video.onended = resolve;
        video.onerror = reject;
      });
      await new Promise((resolve) => setTimeout(resolve, 500)); // laisse finir la dernière image
      if (left) return;
      save([...rows, { ...row, counted }]);
    } catch (error) {
      console.error(error);
      notice.replaceChildren(message('error', 'Vidéo non analysée', 'Vérifie que la vidéo se lit sur ce téléphone (format MP4), puis réessaie.'));
    } finally {
      analyzer.stop();
      URL.revokeObjectURL(url);
      button.disabled = false;
    }
  }

  function save(next) {
    rows = next;
    saveSettings({ precision: rows });
    render();
  }

  function markdown() {
    return ['| N° | Exercice | Réelles | Comptées | Écart |', '|---|---|---|---|---|',
      ...rows.map((r, i) => `| ${i + 1} | ${EXERCISES[r.exercise].name} | ${r.real} | ${r.counted} | ${r.counted - r.real} |`),
      '', `**Erreur totale : ${errorPercent(rows).toFixed(1)} %**`].join('\n');
  }

  function render() {
    if (rows.length === 0) {
      results.replaceChildren(message('empty', 'Aucune série mesurée', 'Filme une série, compte-la à la main, puis choisis la vidéo ci-dessus.'));
      return;
    }
    const copy = el('button', { onclick: async () => {
      try {
        await navigator.clipboard.writeText(markdown());
        copy.textContent = 'Tableau copié';
      } catch {
        notice.replaceChildren(el('pre', {}, markdown())); // copie refusée : on l'affiche
      }
    } }, 'Copier le tableau');
    results.replaceChildren(
      el('p', { class: 'total' }, `Erreur : ${errorPercent(rows).toFixed(1)} % sur ${rows.length} ${rows.length > 1 ? 'séries' : 'série'}`),
      el('div', { class: 'table' }, el('table', {},
        el('thead', {}, el('tr', {}, ['Exercice', 'Réelles', 'Comptées', ''].map((t) => el('th', {}, t)))),
        el('tbody', {}, rows.map((r, i) => el('tr', {},
          el('td', {}, EXERCISES[r.exercise].name), el('td', {}, r.real), el('td', {}, r.counted),
          el('td', {}, el('button', { ariaLabel: `Supprimer la ligne ${i + 1}`, onclick: () => save(rows.filter((_, j) => j !== i)) }, 'Supprimer'))))))),
      copy);
  }

  root.append(
    el('h1', {}, 'Précision'),
    el('p', { class: 'note' }, 'Compare le comptage de l\'application avec le tien sur des séries filmées.'),
    el('form', { class: 'precision', onsubmit: analyse },
      el('label', { htmlFor: 'exercise' }, 'Exercice'), exercise,
      el('label', { htmlFor: 'real' }, 'Répétitions comptées à la main'), real,
      el('label', { htmlFor: 'file' }, 'Vidéo de la série'), file,
      button),
    notice, player, results);
  render();

  return () => {
    left = true;
    analyzer.stop();
    video.pause();
  };
}
