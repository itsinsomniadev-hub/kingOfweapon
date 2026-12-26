# Portage vers Capacitor
Choix : **Capacitor (recommandé)**, le code web est réutilisé tel quel. React Native ou Flutter imposeraient de réécrire rendu et interface.

1. Créer un projet : `npm init -y`, puis `npm i @capacitor/core @capacitor/android @capacitor/ios` et `npm i -D @capacitor/cli`.
2. `npx cap init "Arène urbaine" com.exemple.arene --web-dir www`
3. Copier index.html, js/ et icon.svg dans `www/`.
4. Télécharger three.min.js r128 dans `www/vendor/` et remplacer l’URL du CDN (indispensable hors ligne). Supprimer l’enregistrement du service worker dans platform.js.
5. `npx cap add android`, `npx cap add ios`, `npx cap sync`
6. `npx cap open android` (Android Studio) ; `npx cap open ios` (Xcode, sur Mac uniquement).
7. Cycle de vie : avec `@capacitor/app`, appeler `suspend()` sur `appStateChange`.

`platform.js`, `audio.js` et `input.js` isolent les API du navigateur. `sim.js` et `core.js` n’utilisent pas le DOM, mais `core.js` et `sim.js` restent en scripts globaux (à passer en modules ES avant un portage hors WebView).
