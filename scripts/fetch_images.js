
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MONSTERS_FILE = path.join(__dirname, '../data/monsters.js');

// Helper to delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchMonsterImage(name) {
    try {
        const query = encodeURIComponent(name);
        // Try precise name match first
        let res = await fetch(`https://api.dofusdb.fr/monsters?name.fr=${query}`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        let data = await res.json();

        // Fallback to text search if empty
        if (!data || data.total === 0) {
            console.log(` Precision match failed for ${name}, trying text search...`);
            res = await fetch(`https://api.dofusdb.fr/monsters?text=${query}&limit=1`);
            data = await res.json();
        }

        if (data && data.data && data.data.length > 0) {
            const monster = data.data[0];
            // DofusDB images usually: https://api.dofusdb.fr/img/monsters/{id}.png
            return monster.img || `https://api.dofusdb.fr/img/monsters/${monster.id}.png`;
        }
    } catch (e) {
        console.error(` Error fetching ${name}:`, e.message);
    }
    return null;
}

async function main() {
    console.log("Reading monsters.js...");
    let content = fs.readFileSync(MONSTERS_FILE, 'utf-8');

    // Regex to find monsters with empty images: { ... name: "Name", ... img: "" }
    // We'll iterate through all matches
    const regex = /{ id: (\d+), name: "([^"]+)", step: (\d+), type: "([^"]+)", img: "" }/g;
    let match;
    const updates = [];

    // Collect all matches first
    while ((match = regex.exec(content)) !== null) {
        updates.push({
            fullMatch: match[0],
            id: match[1],
            name: match[2],
            step: match[3],
            type: match[4]
        });
    }

    console.log(`Found ${updates.length} monsters without images.`);

    for (const item of updates) {
        console.log(`Fetching image for ${item.name}...`);
        const imgUrl = await fetchMonsterImage(item.name);

        if (imgUrl) {
            console.log(`  -> Found: ${imgUrl}`);
            const newLine = `{ id: ${item.id}, name: "${item.name}", step: ${item.step}, type: "${item.type}", img: "${imgUrl}" }`;
            content = content.replace(item.fullMatch, newLine);
        } else {
            console.log(`  -> Not found.`);
        }

        // Be nice to the API
        await delay(100);
    }

    console.log("Writing updates to monsters.js...");
    fs.writeFileSync(MONSTERS_FILE, content, 'utf-8');
    console.log("Done!");
}

main();
