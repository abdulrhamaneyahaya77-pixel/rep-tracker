# Journal de l'agent

## Outils

- **Claude** (Anthropic), dans l'application Claude : plan, code, tests et documentation.
- **Playwright + Chromium** : l'agent a lancé l'application avec une vidéo de squats à la place de la caméra.
- **Node.js** (`node --test`) pour les tests unitaires.

Le code a été écrit par l'agent à partir de mes consignes et des critères du cours.

## Demandes et décisions clés

1. **14 octobre** : « donne moi un code qu'un étudiant débutant peut écrire et expliquer ». Première version en Kotlin : calcul d'angle, machine à états à 3 états et 5 tests.
2. **24 décembre** : j'ai donné la liste complète des critères, avec « PWA ». Décision : passer du Kotlin à une PWA et réécrire la logique en JavaScript.
3. **Angle 3D au lieu de 2D**, après comparaison des deux sur une vidéo filmée de face (environ 110° en 2D contre 60° en 3D au plus bas).
4. **État SEARCH ajouté** à la machine d'origine, pour ne pas compter la personne qui se relève après avoir posé le téléphone.
5. **Une seule image analysée à la fois**, les autres sont sautées (contre-pression).

## Erreurs de l'agent, et comment elles ont été trouvées

**1. Seuil trop haut : 0 squat compté sur 10.**
L'agent avait fixé « debout » à plus de 160°, car une jambe tendue fait 180° en théorie. Tous les tests unitaires passaient. Mais sur une vidéo de face, l'application comptait 0. En relevant les angles image par image, on a vu que MediaPipe ne donne qu'environ 157° pour une jambe tendue : l'état UP n'était jamais atteint. Seuil abaissé à 145°, puis 10 sur 10.
*Leçon : les tests vérifiaient la logique avec des angles inventés, pas avec de vraies mesures.*

**2. Répétition perdue quand l'analyse est lente.**
Un test a échoué après le changement de seuils : si l'angle passe de 140° à 90° entre deux images, la machine n'avançait que d'un état et ratait le bas du squat. Corrigé dans `repCounter.js`, avec un test dédié.

**3. Repli du GPU vers le processeur en panne.**
L'agent rechargeait MediaPipe dans le même worker, ce qui donne l'erreur « ModuleFactory not set ». Trouvé en lançant l'application sans carte graphique. Corrigé en créant un nouveau worker.
