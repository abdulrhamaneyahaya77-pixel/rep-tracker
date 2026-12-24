// Numéros des points MediaPipe Pose (33 points). Pair = côté droit, impair = côté gauche.
// Les seuils (en degrés) sont expliqués dans repCounter.js.
export const EXERCISES = {
  squat: {
    id: 'squat',
    name: 'Squats',
    joints: { left: [23, 25, 27], right: [24, 26, 28] }, // hanche, genou, cheville
    thresholds: { up: 160, start: 150, down: 100, attempt: 140 },
    trunk: 'any',
    hint: 'Pose le téléphone à hauteur de hanche, à 2-3 m, corps entier visible.',
    shallow: 'Descends plus bas',
  },
  pushup: {
    id: 'pushup',
    name: 'Pompes',
    joints: { left: [11, 13, 15], right: [12, 14, 16] }, // épaule, coude, poignet
    thresholds: { up: 150, start: 140, down: 100, attempt: 130 },
    trunk: 'horizontal', // sinon, plier les bras debout compterait des pompes
    hint: 'Pose le téléphone au sol, de profil, à 2 m, corps entier visible.',
    shallow: 'Plie plus les bras',
  },
};
