import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DATA_FILES = [
  path.join(ROOT, 'data', 'monsters.js'),
  path.join(ROOT, 'data', 'archimonstres.js')
];
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'monsters');
const REMOTE_IMAGE_RE = /https:\/\/api\.dofusdb\.fr\/img\/monsters\/(\d+)\.png/g;

async function vendorRemoteImages() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  const files = await Promise.all(DATA_FILES.map(async file => ({
    file,
    text: await fs.readFile(file, 'utf8')
  })));

  const imageIds = new Set();
  for (const { text } of files) {
    for (const match of text.matchAll(REMOTE_IMAGE_RE)) {
      imageIds.add(match[1]);
    }
  }

  for (const id of imageIds) {
    const url = `https://api.dofusdb.fr/img/monsters/${id}.png`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Image ${id}: HTTP ${response.status}`);
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) throw new Error(`Image ${id}: ${contentType}`);
    await fs.writeFile(path.join(OUT_DIR, `${id}.png`), Buffer.from(await response.arrayBuffer()));
  }

  for (const item of files) {
    const text = item.text.replace(REMOTE_IMAGE_RE, '/assets/monsters/$1.png');
    await fs.writeFile(item.file, text, 'utf8');
  }

  console.log(`Vendorized ${imageIds.size} remote monster image(s).`);
}

vendorRemoteImages().catch(error => {
  console.error(error);
  process.exit(1);
});
