// Eine gemeinsame Wiedergabe für die Sprechblase und die Zeitleiste unter dem 3D-Modell.
export function erstelleWiedergabe() {
  const audio = new Audio();
  audio.preload = 'auto';
  let url = null;
  let raf = 0;
  const hoerer = new Set();

  const melden = () => { for (const f of hoerer) f(zustand()); };
  const zustand = () => ({ zeit: audio.currentTime || 0, dauer: dauer(), laeuft: !audio.paused && !audio.ended, stumm: audio.muted });
  let bekannteDauer = 0;
  const dauer = () => (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : bekannteDauer);

  const schleife = () => {
    melden();
    if (!audio.paused) raf = requestAnimationFrame(schleife);
  };
  audio.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(schleife); });
  for (const ev of ['pause', 'ended', 'seeked', 'loadedmetadata', 'volumechange', 'emptied']) audio.addEventListener(ev, melden);

  return {
    setze(blob, sek) {
      audio.pause();
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      bekannteDauer = sek || 0;
      audio.src = url;
      audio.load();
      melden();
    },
    leeren() {
      audio.pause();
      if (url) URL.revokeObjectURL(url);
      url = null;
      bekannteDauer = 0;
      audio.removeAttribute('src');
      audio.load();
      melden();
    },
    async abspielen() {
      if (!url) return;
      if (audio.ended) audio.currentTime = 0;
      try { await audio.play(); } catch { melden(); }
    },
    pause() { audio.pause(); },
    umschalten() { if (audio.paused || audio.ended) this.abspielen(); else audio.pause(); },
    springe(t) {
      if (!url) return;
      audio.currentTime = Math.max(0, Math.min(dauer() || 0, t));
      melden();
    },
    set stumm(v) { audio.muted = !!v; },
    get stumm() { return audio.muted; },
    get zustand() { return zustand(); },
    an(f) { hoerer.add(f); f(zustand()); return () => hoerer.delete(f); },
  };
}
