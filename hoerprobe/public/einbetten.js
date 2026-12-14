/* Geräusch-Check auf der Website der Werkstatt einbetten:
   <div data-geraeusch-check></div>
   <script src="https://IHRE-CHECK-ADRESSE/einbetten.js" defer></script>
   Ohne <div> wird der Check direkt nach dem Script eingefügt. */
(function () {
  var skript = document.currentScript;
  if (!skript) return;
  var basis = new URL('./', skript.src);
  var ziel = document.querySelector('[data-geraeusch-check]');
  var rahmen = document.createElement('iframe');
  rahmen.src = new URL('./?einbettung', basis).href;
  rahmen.title = skript.getAttribute('data-titel') || 'Geräusch-Check';
  rahmen.allow = 'microphone; autoplay';
  rahmen.loading = 'lazy';
  rahmen.setAttribute('scrolling', 'no');
  rahmen.style.display = 'block';
  rahmen.style.width = '100%';
  rahmen.style.border = '0';
  rahmen.style.height = (parseInt(skript.getAttribute('data-hoehe'), 10) || 760) + 'px';
  rahmen.style.colorScheme = 'normal';
  if (ziel) ziel.appendChild(rahmen);
  else skript.parentNode.insertBefore(rahmen, skript.nextSibling);

  window.addEventListener('message', function (e) {
    if (e.origin !== basis.origin || e.source !== rahmen.contentWindow) return;
    var d = e.data;
    if (d && d.hoerprobe === 'hoehe' && typeof d.wert === 'number' && d.wert > 200 && d.wert < 20000) {
      rahmen.style.height = Math.ceil(d.wert) + 'px';
    }
  });
})();
