document.documentElement.classList.add('js');
/* Intro nur beim ersten Kommen: wer von Impressum oder Datenschutz zurück zur Startseite geht, sieht gleich den Inhalt.
   Gemerkt wird dafür nichts im Browser (kein Speicher, kein Cookie), nur die Herkunftsseite wird gelesen. */
try {
  var r = document.referrer;
  if (r && new URL(r).origin === location.origin) document.documentElement.classList.add('intro-seen');
} catch (e) {}
