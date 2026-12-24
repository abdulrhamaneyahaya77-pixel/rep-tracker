import { jointAngle } from './angle.js';
import { RepCounter } from './repCounter.js';
import { LandmarkSmoother } from './smoothing.js';

const MIN_CONFIDENCE = 0.5;
const LOST_AFTER_MS = 500; // une seule image ratée ne doit pas annuler la répétition

// Relie les étapes : points du corps → lissage → angle → machine à états.
export class RepTracker {
  constructor(exercise) {
    this.exercise = exercise;
    this.counter = new RepCounter(exercise.thresholds);
    this.imageSmoother = new LandmarkSmoother(); // points 2D, pour le dessin
    this.worldSmoother = new LandmarkSmoother(); // points 3D en mètres, pour les angles
    this.lastGoodTime = null;
  }

  // landmarks / world : les 33 points de MediaPipe, ou null si personne n'est détecté.
  // status : 'lost' (hors cadre), 'posture' (mauvaise position), 'search' ou 'ok'.
  process(landmarks, world, timeMs) {
    const side = landmarks && this.#bestSide(landmarks);

    if (!side || side.confidence < MIN_CONFIDENCE) {
      const lost = this.lastGoodTime === null || timeMs - this.lastGoodTime > LOST_AFTER_MS;
      if (lost) this.interrupt();
      return { status: lost ? 'lost' : 'ok', event: null, angle: null, points: null, joints: [] };
    }

    this.lastGoodTime = timeMs;
    const points = this.imageSmoother.smooth(landmarks, timeMs);
    const body = this.worldSmoother.smooth(world, timeMs);
    const [a, b, c] = side.joints;
    const angle = jointAngle(body[a], body[b], body[c]);
    const view = { angle, points, joints: side.joints };

    if (this.exercise.trunk === 'horizontal' && !isTrunkHorizontal(body)) {
      this.counter.interrupt();
      return { ...view, status: 'posture', event: null };
    }

    const event = angle === null ? null : this.counter.update(angle);
    return { ...view, status: this.counter.state === 'SEARCH' ? 'search' : 'ok', event };
  }

  interrupt() {
    this.counter.interrupt();
    this.imageSmoother.reset();
    this.worldSmoother.reset();
    this.lastGoodTime = null;
  }

  // De profil, un côté du corps cache l'autre : on garde le mieux visible.
  // La confiance d'un côté est celle de son point le moins sûr.
  #bestSide(landmarks) {
    const [left, right] = ['left', 'right'].map((name) => {
      const joints = this.exercise.joints[name];
      const confidence = Math.min(...joints.map((i) => (inFrame(landmarks[i]) ? landmarks[i].visibility : 0)));
      return { joints, confidence };
    });
    return left.confidence >= right.confidence ? left : right;
  }
}

function inFrame(p) {
  return p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
}

// Tronc horizontal = l'écart épaules-hanches est plus grand à l'horizontale qu'à la verticale.
function isTrunkHorizontal(body) {
  const middle = (i, j, axis) => (body[i][axis] + body[j][axis]) / 2;
  const [dx, dy, dz] = ['x', 'y', 'z'].map((axis) => middle(11, 12, axis) - middle(23, 24, axis));
  return Math.hypot(dx, dz) > Math.abs(dy);
}
