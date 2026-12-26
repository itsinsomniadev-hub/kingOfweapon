# Éditer le HUD (js/hud-editor.js)
Menu > « Éditer le HUD », ou ⚙ en jeu (partie figée en arrière-plan).
- Glisser un élément pour le déplacer ; le toucher, puis régler Taille et Opacité.
- Grille : aimantation au pas de 2,5 %, avec marge aux bords.
- Gaucher / droitier : miroir de la disposition et de la zone de visée.
- Profils, export et import JSON, verrouillage, réinitialisation, Sauvegarder ou Annuler.

Stockage : clé `hud` via `platform.save` (à brancher sur `@capacitor/preferences` en natif).
