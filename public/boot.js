document.documentElement.classList.add('js');
/* Intro nur einmal je Sitzung: wer die Seite im selben Tab nochmal öffnet, sieht gleich den Inhalt */
try {
  var s = window.sessionStorage;
  if (s.getItem('gs-intro')) document.documentElement.classList.add('intro-seen');
  else s.setItem('gs-intro', '1');
} catch (e) {}
