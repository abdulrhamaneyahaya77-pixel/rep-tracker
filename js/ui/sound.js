let audio = null;

// Les navigateurs n'autorisent le son qu'après un appui de l'utilisateur.
export function unlockSound() {
  audio ??= new AudioContext();
  if (audio.state !== 'running') audio.resume();
}

function beep(frequency, delay = 0, duration = 0.12) {
  if (audio?.state !== 'running') return;
  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.frequency.value = frequency;
  volume.gain.setValueAtTime(0.4, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

export const sounds = {
  rep: () => beep(880),
  shallow: () => beep(220, 0, 0.3),
  goal: () => [660, 880, 1320].forEach((f, i) => beep(f, i * 0.15, 0.25)),
  restOver: () => [880, 880].forEach((f, i) => beep(f, i * 0.2)),
};
