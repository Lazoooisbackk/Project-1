/*
  Shello (3D) beim Kontakt. Standbild, Hinweis und Knöpfe sind sofort da. Sobald jemand scrollt, holt der Browser im Hintergrund
  three.js und das Modell (gut 1 MB), aufgebaut wird kurz bevor der Kontakt kommt. Wer vorher tippt, dessen Knopf läuft danach.
  Ohne WebGL oder bei einem Fehler bleibt das Standbild stehen und die Knöpfe verschwinden.
*/
const halter = document.querySelector('[data-shello]');
if (halter) {
  const leiste = halter.querySelector('[data-leiste]'), ruhe = window.requestIdleCallback || ((f) => setTimeout(f, 200)); let wunsch = '', laeuft = null;
  const laden = () => laeuft || (laeuft = import('./szene.js').then((m) => m.start(halter)).then((h) => { halter.shello = h; leiste.removeEventListener('click', merken); if (wunsch) h.tat[wunsch](); }).catch(() => halter.classList.add('shello--ohne3d')));
  const merken = (e) => { const n = e.target.dataset && e.target.dataset.tat; if (n) { wunsch = n; laden(); } };
  leiste.addEventListener('click', merken); halter.classList.add('shello--lebt');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); laden(); } }, { rootMargin: '400% 0px' });
    io.observe(halter);
    if (!(navigator.connection && navigator.connection.saveData)) addEventListener('scroll', () => ruhe(() => import('./szene.js').then((m) => m.vorladen()).catch(() => {})), { once: true, passive: true });
  } else laden();
}
