import { EXERCISES } from '../logic/exercises.js';
import { cleanPlan, createWorkout } from '../logic/workout.js';
import { loadDraft, loadSettings, saveDraft, saveSettings } from '../data/storage.js';
import { el } from './dom.js';
import { unlockSound } from './sound.js';

// Silhouettes : les trois points de l'angle mesuré sont en jaune.
const FIGURES = {
  squat: { body: 'M58 22 L36 52', joint: 'M36 52 L70 58 L58 90', head: [64, 12], dots: [[36, 52], [70, 58], [58, 90]] },
  pushup: { body: 'M30 48 L104 72', joint: 'M30 48 L12 62 L30 84', head: [18, 36], dots: [[30, 48], [12, 62], [30, 84]] },
};

function figure(id) {
  const { body, joint, head, dots } = FIGURES[id];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 112 96');
  svg.setAttribute('aria-hidden', 'true');
  const add = (tag, attributes) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    svg.append(node);
  };
  add('path', { d: body, class: 'bone' });
  add('circle', { cx: head[0], cy: head[1], r: 8, class: 'head' });
  add('path', { d: joint, class: 'bone measured' });
  dots.forEach(([cx, cy]) => add('circle', { cx, cy, r: 5, class: 'dot' }));
  return svg;
}

export function homeScreen(root) {
  const plan = cleanPlan(loadSettings().plan ?? {});
  const draft = loadDraft();

  const choice = (exercise) =>
    el('label', { class: `exercise ${exercise.id}` },
      el('input', { type: 'radio', name: 'exercise', value: exercise.id, checked: plan.exercise === exercise.id }),
      figure(exercise.id),
      el('span', {}, exercise.name));

  const field = (name, label, step) => {
    const input = el('input', { type: 'number', inputMode: 'numeric', name, id: name, value: plan[name] });
    const change = (delta) => {
      input.value = cleanPlan({ ...plan, [name]: Number(input.value) + delta })[name];
      remember();
    };
    return el('div', { class: 'field' },
      el('label', { htmlFor: name }, label),
      el('div', { class: 'stepper' },
        el('button', { type: 'button', ariaLabel: `Moins : ${label}`, onclick: () => change(-step) }, '−'),
        input,
        el('button', { type: 'button', ariaLabel: `Plus : ${label}`, onclick: () => change(step) }, '+')));
  };

  const read = () => cleanPlan(Object.fromEntries(new FormData(form)));
  // Chaque choix est enregistré tout de suite : il survit à la rotation et au redémarrage.
  const remember = () => saveSettings({ plan: read() });

  const form = el('form', {
    onchange: remember,
    onsubmit: (event) => {
      event.preventDefault();
      if (draft && !confirm('Une séance est en pause. La remplacer par une nouvelle ?')) return;
      unlockSound();
      remember();
      saveDraft(createWorkout(read(), Date.now()));
      location.hash = '#/seance';
    },
  },
  el('fieldset', { class: 'exercises' },
    el('legend', {}, 'Que veux-tu compter ?'),
    choice(EXERCISES.squat), choice(EXERCISES.pushup)),
  el('div', { class: 'plan' },
    field('sets', 'Séries', 1),
    field('reps', 'Répétitions', 1),
    field('restSec', 'Repos (secondes)', 15)),
  el('button', { class: 'primary big', type: 'submit' }, 'Démarrer la séance'));

  root.append(el('h1', {}, 'Rep Tracker'));
  if (draft) {
    root.append(el('section', { class: 'resume' },
      el('p', {}, `Séance en pause : ${EXERCISES[draft.exercise].name.toLowerCase()}, série ${Math.min(draft.done.length + 1, draft.sets)} sur ${draft.sets}.`),
      el('button', { class: 'primary', onclick: () => { unlockSound(); location.hash = '#/seance'; } }, 'Reprendre')));
  }
  root.append(form);
}
