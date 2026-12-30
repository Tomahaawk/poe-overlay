import type { Build, Gem, Item, Phase, Skill } from './build.ts';
import { BONUSES, type Bonus } from './bonuses.ts';
import { gemName } from './names.ts';

export type TipBody =
  | { kind: 'skill-add'; gem: string }
  | { kind: 'skill-remove'; gem: string }
  | { kind: 'supports'; gem: string; add: string[]; remove: string[] }
  | { kind: 'item'; slot: string; name: string; mods: string[] }
  | { kind: 'bonus'; bonus: Bonus };

export const CATEGORIES = ['skills', 'supports', 'items', 'bonuses'] as const;
export type Category = (typeof CATEGORIES)[number];

const CATEGORY: Record<TipBody['kind'], Category> = {
  'skill-add': 'skills', 'skill-remove': 'skills', supports: 'supports', item: 'items', bonus: 'bonuses',
};
export const categoryOf = (tip: TipBody): Category => CATEGORY[tip.kind];

export type Tip = TipBody & {
  id: string;
  phase: number;
  minLevel: number;
  /** Dicas com o mesmo assunto: a mais nova pode substituir a antiga. */
  subject: string;
};

const missingFrom = (gems: Gem[], other: Gem[]) => gems.filter((gem) => !other.some((o) => o.id === gem.id));
const slotKey = (item: Item) => `${item.slot}:${item.index}`;

type Draft = TipBody & { minLevel: number; subject: string };

function skillTips(phase: Phase, previous: Phase | undefined): Draft[] {
  const before = previous?.skills ?? [];
  const tips: Draft[] = [];
  for (const skill of phase.skills) {
    const old: Skill | undefined = before.find((s) => s.id === skill.id);
    const gem = gemName(skill.id);
    if (!old) tips.push({ kind: 'skill-add', gem, minLevel: skill.minLevel, subject: `skill:${skill.id}` });
    const add = missingFrom(skill.supports, old?.supports ?? []);
    const remove = missingFrom(old?.supports ?? [], skill.supports);
    if (add.length || remove.length) {
      tips.push({
        kind: 'supports',
        gem,
        add: add.map((s) => gemName(s.id)),
        remove: remove.map((s) => gemName(s.id)),
        minLevel: Math.max(skill.minLevel, ...add.map((s) => s.minLevel)),
        subject: `supports:${skill.id}`,
      });
    }
  }
  for (const skill of missingFrom(before, phase.skills)) {
    tips.push({ kind: 'skill-remove', gem: gemName(skill.id), minLevel: 0, subject: `skill:${skill.id}` });
  }
  return tips;
}

function phaseTips(phase: Phase, index: number, previous: Phase | undefined): Tip[] {
  const tips = skillTips(phase, previous);

  for (const item of phase.items) {
    const old = previous?.items.find((i) => slotKey(i) === slotKey(item));
    if (old?.name === item.name && old.mods.join('\n') === item.mods.join('\n')) continue;
    tips.push({
      kind: 'item', slot: item.slot, name: item.name, mods: item.mods,
      minLevel: item.minLevel, subject: `item:${slotKey(item)}`,
    });
  }

  return tips
    .map((tip) => ({ ...tip, id: `${phase.id}|${tip.subject}`, phase: index }))
    .sort((a, b) => a.minLevel - b.minLevel);
}

export const bonusId = (bonus: Bonus) => `bonus:${bonus.id}`;

/** Os bônus são do jogo, não da build; cada um aparece na primeira fase do seu ato. */
function bonusTips(build: Build): Tip[] {
  return BONUSES.flatMap((bonus) => {
    const phase = build.phases.findIndex(({ act }) => act === bonus.act);
    return phase === -1 ? [] : [{ kind: 'bonus' as const, bonus, id: bonusId(bonus), phase, minLevel: 0, subject: bonusId(bonus) }];
  });
}

export function generateTips(build: Build): Tip[] {
  return [...build.phases.flatMap((phase, index) => phaseTips(phase, index, build.phases[index - 1])), ...bonusTips(build)];
}
