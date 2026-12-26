# Paysage forcé
`capacitor.config` n’a pas de réglage d’orientation : il se fait dans les projets natifs.

**Android** (`AndroidManifest.xml`, balise `<activity>`) : `android:screenOrientation="sensorLandscape"` (les deux sens ; `"landscape"` en impose un seul)

**iOS** (`Info.plist`, à répéter pour `UISupportedInterfaceOrientations~ipad`) :
```xml
<key>UISupportedInterfaceOrientations</key>
<array><string>UIInterfaceOrientationLandscapeLeft</string><string>UIInterfaceOrientationLandscapeRight</string></array>
<key>UIRequiresFullScreen</key><true/>
```
Autre option : le plugin `@capacitor/screen-orientation` (`ScreenOrientation.lock({orientation:'landscape'})`). La configuration native est recommandée : elle agit dès le lancement.

**Cordova** (`config.xml`) : `<preference name="Orientation" value="landscape" />`

Android peut ignorer le verrouillage sur grands écrans : garder l’overlay « Tournez votre appareil ».

## Web (js/platform.js)
Plein écran puis `screen.orientation.lock`, au chargement et au premier toucher. En cas d’échec (iOS Safari), le `body` est pivoté de 90° et les coordonnées tactiles sont converties (`platform.vec`, `platform.point`). Avec la rotation automatique active, tourner le téléphone rétablit l’affichage normal.
