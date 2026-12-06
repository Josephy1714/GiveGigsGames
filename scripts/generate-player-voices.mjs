import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'docs', 'player-voice-lines.md');
const audioRoot = path.join(root, 'games', 'gravegain3dD', 'audio', 'player-voice-lines');
const clipsRoot = path.join(audioRoot, 'clips');

function loadApiKey() {
  if (process.env.OPENAI_API_KEY?.trim()) return process.env.OPENAI_API_KEY.trim();
  const envPath = path.join(root, '.env.local');
  const envText = requireEnvText(envPath);
  const match = envText.match(/^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(['"]?)([^\r\n'"]+)\1\s*$/m);
  if (!match?.[2]?.trim()) throw new Error('OPENAI_API_KEY is missing from the environment and .env.local.');
  return match[2].trim();
}

function requireEnvText(envPath) {
  try {
    return readFileSync(envPath, 'utf8');
  } catch {
    throw new Error('Could not read .env.local.');
  }
}

function parseSections(markdown) {
  const sections = { ash: [], marin: [] };
  let active = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^## Ash\b/i.test(line)) active = 'ash';
    else if (/^## Marin\b/i.test(line)) active = 'marin';
    else if (active && /^\d+\. /.test(line)) sections[active].push(line.replace(/^\d+\. /, ''));
  }
  if (sections.ash.length !== 500 || sections.marin.length !== 500) {
    throw new Error(`Expected 500 lines per voice; found Ash=${sections.ash.length}, Marin=${sections.marin.length}.`);
  }
  return sections;
}

const apiKey = loadApiKey();
const sections = parseSections(await fs.readFile(sourcePath, 'utf8'));
await fs.mkdir(clipsRoot, { recursive: true });

const jobs = [
  ...sections.ash.map((text, index) => ({ voice: 'ash', text, index: index + 1 })),
  ...sections.marin.map((text, index) => ({ voice: 'marin', text, index: index + 1 })),
];

let finished = 0;
let cursor = 0;
let abortGeneration = false;
const failures = [];
const manifest = [];

async function render(job) {
  const voiceDir = path.join(clipsRoot, job.voice);
  await fs.mkdir(voiceDir, { recursive: true });
  const id = String(job.index).padStart(3, '0');
  const output = path.join(voiceDir, `${id}.mp3`);
  const instructions = job.voice === 'ash'
    ? 'Use a masculine-sounding American English voice. Perform like a dry, confident, quick-witted Hollywood action hero: crisp timing, sardonic amusement, controlled energy. Speak only the supplied line exactly; do not add or omit words. Do not shout.'
    : 'Use a feminine-sounding American English voice. Perform like a dry, confident, quick-witted Hollywood action hero: crisp timing, sardonic amusement, controlled energy. Speak only the supplied line exactly; do not add or omit words. Do not shout.';

  for (let attempt = 0; attempt < 6; attempt++) {
    let response;
    try {
      response = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini-tts',
          voice: job.voice,
          input: job.text,
          instructions,
          response_format: 'mp3',
        }),
        signal: AbortSignal.timeout(90000),
      });
      if (response.ok) {
        const bytes = Buffer.from(await response.arrayBuffer());
        await fs.writeFile(output, bytes);
        manifest.push({ voice: job.voice, id: job.index, text: job.text, file: path.relative(audioRoot, output).replaceAll('\\', '/') });
        return;
      }
      const body = await response.text();
      if (response.status !== 429 && response.status < 500) {
        const error = new Error(`OpenAI speech request failed (${response.status}): ${body.slice(0, 300)}`);
        error.fatal = true;
        throw error;
      }
    } catch (error) {
      if (error.fatal || attempt === 5) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, Math.min(30000, 1000 * (2 ** attempt))));
  }
}

async function worker() {
  while (!abortGeneration) {
    const jobIndex = cursor++;
    if (jobIndex >= jobs.length) return;
    const job = jobs[jobIndex];
    try {
      await render(job);
    } catch (error) {
      failures.push({ voice: job.voice, id: job.index, error: error.message });
      abortGeneration = true;
    }
    finished++;
    if (finished % 25 === 0 || finished === jobs.length) {
      process.stdout.write(`Rendered ${finished}/${jobs.length}\n`);
    }
  }
}

await Promise.all(Array.from({ length: 3 }, worker));
manifest.sort((a, b) => a.voice.localeCompare(b.voice) || a.id - b.id);
await fs.writeFile(path.join(audioRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
if (failures.length) {
  await fs.writeFile(path.join(audioRoot, 'failures.json'), `${JSON.stringify(failures, null, 2)}\n`);
  process.exitCode = 1;
  process.stderr.write(`Failed clips: ${failures.length}\n`);
} else {
  process.stdout.write('All 1,000 voice clips rendered.\n');
}
