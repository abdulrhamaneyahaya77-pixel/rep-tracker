// Lissage exponentiel (EMA) : nouvelle position = ancienne + alpha × (mesure − ancienne).
// alpha dépend du temps écoulé, pour lisser pareil à 10 ou à 30 images par seconde.
export class LandmarkSmoother {
  constructor(tauMs = 80) {
    this.tau = tauMs; // plus grand = plus stable, mais plus de retard
    this.reset();
  }

  reset() {
    this.previous = null;
    this.time = 0;
  }

  smooth(points, timeMs) {
    if (this.previous) {
      const alpha = 1 - Math.exp(-(timeMs - this.time) / this.tau);
      points = points.map((p, i) => {
        const old = this.previous[i];
        return {
          x: old.x + alpha * (p.x - old.x),
          y: old.y + alpha * (p.y - old.y),
          z: old.z + alpha * (p.z - old.z),
          visibility: p.visibility, // la confiance n'est pas lissée : on veut réagir vite
        };
      });
    }
    this.previous = points;
    this.time = timeMs;
    return points;
  }
}
