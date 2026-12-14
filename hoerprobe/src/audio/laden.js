// Aufnahme oder Datei in Mono, 22 050 Hz umwandeln. Auch Videos gehen: Der Browser liest die Tonspur.
import { umrechnen } from './wav.js';

export const ZIEL_SR = 22050;
export const MAX_SEK = 45;
export const MAX_BYTES = 100 * 1024 * 1024;

export class LadeFehler extends Error {}

async function dekodieren(ab) {
  try {
    const ctx = new OfflineAudioContext(1, 1, ZIEL_SR);
    return await ctx.decodeAudioData(ab.slice(0));
  } catch {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new LadeFehler('Ihr Browser kann keine Audiodateien lesen.');
    const ctx = new AC();
    try {
      return await new Promise((resolve, reject) => {
        const p = ctx.decodeAudioData(ab.slice(0), resolve, reject);
        if (p && typeof p.then === 'function') p.then(resolve, reject);
      });
    } finally {
      if (ctx.close) ctx.close().catch(() => {});
    }
  }
}

export async function ladeAudio(blob, { schnittAnfang = 0 } = {}) {
  if (!blob || !blob.size) throw new LadeFehler('Die Datei ist leer.');
  if (blob.size > MAX_BYTES) throw new LadeFehler('Die Datei ist größer als 100 MB. Kürzen Sie das Video oder nehmen Sie das Geräusch direkt hier auf.');
  const ab = await blob.arrayBuffer();
  let buffer;
  try {
    buffer = await dekodieren(ab);
  } catch (e) {
    if (e instanceof LadeFehler) throw e;
    throw new LadeFehler('Diese Datei kann der Browser nicht abspielen. Versuchen Sie eine MP3-, M4A-, WAV- oder MP4-Datei, oder nehmen Sie direkt hier auf.');
  }
  if (!buffer || !buffer.length) throw new LadeFehler('In der Datei ist keine Tonspur.');

  const kanaele = buffer.numberOfChannels;
  const mono = new Float32Array(buffer.length);
  for (let c = 0; c < kanaele; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) mono[i] += d[i] / kanaele;
  }
  const sr = buffer.sampleRate;
  const samples = sr === ZIEL_SR ? mono : umrechnen(mono, sr, ZIEL_SR);

  const anfang = Math.min(Math.round(schnittAnfang * ZIEL_SR), Math.max(0, samples.length - ZIEL_SR));
  const ende = Math.min(samples.length, anfang + MAX_SEK * ZIEL_SR);
  const ausschnitt = samples.slice(anfang, ende);
  if (ausschnitt.length < ZIEL_SR * 0.5) throw new LadeFehler('Die Aufnahme ist zu kurz. Bitte mindestens ein paar Sekunden aufnehmen.');
  return {
    samples: ausschnitt,
    sr: ZIEL_SR,
    dauer: ausschnitt.length / ZIEL_SR,
    gekuerzt: samples.length - anfang > MAX_SEK * ZIEL_SR,
  };
}
