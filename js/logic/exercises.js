// Numéros des points MediaPipe Pose (33 points). Pair = côté droit, impair = côté gauche.
// Seuils en degrés, expliqués dans repCounter.js. `up` vaut 145 et pas 170 : sur des vidéos
// filmées de face, MediaPipe ne mesure qu'environ 157° en 3D pour une jambe bien tendue.
export const EXERCISES = {
  squat: {
    id: 'squat',
    name: 'Squats',
    joints: { left: [23, 25, 27], right: [24, 26, 28] }, // hanche, genou, cheville
    thresholds: { up: 145, start: 135, down: 100, attempt: 125 },
    trunk: 'any',
    hint: 'Pose le téléphone à hauteur de hanche, à 2-3 m, corps entier visible.',
    shallow: 'Descends plus bas',
  },
  pushup: {
    id: 'pushup',
    name: 'Pompes',
    joints: { left: [11, 13, 15], right: [12, 14, 16] }, // épaule, coude, poignet
    thresholds: { up: 145, start: 135, down: 100, attempt: 125 },
    trunk: 'horizontal', // sinon, plier les bras debout compterait des pompes
    hint: 'Pose le téléphone au sol, de profil, à 2 m, corps entier visible.',
    shallow: 'Plie plus les bras',
  },
};
