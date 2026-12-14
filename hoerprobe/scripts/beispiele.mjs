// Erzeugt die Beispiel-Geräusche für den Demo-Modus (public/beispiele/*.mp3). Braucht ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { erzeuge, wavDatei } from './synth.mjs';

const SR = 22050;
const ziel = new URL('../public/beispiele/', import.meta.url).pathname;
mkdirSync(ziel, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'hoerprobe-'));

const liste = [
  ['gleichlaufgelenk', 3],
  ['radlager', 2],
  ['bremsbelag', 1],
  ['bremsscheibe', 2],
  ['keilriemen', 2],
  ['koppelstange', 1],
];

try {
  for (const [art, seed] of liste) {
    const wav = join(tmp, art + '.wav');
    const samples = erzeuge(art, { sr: SR, dauer: 11, seed });
    let max = 0;
    for (const v of samples) max = Math.max(max, Math.abs(v));
    const f = 0.7 / max;
    for (let i = 0; i < samples.length; i++) samples[i] *= f;
    writeFileSync(wav, wavDatei(samples, SR));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-ac', '1', '-ar', String(SR), '-c:a', 'libmp3lame', '-b:a', '64k', join(ziel, art + '.mp3')]);
    console.log('geschrieben:', art + '.mp3');
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
