// Machine à états finis qui compte les répétitions à partir d'un angle.
//
//   SEARCH ──angle > up──▶ UP ──angle < start──▶ GOING_DOWN ──angle < down──▶ DOWN
//                          ▲                         │                         │
//                          ├──── angle > up ─────────┘ (pas assez profond)     │
//                          └──── angle > up : +1 répétition ───────────────────┘
//
// SEARCH évite un faux positif : la personne qui se relève après avoir posé
// le téléphone. On ne compte rien tant qu'on ne l'a pas vue en position haute.
//
// Hystérésis : on quitte UP sous `start` (150°) mais on n'y revient qu'au-dessus
// de `up` (160°). Un angle qui tremble autour d'un seuil ne compte donc rien.
export class RepCounter {
  constructor({ up, start, down, attempt }) {
    this.limits = { up, start, down, attempt };
    this.interrupt();
  }

  // Appelée au début et quand la personne sort du cadre : le mouvement en cours est oublié.
  interrupt() {
    this.state = 'SEARCH';
    this.minAngle = 180;
  }

  // Renvoie 'rep', 'shallow' (mouvement trop court) ou null.
  update(angle) {
    const { up, start, down, attempt } = this.limits;
    this.minAngle = Math.min(this.minAngle, angle);

    if (this.state === 'SEARCH') {
      if (angle > up) this.#stand();
    } else if (this.state === 'UP') {
      this.minAngle = angle;
      if (angle < start) this.state = 'GOING_DOWN';
    } else if (this.state === 'GOING_DOWN') {
      if (angle < down) {
        this.state = 'DOWN';
      } else if (angle > up) {
        const tried = this.minAngle < attempt; // un petit fléchissement n'est pas une tentative
        this.#stand();
        return tried ? 'shallow' : null;
      }
    } else if (this.state === 'DOWN' && angle > up) {
      this.#stand();
      return 'rep';
    }
    return null;
  }

  #stand() {
    this.lowestAngle = this.minAngle; // angle le plus bas du dernier mouvement, pour le message
    this.state = 'UP';
    this.minAngle = 180;
  }
}
