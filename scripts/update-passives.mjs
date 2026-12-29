// Uso: node scripts/update-passives.mjs <data.json de github.com/grindinggear/poe2-skilltree-export>
import { readFileSync, writeFileSync } from 'node:fs';

const { nodes } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
// Nos textos da GGG, [Chave|Texto] e [Texto] marcam termos com explicação.
const plain = (text) =>
  text.replace(/\[(?:[^\][|]*\|)?([^\][]*)\]/g, '$1').replace(/<[^<>{}]+>\{([^{}]*)\}/g, '$1').replace(/\s*\n\s*/g, ' ');
const rank = (node) => (node.isKeystone ? 0 : node.isNotable ? 1 : node.isGenericAttribute ? 3 : 2);

const entries = Object.values(nodes)
  .filter((node) => node.id && node.name)
  .map((node) => [node.id, { name: plain(node.name), rank: rank(node), ascendancy: Boolean(node.ascendancyId), stats: (node.stats ?? []).map(plain) }])
  .sort(([a], [b]) => (a < b ? -1 : 1));
writeFileSync(new URL('../src/data/passives.json', import.meta.url), `{\n${entries.map(([id, value]) => `${JSON.stringify(id)}: ${JSON.stringify(value)}`).join(',\n')}\n}\n`);
console.log(`${entries.length} passivas`);
