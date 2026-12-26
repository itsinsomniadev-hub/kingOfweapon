# Safe areas en paysage
- Viewport avec `viewport-fit=cover`.
- Les encoches et la dynamic island sont sur les côtés : utiliser `env(safe-area-inset-left/right)`, et les appliquer des deux côtés (l’appareil peut être tourné).
- Réserver `inset-bottom` pour l’indicateur d’accueil iOS.
- Le rendu 3D couvre tout l’écran ; seuls HUD et boutons sont décalés.
- Tester en 16:9, 20:9 et 4:3 (tablette).
