import { writeFile } from 'node:fs/promises';
import { ALL_DATA } from '../data/monsters.js';

const DOFUSDB = 'https://api.dofusdb.fr';
const FRIGOST_DATA = 'https://www.frigost.dev/API/Dofus%203.0/Data';

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

async function fetchPaged(endpoint) {
  const first = await fetchJson(`${DOFUSDB}/${endpoint}?$limit=50&$skip=0`);
  const rows = [...(first.data || [])];
  for (let skip = rows.length; skip < first.total; skip += 50) {
    const page = await fetchJson(`${DOFUSDB}/${endpoint}?$limit=50&$skip=${skip}`);
    rows.push(...(page.data || []));
  }
  return rows;
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function buildLocation(subareaIds, subareaById, areaById) {
  const subareas = unique(subareaIds.map(id => subareaById.get(Number(id))).filter(Boolean));
  const zones = unique(subareas.map(subarea => areaById.get(Number(subarea.areaId)) || subarea.name));

  return {
    zones,
    subzones: unique(subareas.map(subarea => subarea.name))
  };
}

async function main() {
  const [areas, subareas, dungeons, monsters, archmonsters] = await Promise.all([
    fetchPaged('areas'),
    fetchPaged('subareas'),
    fetchPaged('dungeons'),
    fetchPaged('monsters'),
    fetchJson(`${FRIGOST_DATA}/Archmonsters.json`)
  ]);

  const areaById = new Map(areas.map(area => [Number(area.id), area.name?.fr || `Zone ${area.id}`]));
  const subareaById = new Map(subareas.map(subarea => [
    Number(subarea.id),
    {
      id: Number(subarea.id),
      name: subarea.name?.fr || `Sous-zone ${subarea.id}`,
      areaId: Number(subarea.areaId)
    }
  ]));
  const monsterById = new Map(monsters.map(monster => [Number(monster.id), monster]));
  const archIdByName = new Map(Object.entries(archmonsters).map(([id, arch]) => [normalize(arch.name_fr), Number(id)]));
  const dungeonByBossId = new Map();

  dungeons.forEach(dungeon => {
    (dungeon.bosses || []).forEach(bossId => dungeonByBossId.set(Number(bossId), dungeon));
  });

  const rows = [];
  const missing = [];

  for (const localMonster of ALL_DATA) {
    let source = null;
    let sourceId = null;

    if (localMonster.type === 'archi') {
      sourceId = archIdByName.get(normalize(localMonster.name));
      source = sourceId ? monsterById.get(sourceId) : null;
    } else {
      source = monsters.find(monster => normalize(monster.name?.fr) === normalize(localMonster.name));
      sourceId = source?.id;
    }

    let subareaIds = source?.subareas || [];
    const dungeon = sourceId ? dungeonByBossId.get(Number(sourceId)) : null;
    if (!subareaIds.length && dungeon?.subarea) {
      subareaIds = [dungeon.subarea];
    }

    const location = buildLocation(subareaIds, subareaById, areaById);
    if (!location.zones.length && !location.subzones.length) {
      missing.push({
        id: localMonster.id,
        name: localMonster.name,
        type: localMonster.type,
        sourceId: sourceId || null
      });
      continue;
    }

    rows.push({
      id: localMonster.id,
      name: localMonster.name,
      type: localMonster.type,
      zones: location.zones,
      subzones: location.subzones,
      dofusdbId: sourceId || null
    });
  }

  const lines = [
    '// Generated from DofusDB + Frigost Dofus 3.0 data.',
    '// Run `node scripts/build_monster_zones.js` to refresh after a game data update.',
    'export const MONSTER_ZONE_META = {'
  ];

  for (const row of rows) {
    lines.push(`  ${row.id}: ${JSON.stringify({ zones: row.zones, subzones: row.subzones, dofusdbId: row.dofusdbId })},`);
  }

  lines.push('};');
  lines.push('');
  lines.push('export function getMonsterZones(monsterId) {');
  lines.push('  const meta = MONSTER_ZONE_META[Number(monsterId)];');
  lines.push('  return meta?.zones?.length ? meta.zones : meta?.subzones || [];');
  lines.push('}');
  lines.push('');
  lines.push('export function getMonsterZoneMeta(monsterId) {');
  lines.push('  return MONSTER_ZONE_META[Number(monsterId)] || null;');
  lines.push('}');
  lines.push('');
  lines.push('export function getMonsterSubzones(monsterId) {');
  lines.push('  const meta = MONSTER_ZONE_META[Number(monsterId)];');
  lines.push('  return meta?.subzones || [];');
  lines.push('}');
  lines.push('');
  lines.push('export function getMonsterPrimaryZone(monsterId) {');
  lines.push("  return getMonsterZones(monsterId)[0] || 'Zone inconnue';");
  lines.push('}');
  lines.push('');
  lines.push('export function getMonsterPrimarySubzone(monsterId) {');
  lines.push("  return getMonsterSubzones(monsterId)[0] || '';");
  lines.push('}');
  lines.push('');
  lines.push('export function getAvailableMonsterZones(monsters = []) {');
  lines.push('  const zones = new Set();');
  lines.push('  monsters.forEach(monster => {');
  lines.push('    getMonsterZones(monster.id).forEach(zone => zones.add(zone));');
  lines.push('  });');
  lines.push("  return [...zones].sort((a, b) => a.localeCompare(b, 'fr'));");
  lines.push('}');
  lines.push('');
  lines.push("export function getAvailableMonsterSubzones(monsters = [], zone = 'all') {");
  lines.push('  const subzones = new Set();');
  lines.push('  monsters.forEach(monster => {');
  lines.push('    const zones = getMonsterZones(monster.id);');
  lines.push("    if (zone && zone !== 'all' && zone !== 'unknown' && !zones.includes(zone)) return;");
  lines.push('    getMonsterSubzones(monster.id).forEach(subzone => subzones.add(subzone));');
  lines.push('  });');
  lines.push("  return [...subzones].sort((a, b) => a.localeCompare(b, 'fr'));");
  lines.push('}');

  await writeFile(new URL('../data/monsterZones.js', import.meta.url), `${lines.join('\n')}\n`, 'utf8');

  const known = rows.length;
  console.log(JSON.stringify({
    total: ALL_DATA.length,
    known,
    missingCount: missing.length,
    missingByType: missing.reduce((acc, row) => {
      acc[row.type] = (acc[row.type] || 0) + 1;
      return acc;
    }, {}),
    missing: missing.slice(0, 80)
  }, null, 2));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
