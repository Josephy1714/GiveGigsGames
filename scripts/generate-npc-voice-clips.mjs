import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NPC_LINES } from '../games/gravegain3dD/npc-lines.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = path.join(root, 'games', 'gravegain3dD', 'audio', 'npc-voice-lines');
const clipsRoot = path.join(outputRoot, 'clips');
const VOICES = ['alloy', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse', 'cedar'];

function loadApiKey() {
  if (process.env.OPENAI_API_KEY?.trim()) return process.env.OPENAI_API_KEY.trim();
  let envText;
  try {
    envText = readFileSync(path.join(root, '.env.local'), 'utf8');
  } catch {
    throw new Error('Could not read .env.local.');
  }
  const match = envText.match(/^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(['"]?)([^\r\n'"]+)\1\s*$/m);
  if (!match?.[2]?.trim()) throw new Error('OPENAI_API_KEY is missing from the environment and .env.local.');
  return match[2].trim();
}

const DELIVERY = {
  greet: 'Speak as a relaxed, friendly city pedestrian. Keep it conversational, warm, and brief.',
  mad: 'Speak as an irritated city pedestrian. Sound annoyed and quick, with comic exasperation rather than menace.',
  scared: 'Speak as a frightened civilian reacting to sudden danger. Make it urgent, breathy, and clear.',
  flee: 'Speak as a civilian running from danger. Use breathless urgency, but keep every word intelligible.',
  phone: 'Speak as a panicked witness urgently reporting a crime to emergency dispatch. Keep the pacing brisk and clear.',
  reported: 'Speak as a vindicated witness warning a suspect that Metro-Sec has been called. Sound excited and indignant.',
  cop: 'Speak as a Metro-Sec officer in a fast-moving pursuit. Use confident command presence, clipped urgent delivery, and clear radio-call timing.',
};

const jobs = [];
for (const [category, lines] of Object.entries(NPC_LINES)) {
  for (let index = 0; index < lines.length; index++) {
    const id = jobs.length + 1;
    jobs.push({
      id,
      category,
      index: index + 1,
      text: lines[index],
      voice: VOICES[(id - 1) % VOICES.length],
    });
  }
}
if (jobs.length !== 500) throw new Error(`Expected 500 NPC/cops lines; found ${jobs.length}.`);

const apiKey = loadApiKey();
await fs.mkdir(clipsRoot, { recursive: true });
let cursor = 0;
let finished = 0;
let aborted = false;
const manifest = [];
const failures = [];

async function render(job) {
  const voiceDir = path.join(clipsRoot, job.voice);
  await fs.mkdir(voiceDir, { recursive: true });
  const filename = `${String(job.id).padStart(3, '0')}.mp3`;
  const outputPath = path.join(voiceDir, filename);
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const response = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-4o-mini-tts',
          voice: job.voice,
          input: job.text,
          instructions: DELIVERY[job.category],
          response_format: 'mp3',
        }),
        signal: AbortSignal.timeout(90000),
      });
      if (response.ok) {
        await fs.writeFile(outputPath, Buffer.from(await response.arrayBuffer()));
        manifest.push({
          id: job.id,
          category: job.category,
          categoryIndex: job.index,
          voice: job.voice,
          text: job.text,
          file: path.relative(outputRoot, outputPath).replaceAll('\\', '/'),
        });
        return;
      }
      const details = (await response.text()).slice(0, 300);
      if (response.status !== 429 && response.status < 500) {
        throw Object.assign(new Error(`OpenAI speech request failed (${response.status}): ${details}`), { fatal: true });
      }
    } catch (error) {
      if (error.fatal || attempt === 5) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, Math.min(30000, 1000 * (2 ** attempt))));
  }
}

async function worker() {
  while (!aborted) {
    const job = jobs[cursor++];
    if (!job) return;
    try {
      await render(job);
    } catch (error) {
      failures.push({ id: job.id, category: job.category, voice: job.voice, error: error.message });
      aborted = true;
    }
    finished++;
    if (finished % 25 === 0 || finished === jobs.length) process.stdout.write(`Rendered ${finished}/${jobs.length}\n`);
  }
}

await Promise.all(Array.from({ length: 3 }, worker));
manifest.sort((a, b) => a.id - b.id);
await fs.writeFile(path.join(outputRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
if (failures.length) {
  await fs.writeFile(path.join(outputRoot, 'failures.json'), `${JSON.stringify(failures, null, 2)}\n`);
  process.stderr.write(`Failed NPC/cops clips: ${failures.length}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`All ${manifest.length} NPC/cops clips rendered across ${VOICES.length} OpenAI voices.\n`);
}
