# Préparer la soutenance

## Avant
- [ ] Dépôt en ligne, GitHub Pages activé, application ouverte une fois sur le téléphone (pour le mode avion)
- [ ] 10 séries filmées et tableau « Précision mesurée » rempli dans le README
- [ ] Deux ou trois séances dans l'historique
- [ ] Batterie chargée, espace libre de 3 m, téléphone calé

## Démonstration (7 minutes)
1. Séance : squats, 2 séries de 3, repos 15 s. Montrer les points, l'angle, le son. **(F1, F3, T1)**
2. Faire un squat trop court : message et son grave. **(S1)**
3. Sortir du cadre : « En pause. Éloigne-toi ». Revenir. **(T3)**
4. Bouton « Mesures » : images par seconde et images sautées. **(T2)**
5. « Changer de caméra » : l'image avant est en miroir, le squelette reste sur le corps. **(T3)**
6. Tourner le téléphone, passer en arrière-plan, revenir : le compteur n'a pas bougé. **(C7)**
7. Fermer l'application, la rouvrir : la séance est en pause et l'historique est là. **(C5)**
8. Mode avion : le bandeau s'affiche et le comptage marche. **(C6)**
9. Mode sombre et grande police. **(C8)**

## « Montrez-moi où »

| Question | Fichier |
|---|---|
| Calcul de l'angle | `js/logic/angle.js` |
| Machine à états | `js/logic/repCounter.js`, méthode `update` |
| Lissage | `js/logic/smoothing.js` |
| Pause si confiance trop faible | `js/logic/repTracker.js`, méthode `process` |
| Contre-pression, images sautées | `js/pose/poseAnalyzer.js`, méthode `#onFrame` (variable `busy`) |
| Hors du thread principal | `js/pose/poseWorker.js` |
| Écran allumé | `js/ui/workoutScreen.js`, fonction `keepScreenOn` |
| Miroir | `js/logic/viewport.js` (squelette) et `.mirror` dans `css/style.css` (vidéo) |
| Accès au stockage | `js/data/storage.js`, le seul |
| Minuteur juste après l'arrière-plan | `js/logic/workout.js`, `restEndsAt` |

## À savoir expliquer

**L'angle.** Deux vecteurs partent du genou : vers la hanche et vers la cheville. Leur produit scalaire divisé par leurs longueurs donne le cosinus de l'angle, et `acos` donne l'angle. Exemple au tableau : hanche (0, 1), genou (0, 0), cheville (1, 0). Produit scalaire = 0, donc cos = 0, donc 90°.

**Un faux positif.** S'asseoir sur une chaise puis se relever : le genou passe sous 100° puis au-dessus de 145°, comme un squat. L'application ne voit que l'angle, pas l'intention. Un autre faux positif a été corrigé : se relever après avoir posé le téléphone, grâce à l'état SEARCH.

**L'hystérésis.** On descend sous 135°, mais on ne revient « debout » qu'au-dessus de 145°. Avec un seul seuil, un angle qui oscille entre 139° et 141° changerait d'état sans arrêt.

**La contre-pression.** La caméra produit plus vite que l'analyse ne consomme. On saute les images qui arrivent pendant un calcul, donc on analyse toujours l'image la plus récente.

**Le lissage.** Chaque point ne fait qu'une partie du chemin vers la nouvelle mesure. Plus on lisse, moins ça tremble, mais plus on a de retard. Réglage : 80 ms.

**Ce que protège un test.** « se relever après avoir posé le téléphone ne compte pas » : si quelqu'un supprime l'état SEARCH, le test échoue tout de suite.
