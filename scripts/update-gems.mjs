// Uso: node scripts/update-gems.mjs <skill_gems.json de github.com/repoe-fork/poe2>
import { readFileSync, writeFileSync } from 'node:fs';

const table = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const names = {};
for (const [id, gem] of Object.entries(table)) {
  const name = gem.base_item?.display_name;
  if (!name) continue;
  // As pastas "Gem" e "Gems" variam entre fontes; só o fim do ID é estável.
  const key = id.split('/').pop();
  if (names[key] && names[key] !== name) throw new Error(`${key}: "${names[key]}" e "${name}"`);
  names[key] = name;
}
const sorted = Object.fromEntries(Object.entries(names).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(new URL('../src/data/gems.json', import.meta.url), JSON.stringify(sorted, null, 1) + '\n');
console.log(`${Object.keys(sorted).length} gemas`);
