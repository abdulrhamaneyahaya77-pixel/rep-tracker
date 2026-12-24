import { EXERCISES } from '../logic/exercises.js';
import { RepTracker } from '../logic/repTracker.js';
import { addRep, restLeftSec, skipRest, tick, toSession, totalReps } from '../logic/workout.js';
import { loadDraft, loadSettings, saveDraft, saveSession, saveSettings } from '../data/storage.js';
import { closeCamera, openCamera } from '../pose/camera.js';
import { PoseAnalyzer } from '../pose/poseAnalyzer.js';
import { el, message } from './dom.js';
import { drawPose } from './poseDrawing.js';
import { sounds, unlockSound } from './sound.js';

export function workoutScreen(root) {
  let workout = loadDraft();
  if (!workout) {
    location.replace('#/');
    return null;
  }

  const exercise = EXERCISES[workout.exercise];
  const tracker = new RepTracker(exercise);
  const analyzer = new PoseAnalyzer(onPose);
  let facing = loadSettings().facing ?? 'user';
  let mirror = true;
  let left = false; // l'écran a été quitté
  let starting = 0; // numéro du dernier démarrage de caméra demandé
  let wakeLock = null;
  let tipUntil = 0;

  // ---------- Affichage ----------
  const video = el('video', { muted: true, playsInline: true });
  const canvas = el('canvas', { ariaHidden: 'true' });
  const setLabel = el('p', { class: 'set-label' });
  const count = el('p', { class: 'count' });
  const goal = el('p', { class: 'goal' });
  const status = el('p', { class: 'status', role: 'status' });
  const debug = el('pre', { class: 'debug', hidden: !loadSettings().debug });
  const overlay = el('div', { class: 'overlay', hidden: true });
  const stopButton = el('button', { onclick: finish }, 'Terminer');
  const stage = el('section', { class: 'stage', onpointerdown: unlockSound },
    video, canvas,
    el('div', { class: 'top' }, setLabel, status),
    debug,
    el('div', { class: 'score' }, count, goal),
    overlay,
    el('div', { class: 'controls' },
      stopButton,
      el('button', { onclick: switchCamera }, 'Changer de caméra'),
      el('button', { onclick: toggleDebug }, 'Mesures')));
  root.append(stage);

  function render() {
    setLabel.textContent = `${exercise.name}, série ${Math.min(workout.done.length + 1, workout.sets)} sur ${workout.sets}`;
    count.textContent = workout.current;
    goal.textContent = `sur ${workout.reps}`;
  }

  function setStatus(text, kind = '') {
    if (status.textContent !== text) status.textContent = text; // évite de répéter l'annonce vocale
    status.className = `status ${kind}`;
  }

  function showOverlay(...content) {
    overlay.replaceChildren(...content);
    overlay.hidden = content.length === 0;
  }

  // ---------- Comptage ----------
  function onPose({ landmarks, world, time }) {
    const result = tracker.process(landmarks, world, time);
    drawPose(canvas, video, result, mirror);
    if (workout.status !== 'active') return;

    if (result.event === 'rep') {
      update(addRep(workout, Date.now()));
      if (workout.status === 'active') sounds.rep();
      else sounds.goal();
      tipUntil = 0;
    } else if (result.event === 'shallow') {
      sounds.shallow();
      tipUntil = time + 2500;
      setStatus(`${exercise.shallow} : ${Math.round(tracker.counter.lowestAngle)}°, vise moins de ${exercise.thresholds.down}°`, 'warning');
    }

    if (result.status === 'lost') setStatus('En pause. Éloigne-toi : tout le corps doit être visible.', 'warning');
    else if (time < tipUntil) return;
    else if (result.status === 'posture') setStatus('Mets-toi en position de pompe, de profil.', 'warning');
    else if (result.status === 'search') setStatus(workout.exercise === 'squat' ? 'Tiens-toi droit pour commencer.' : 'Tends les bras pour commencer.');
    else setStatus('Je compte.', 'good');
  }

  // Tout changement passe par ici : il est affiché ET enregistré tout de suite.
  function update(next) {
    const before = workout.status;
    workout = next;
    render();
    saveDraft(workout);
    if (workout.status === 'finished') {
      finish();
      return;
    }
    if (workout.status === 'rest' && before !== 'rest') showRest();
    if (workout.status === 'active' && before === 'rest') {
      tracker.interrupt();
      showOverlay();
      sounds.restOver();
    }
  }

  const restTime = el('p', { class: 'count' });
  function showRest() {
    setStatus('');
    restTime.textContent = restLeftSec(workout, Date.now());
    showOverlay(
      el('h2', {}, 'Repos'), restTime,
      el('p', {}, `Prochaine série : ${workout.done.length + 1} sur ${workout.sets}`),
      el('button', { class: 'primary', onclick: () => update(skipRest(workout)) }, 'Passer le repos'));
  }

  const timer = setInterval(() => {
    const { cameraFps, analysisFps, skipped, inferenceMs, delegate } = analyzer.stats;
    debug.textContent = `caméra   ${cameraFps.toFixed(1)} img/s\nanalyse  ${analysisFps.toFixed(1)} img/s\nsautées  ${skipped}\ncalcul   ${inferenceMs.toFixed(0)} ms (${delegate})\nétat     ${tracker.counter.state}`;
    if (workout.status !== 'rest') return;
    restTime.textContent = restLeftSec(workout, Date.now());
    const next = tick(workout, Date.now());
    if (next !== workout) update(next);
  }, 250);

  // ---------- Fin ----------
  async function finish() {
    if (totalReps(workout) === 0) {
      saveDraft(null);
      location.replace('#/');
      return;
    }
    workout = { ...workout, status: 'finished' };
    saveDraft(workout); // si l'enregistrement échoue, rien n'est perdu
    stopCamera();
    stopButton.disabled = true;
    const session = toSession(workout);
    try {
      await saveSession(session);
      saveDraft(null);
      showOverlay(message('done', 'Séance enregistrée',
        `${session.reps} ${exercise.name.toLowerCase()} en ${session.sets.length} ${session.sets.length > 1 ? 'séries' : 'série'}.`,
        { label: 'Voir l\'historique', run: () => location.replace('#/historique') }));
    } catch (error) {
      console.error(error);
      showOverlay(message('error', 'Séance non enregistrée', 'Le stockage du téléphone est plein ou bloqué. Libère de la place, puis réessaie.', { label: 'Réessayer', run: finish }));
    }
  }

  // ---------- Caméra ----------
  async function startCamera() {
    const id = ++starting;
    const outdated = () => left || id !== starting;
    showOverlay(message('loading', 'Préparation de la caméra', 'Le premier lancement charge le modèle (environ 20 Mo).'));
    try {
      const opened = await openCamera(video, facing);
      if (outdated()) return left && closeCamera(video);
      mirror = opened.mirror;
      video.classList.toggle('mirror', mirror);
      await analyzer.load();
      if (outdated()) return null;
      tracker.interrupt();
      analyzer.start(video);
      if (workout.status === 'rest') showRest();
      else showOverlay();
      setStatus(exercise.hint);
      keepScreenOn();
    } catch (error) {
      if (outdated()) return null;
      console.error(error);
      closeCamera(video);
      const text = navigator.onLine ? error.message : `${error.message} Si c'est la première utilisation, connecte-toi une fois à Internet pour télécharger le modèle.`;
      showOverlay(message('error', 'Le comptage ne démarre pas', text, { label: 'Réessayer', run: startCamera }));
    }
    return null;
  }

  function stopCamera() {
    starting++;
    analyzer.stop();
    closeCamera(video);
    wakeLock?.release();
    wakeLock = null;
  }

  function switchCamera() {
    if (workout.status === 'finished') return;
    facing = facing === 'user' ? 'environment' : 'user';
    saveSettings({ facing });
    stopCamera();
    startCamera();
  }

  function toggleDebug() {
    debug.hidden = !debug.hidden;
    saveSettings({ debug: !debug.hidden });
  }

  // Empêche l'écran de s'éteindre pendant la série.
  async function keepScreenOn() {
    try {
      wakeLock = await navigator.wakeLock?.request('screen');
      if (left || document.hidden) wakeLock?.release();
    } catch {
      wakeLock = null; // refusé si la batterie est faible : la séance continue
    }
  }

  // En arrière-plan on libère la caméra ; au retour on reprend au même point.
  function onVisibility() {
    if (workout.status === 'finished') return;
    if (document.hidden) stopCamera();
    else startCamera();
  }
  document.addEventListener('visibilitychange', onVisibility);

  render();
  if (workout.status === 'finished') finish(); // l'app a été fermée pendant l'enregistrement
  else startCamera();

  return () => {
    left = true;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    stopCamera();
  };
}
