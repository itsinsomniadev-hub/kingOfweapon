# Paysage forcé
`capacitor.config` n’a pas de réglage d’orientation : il se fait dans les projets natifs.

**Android** (`AndroidManifest.xml`, balise `<activity>`) : `android:screenOrientation="sensorLandscape"`

**iOS** (`Info.plist`, à répéter pour `UISupportedInterfaceOrientations~ipad`) :
```xml
<key>UISupportedInterfaceOrientations</key>
<array><string>UIInterfaceOrientationLandscapeLeft</string><string>UIInterfaceOrientationLandscapeRight</string></array>
<key>UIRequiresFullScreen</key><true/>
```
Autre option : le plugin `@capacitor/screen-orientation` (`ScreenOrientation.lock({orientation:'landscape'})`). La configuration native est recommandée : elle agit dès le lancement.

**Cordova** (`config.xml`) : `<preference name="Orientation" value="landscape" />`

Android peut ignorer le verrouillage sur grands écrans : garder l’overlay « Tournez votre appareil ».
