# Rep Tracker

Application web (PWA) qui compte les squats et les pompes avec la caméra du téléphone.
Les images sont analysées **sur l'appareil** : rien n'est envoyé sur Internet, et l'application fonctionne en mode avion après la première ouverture.

- **Séance** : choix de l'exercice, séries, répétitions et repos. Son à chaque répétition et quand l'objectif est atteint.
- **Historique** : date, exercice, répétitions, résumé par semaine.
- **Précision** : compare le comptage de l'application avec le nombre réel sur des vidéos filmées.

## Lancer le projet

Il faut [Node.js](https://nodejs.org) 20 ou plus. Il n'y a rien à installer ni à compiler.

```bash
git clone <adresse-du-dépôt>
cd rep-tracker
npm test     # tests unitaires
npm start    # puis ouvrir http://localhost:8080
```

### Sur un téléphone

Le navigateur n'ouvre la caméra qu'en `https://`. Le plus simple est GitHub Pages :
**Settings → Pages → Deploy from a branch → main / (root)**, puis ouvrir l'adresse donnée sur le téléphone.
Dans Chrome, « Ajouter à l'écran d'accueil » installe l'application.

## Architecture

```mermaid
flowchart LR
  subgraph UI["js/ui : écrans"]
    S[Séance] & H[Historique] & P[Précision]
  end
  subgraph POSE["js/pose : caméra et MediaPipe"]
    C[camera] --> A[poseAnalyzer] <-->|1 image à la fois| W[poseWorker<br>Web Worker]
  end
  subgraph LOGIC["js/logic : calculs purs, testés"]
    T[repTracker] --> L[lissage] --> G[angle] --> F[repCounter<br>machine à états]
    O[workout : séries et repos]
    R[stats : semaines]
  end
  D[("js/data/storage.js<br>IndexedDB + localStorage")]
  S --> C
  S --> T
  S --> O
  P --> A
  P --> T
  H --> R
  S --> D
  H --> D
  P --> D
```

`js/logic` ne connaît ni l'écran, ni la caméra, ni le stockage : c'est ce qui permet de le tester avec Node.
`js/data/storage.js` est le seul fichier qui touche au stockage.

### Machine à états du comptage

```mermaid
stateDiagram-v2
  [*] --> SEARCH
  SEARCH --> UP : angle > 145°
  UP --> GOING_DOWN : angle < 135°
  GOING_DOWN --> DOWN : angle < 100°
  GOING_DOWN --> UP : angle > 145° (trop court, pas compté)
  DOWN --> UP : angle > 145° (+1)
  UP --> SEARCH : personne perdue
  GOING_DOWN --> SEARCH : personne perdue
  DOWN --> SEARCH : personne perdue
```

L'angle est celui du genou (hanche, genou, cheville) pour le squat et celui du coude (épaule, coude, poignet) pour les pompes.

## Choix techniques

| Choix | Pourquoi | Alternative écartée |
|---|---|---|
| PWA en JavaScript, sans framework ni compilation | Quelques écrans ; un clone suffit pour lancer ; pas d'APK à installer | Android natif : meilleur accès à la caméra, mais plus lourd à installer |
| MediaPipe Pose, modèle *lite* | 33 points avec leur confiance, en 2D et en 3D, sur l'appareil | Modèle *full* : plus précis mais plus lent |
| Angle calculé en **3D** | De face, l'angle 2D du genou ne descend qu'à environ 110° sur un squat complet, contre environ 60° en 3D | Angle 2D : ne marche que de profil |
| Analyse dans un Web Worker | L'affichage reste fluide | Thread principal : l'écran se fige à chaque image |
| Une seule image en cours, les autres sont sautées | Pas de file d'attente, donc pas de retard qui s'accumule | File d'attente : aucune image perdue, mais le compteur prend du retard |
| Deux seuils (135° et 145°) au lieu d'un | Un angle qui tremble ne fait pas changer d'état | Seuil unique |
| IndexedDB pour l'historique | Asynchrone, prévu pour des données qui grandissent | localStorage : gardé seulement pour les petits réglages et la séance en cours |

## Précision mesurée

### Mes 10 séries filmées

À remplir : filmer 10 séries, les compter à la main, les analyser dans l'écran **Précision**, puis coller ici le tableau copié par l'application.

| N° | Exercice | Réelles | Comptées | Écart |
|---|---|---|---|---|
| 1 à 10 | *à mesurer* | | | |

### Essai préliminaire sur des vidéos publiques

Fait pendant le développement avec l'écran Précision, sur ordinateur (Chromium, CPU, environ 14 images analysées par seconde). Les répétitions réelles sont celles qui commencent en position haute, relevées sur des images extraites des vidéos.
Attention : les seuils des squats ont été réglés avec les trois premières vidéos.

| Vidéo | Réelles | Comptées | Remarque |
|---|---|---|---|
| Squats de profil | 5 | 5 | |
| Squats de face | 10 | 10 | |
| Squats de profil, image inclinée | 5 | 5 | |
| Squats, pieds souvent hors du cadre | 15 | 12 | comptage mis en pause quand les chevilles sortent |
| Pompes de profil 1 | 4 | 4 | |
| Pompes de profil 2 | 9 | 9 | |
| Pompes de profil 3 | 3 | 3 | |
| Pompes **de face** | 5 | 0 | position non prise en charge |

## Limites connues

- **Pompes : de profil uniquement.** De face, le coude est mal estimé et rien n'est compté.
- Le corps doit être entièrement visible, chevilles comprises pour le squat.
- **Faux positif connu** : s'asseoir sur une chaise basse puis se relever plie le genou comme un squat, et compte une répétition.
- Une seule personne à la fois. Si quelqu'un passe devant, le suivi peut changer de personne.
- Sur iPhone, le bouton silencieux peut couper les sons.
- La première ouverture télécharge environ 20 Mo.
- L'historique reste dans le navigateur : effacer les données du site l'efface aussi.

## Composants externes

Dans `vendor/` : [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) 1.5.0 et le modèle `pose_landmarker_lite` (Google, Apache 2.0), police Barlow Condensed (licence OFL).

Le journal de l'agent IA est dans [JOURNAL_IA.md](JOURNAL_IA.md).
