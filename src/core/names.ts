import table from '../data/gems.json' with { type: 'json' };

const NAMES: Partial<Record<string, string>> = table;
const TIERS: Record<string, string> = { Two: 'II', Three: 'III', Four: 'IV', Five: 'V' };

/** Aproxima o nome de uma gema que ainda não está na tabela, por exemplo depois de um patch. */
function guessName(key: string): string {
  const words = key
    .replace(/^(SkillGem|SupportGem)/, '')
    .replace(/_+$/, '')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .split(' ');
  const tier = words.length > 1 ? TIERS[words.at(-1)!] : undefined;
  if (tier) words[words.length - 1] = tier;
  return words.join(' ');
}

export function gemName(id: string): string {
  const key = id.replace(/^.*\//, '');
  return NAMES[key] ?? guessName(key);
}
