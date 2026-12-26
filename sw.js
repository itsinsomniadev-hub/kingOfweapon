// Réseau d'abord, cache en secours (hors ligne)
const F=['./','index.html','manifest.webmanifest','icon.svg','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',...['platform','core','audio','sim','main','controls','aim','input','hud-editor'].map(n=>'js/'+n+'.js')];
self.addEventListener('install',e=>e.waitUntil(caches.open('arene-v5').then(c=>c.addAll(F))));
self.addEventListener('fetch',e=>e.respondWith(fetch(e.request).catch(()=>caches.match(e.request))));
