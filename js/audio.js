// Couche audio (Web Audio) : remplaçable en natif
// Sons synthétisés (aucun fichier audio)
let AC,VOL=.5;
function sound(freq,dur,gain=1,pan=0){if(!AC||gain*VOL<.01)return;
 const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='sawtooth';
 o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(40,t+dur);
 g.gain.setValueAtTime(.25*gain*VOL,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 const p=AC.createStereoPanner();p.pan.value=pan;o.connect(g).connect(p).connect(AC.destination);o.start(t);o.stop(t+dur)}
let ambient;
function startAudio(){AC=AC||new AudioContext();AC.resume();if(ambient)return;
 const buf=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate),d=buf.getChannelData(0);let v=0;
 for(let i=0;i<d.length;i++)d[i]=v=v*.99+(Math.random()-.5)*.04;
 ambient=AC.createBufferSource();const g=AC.createGain();g.gain.value=.15;ambient.buffer=buf;ambient.loop=true;ambient.connect(g).connect(AC.destination);ambient.start()}
