/* Läuft vor dem ersten Bild der Seite. Setzt .js und entscheidet über das Intro (Ablauf in src/styles/hero.css):
   .intro-an   = erster Besuch der Startseite: weiße Fläche, Wolke, dann „cody“, dann löst sich das Weiß auf (gut 2 Sekunden)
   .ohne-intro = wer von Impressum oder Datenschutz zurückkommt, oder eine Unterseite: nur die kurze Ankunft
   Gemerkt wird dafür nichts im Browser (kein Speicher, kein Cookie), nur die Herkunftsseite wird gelesen. */
(function () {
  var h = document.documentElement;
  h.classList.add('js');
  var ruhig = false, intern = false;
  try { ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  try { var r = document.referrer; intern = !!r && new URL(r).origin === location.origin; } catch (e) {}
  /* auch nicht beim Zurück-Knopf des Browsers */
  try { var n = performance.getEntriesByType('navigation')[0]; if (n && n.type === 'back_forward') intern = true; } catch (e) {}
  if (ruhig || intern || !h.hasAttribute('data-intro')) { h.classList.add('ohne-intro'); return; }

  h.classList.add('intro-an');
  var fertig = false;
  var ende = function () { if (fertig) return; fertig = true; h.classList.remove('intro-an'); };
  /* Schluss, sobald das letzte Teil (die Knöpfe) angekommen ist … */
  document.addEventListener('animationend', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('hero__actions')) ende();
  });
  /* … und als Sicherung spätestens 3,5 Sekunden nach dem ersten Bild */
  var sicher = function () { setTimeout(ende, 3500); };
  if (window.requestAnimationFrame) requestAnimationFrame(sicher); else sicher();
})();
