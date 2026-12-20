/* Preise, Karten „Website“ und „Buchungssystem“, dazu im Arbeitsablauf die Karte „Entwurf“ (20.12.2026 spät, Lazar: weiß mit ganz dunkelblauen Wellen), Aussehen in src/styles/preise-wellen.css.
   Die Schrift wechselt die Farbe mit den Wellen: schwarz auf Weiß, weiß auf Dunkelblau. Jede Zeile malt dafür dieselben Wellen in Weiß
   in ihre Buchstaben; damit sie genau auf den Wellen der Karte liegen, bekommt sie ihren Abstand zur Karte als --tx/--ty.
   Nur Position, keine Bewegung. Ohne Skript bleiben die Wellen hellblau und die Schrift schwarz (lesbar). */
document.querySelectorAll('#preise .preis--haupt, #preise .preis--buchung, #ablauf .ablauf-karte--navy').forEach((karte) => {
  if (!(CSS.supports('background-clip', 'text') || CSS.supports('-webkit-background-clip', 'text')) || !('ResizeObserver' in window)) return;
  const teile = [...karte.querySelectorAll('.preis__name, .preis__zahl, .preis__fuer, .haken li, .ablauf-karte__titel, .ablauf-karte__text')];
  const setzen = () => {
    teile.forEach((t) => {
      t.style.setProperty('--tx', `${t.offsetLeft}px`);
      t.style.setProperty('--ty', `${t.offsetTop}px`);
    });
  };
  setzen();
  karte.setAttribute('data-wellen-schrift', '');
  new ResizeObserver(setzen).observe(karte);
  if (document.fonts) document.fonts.ready.then(setzen);
});
