// Aufnahme über das Mikrofon. Rauschunterdrückung und automatische Lautstärke sind aus,
// sonst filtert der Browser genau das Geräusch weg, um das es geht.

const FORMATE = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];

export class AufnahmeFehler extends Error {}

export function kannAufnehmen() {
  return !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}

export async function starteAufnahme({ maxSek = 30, onPegel, onZeit, onEnde } = {}) {
  if (!kannAufnehmen()) {
    throw new AufnahmeFehler('Ihr Browser kann hier nicht aufnehmen. Nehmen Sie das Geräusch mit der Kamera- oder Diktier-App auf und laden Sie die Datei hoch.');
  }
  let strom;
  try {
    strom = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
    });
  } catch (e) {
    const name = e && e.name;
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      throw new AufnahmeFehler('Kein Zugriff auf das Mikrofon. Erlauben Sie den Zugriff in den Einstellungen des Browsers, oder laden Sie eine Datei hoch.');
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      throw new AufnahmeFehler('Es wurde kein Mikrofon gefunden. Laden Sie stattdessen eine Datei hoch.');
    }
    if (name === 'NotReadableError') {
      throw new AufnahmeFehler('Das Mikrofon wird gerade von einer anderen App benutzt. Schließen Sie diese und versuchen Sie es erneut.');
    }
    throw new AufnahmeFehler('Die Aufnahme ließ sich nicht starten. Laden Sie stattdessen eine Datei hoch.');
  }

  const mime = FORMATE.find((f) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(f)) || '';
  let rec;
  try {
    rec = new MediaRecorder(strom, mime ? { mimeType: mime, audioBitsPerSecond: 128000 } : undefined);
  } catch {
    rec = new MediaRecorder(strom);
  }
  const teile = [];
  rec.addEventListener('dataavailable', (e) => { if (e.data && e.data.size) teile.push(e.data); });

  let ctx = null, analyser = null, rafId = 0;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    const quelle = ctx.createMediaStreamSource(strom);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    quelle.connect(analyser);
  } catch {
    analyser = null;
  }
  const puffer = analyser ? new Float32Array(analyser.fftSize) : null;

  const start = performance.now();
  let fertig = false;
  const beenden = () => {
    cancelAnimationFrame(rafId);
    strom.getTracks().forEach((t) => t.stop());
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
  };

  const tick = () => {
    const sek = (performance.now() - start) / 1000;
    if (onZeit) onZeit(sek);
    if (analyser && onPegel) {
      analyser.getFloatTimeDomainData(puffer);
      let s = 0;
      for (let i = 0; i < puffer.length; i++) s += puffer[i] * puffer[i];
      onPegel(Math.min(1, Math.sqrt(s / puffer.length) * 6));
    }
    if (sek >= maxSek) { stop().then(onEnde, onEnde); return; }
    rafId = requestAnimationFrame(tick);
  };

  let stopVersprechen = null;
  function stop() {
    if (stopVersprechen) return stopVersprechen;
    stopVersprechen = new Promise((resolve, reject) => {
      rec.addEventListener('stop', () => {
        fertig = true;
        beenden();
        const dauer = (performance.now() - start) / 1000;
        const typ = (teile[0] && teile[0].type) || rec.mimeType || mime || 'audio/webm';
        resolve({ blob: new Blob(teile, { type: typ }), dauer });
      }, { once: true });
      rec.addEventListener('error', () => { beenden(); reject(new AufnahmeFehler('Die Aufnahme ist abgebrochen.')); }, { once: true });
      if (rec.state !== 'inactive') rec.stop(); else { beenden(); reject(new AufnahmeFehler('Die Aufnahme lief nicht.')); }
    });
    return stopVersprechen;
  }

  function abbrechen() {
    if (fertig) return;
    fertig = true;
    stopVersprechen = Promise.resolve(null);
    try { if (rec.state !== 'inactive') rec.stop(); } catch { /* schon beendet */ }
    beenden();
  }

  rec.start(250);
  rafId = requestAnimationFrame(tick);
  return { stop, abbrechen };
}
