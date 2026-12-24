import { EXERCISES } from '../logic/exercises.js';
import { groupByWeek, weekStart } from '../logic/stats.js';
import { loadSessions } from '../data/storage.js';
import { el, message } from './dom.js';

const DAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
const dayFormat = new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long' });
const timeFormat = new Intl.DateTimeFormat('fr', { hour: '2-digit', minute: '2-digit' });
const shortFormat = new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long' });

function totalsText({ squat, pushup }) {
  return [squat && `${squat} squats`, pushup && `${pushup} pompes`].filter(Boolean).join(' et ');
}

function chart(days) {
  const max = Math.max(...days, 1);
  return el('ol', { class: 'chart', ariaLabel: 'Répétitions par jour' },
    days.map((reps, i) => el('li', {},
      el('span', { class: 'value' }, reps || ''),
      el('span', { class: 'bar', style: `height:${(reps / max) * 5}rem` }),
      el('span', {}, DAYS[i]))));
}

function weekSection(week, isCurrent) {
  const { length } = week.sessions;
  return el('section', { class: 'week' },
    el('h2', {}, isCurrent ? 'Cette semaine' : `Semaine du ${shortFormat.format(week.start)}`),
    el('p', { class: 'total' }, `${totalsText(week.totals)}, en ${length} ${length > 1 ? 'séances' : 'séance'}`),
    chart(week.days),
    el('ul', { class: 'sessions' }, week.sessions.map((s) =>
      el('li', { class: s.exercise },
        el('div', {},
          el('strong', {}, `${s.reps} ${EXERCISES[s.exercise].name.toLowerCase()}`),
          el('span', {}, `Séries : ${s.sets.join(', ')}`)),
        el('time', { dateTime: new Date(s.date).toISOString() }, `${dayFormat.format(s.date)}, ${timeFormat.format(s.date)}`)))));
}

export function historyScreen(root) {
  const content = el('div', {});
  root.append(el('h1', {}, 'Historique'), content);

  async function load() {
    content.replaceChildren(message('loading', 'Chargement de l\'historique'));
    try {
      const weeks = groupByWeek(await loadSessions());
      if (weeks.length === 0) {
        content.replaceChildren(message('empty', 'Aucune séance pour le moment', 'Ta première séance apparaîtra ici, avec le résumé de la semaine.',
          { label: 'Commencer une séance', run: () => { location.hash = '#/'; } }));
        return;
      }
      const now = weekStart(Date.now());
      content.replaceChildren(
        ...(weeks[0].start === now ? [] : [el('p', { class: 'note' }, 'Pas encore de séance cette semaine.')]),
        ...weeks.map((week) => weekSection(week, week.start === now)));
    } catch (error) {
      console.error(error);
      content.replaceChildren(message('error', 'Historique illisible', 'Le stockage du navigateur est bloqué. Quitte la navigation privée, puis réessaie.', { label: 'Réessayer', run: load }));
    }
  }
  load();
}
