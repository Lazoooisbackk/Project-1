/*
  Lädt Shello (3D) beim Kontakt erst, wenn der Abschnitt näher kommt: three.js und das Modell (gut 1 MB) bremsen so den
  Seitenaufbau nicht. Ohne WebGL oder bei einem Fehler bleibt das Standbild stehen und die Knöpfe bleiben weg.
*/
const halter = document.querySelector('[data-shello]');
if (halter) {
  const laden = () => import('./szene.js').then((m) => m.start(halter)).then((h) => { halter.shello = h; }).catch(() => halter.classList.add('shello--ohne3d'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); laden(); } }, { rootMargin: '140% 0px' });
    io.observe(halter);
  } else laden();
}
