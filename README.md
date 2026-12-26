# Arène urbaine (étape 1 : solo contre bots)
Lancement : `npx serve .` puis ouvrir l’adresse affichée (ou ouvrir index.html).
Internet requis pour charger Three.js r128 (CDN).

- index.html : menu et HUD
- js/core.js : réglages, map, collisions, navigation, sons
- js/sim.js : combat, modes, IA (sans rendu)
- js/main.js : rendu, contrôles, interface

Étape 2 : serveur Node.js + WebSocket autoritaire, lobby, reconnexion, puis Capture the Flag.

Ajouts : js/controls.js (contrôles, caméra, effets, tactile) ; grenades et couverture dans js/sim.js.
