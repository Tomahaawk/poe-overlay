import type { Build, Gem, Item, Phase, Skill } from './build.ts';
import { gemName } from './names.ts';
import { byImportance } from './passives.ts';

export type TipBody =
  | { kind: 'passive-add' | 'passive-remove' | 'passive-extra'; passiveId: string }
  | { kind: 'skill-add'; gem: string }
  | { kind: 'skill-remove'; gem: string }
  | { kind: 'supports'; gem: string; add: string[]; remove: string[] }
  | { kind: 'item'; slot: string; name: string; mods: string[] };

export const CATEGORIES = ['skills', 'supports', 'items', 'passives'] as const;
export type Category = (typeof CATEGORIES)[number];

const CATEGORY: Record<TipBody['kind'], Category> = {
  'skill-add': 'skills', 'skill-remove': 'skills', supports: 'supports', item: 'items',
  'passive-add': 'passives', 'passive-remove': 'passives', 'passive-extra': 'passives',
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

  const oldPassives = previous?.passives ?? [];
  const passiveTip = (kind: 'passive-add' | 'passive-remove') => (passiveId: string) =>
    tips.push({ kind, passiveId, minLevel: 0, subject: `passive:${passiveId}` });
  oldPassives.filter((id) => !phase.passives.includes(id)).sort(byImportance).forEach(passiveTip('passive-remove'));
  phase.passives.filter((id) => !oldPassives.includes(id)).sort(byImportance).forEach(passiveTip('passive-add'));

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

export function generateTips(build: Build): Tip[] {
  return build.phases.flatMap((phase, index) => phaseTips(phase, index, build.phases[index - 1]));
}

/** Passivas que o jogador pegou e que nem a fase atual nem as seguintes usam. */
export function extraPassives(build: Build, phase: number, allocated: string[]): Tip[] {
  const planned = new Set(build.phases.slice(phase).flatMap((p) => p.passives));
  return allocated.filter((id) => !planned.has(id)).sort(byImportance).map((passiveId) => ({
    kind: 'passive-extra', passiveId, id: extraId(passiveId), phase, minLevel: 0, subject: extraId(passiveId),
  }));
}

export const extraId = (passiveId: string) => `extra:${passiveId}`;
