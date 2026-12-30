import type { Language } from './i18n.ts';

type Text = Record<Language, string>;

export interface Bonus {
  id: string;
  act: number;
  /** Local onde o bônus é ganho, com o nome que aparece no log. */
  area: string;
  reward: Text;
  how: Text;
  /** Dá pontos de passiva, o único bônus que o log registra. */
  points?: true;
}

const points = (id: string, act: number, area: string, pt: string, en: string): Bonus => ({
  id, act, area, points: true, reward: { pt: '+2 pontos de passiva', en: '+2 passive points' }, how: { pt, en },
});
const bonus = (id: string, act: number, area: string, reward: Text, how: Text): Bonus => ({ id, act, area, reward, how });
const same = (text: string): Text => ({ pt: text, en: text });
const kill = (boss: string): Text => ({ pt: `Derrote ${boss}`, en: `Kill ${boss}` });

/** Conferido em dezembro de 2026 (versão 1.0.1 do jogo) no Maxroll, no MaxDPS e no PoExile. */
export const BONUSES: Bonus[] = [
  bonus('beira', 1, 'Clearfell', same('+10% Cold Resistance'), kill('Beira of the Rotten Pack')),
  points('crowbell', 1, 'Hunting Grounds', 'Derrote The Crowbell', 'Kill The Crowbell'),
  bonus('king-in-the-mists', 1, 'Freythorn', same('+30 Spirit'), { pt: 'Complete os rituais e derrote The King in the Mists', en: 'Complete the rituals and kill The King in the Mists' }),
  points('una', 1, 'Ogham Farmlands', "Ache Una's Lute e entregue à Una na cidade", "Find Una's Lute and return it to Una in town"),
  bonus('candlemass', 1, 'Ogham Manor', { pt: '+20 de vida máxima', en: '+20 maximum Life' }, { pt: 'Derrote Candlemass, no 1º andar', en: 'Kill Candlemass, on the 1st floor' }),

  points('kabala', 2, 'Keth', 'Derrote Kabala, Constrictor Queen', 'Kill Kabala, Constrictor Queen'),
  bonus('relics', 2, 'Valley of the Titans', { pt: '+1 espaço de charm', en: '+1 Charm Slot' }, { pt: 'Leve ao altar a Kabala Clan Relic (Keth) e a Sun Clan Relic (The Bone Pits)', en: 'Bring the Kabala Clan Relic (Keth) and the Sun Clan Relic (The Bone Pits) to the altar' }),
  bonus('sekhemas', 2, 'Trial of the Sekhemas', { pt: '2 pontos de ascendência', en: '2 Ascendancy points' }, { pt: 'Complete a prova', en: 'Complete the trial' }),
  points('shambrin', 2, 'Deshar', 'Ache The Final Letter e entregue ao Shambrin na caravana', 'Find The Final Letter and bring it to Shambrin at the caravan'),
  bonus('garukhan', 2, 'The Spires of Deshar', same('+10% Lightning Resistance'), { pt: 'Clique no santuário Sisters of Garukhan', en: 'Click the Sisters of Garukhan shrine' }),

  points('silverfist', 3, 'Jungle Ruins', 'Derrote Mighty Silverfist', 'Kill Mighty Silverfist'),
  bonus('venom', 3, 'The Venom Crypts', { pt: 'Um bônus à escolha', en: 'One bonus of your choice' }, { pt: 'Leve o veneno ao Servi e escolha: 25% Stun Threshold, 30% Elemental Ailment Threshold ou 25% Mana Regeneration', en: 'Bring the venom to Servi and pick: 25% Stun Threshold, 30% Elemental Ailment Threshold or 25% Mana Regeneration' }),
  bonus('blackjaw', 3, "Jiquani's Machinarium", same('+10% Fire Resistance'), kill('Blackjaw, the Remnant')),
  bonus('ignagduk', 3, 'The Azak Bog', same('+30 Spirit'), kill('Ignagduk, the Bog Witch')),
  bonus('chaos', 3, 'The Temple of Chaos', { pt: '2 pontos de ascendência', en: '2 Ascendancy points' }, { pt: 'Complete a prova', en: 'Complete the trial' }),
  points('aggorat', 3, 'Aggorat', 'Consiga o Sacrificial Heart com os inimigos e use no altar de sangue', 'Get the Sacrificial Heart from enemies and use it at the blood altar'),

  bonus('kaimana', 4, 'Whakapanu Island', { pt: 'Um bônus de defesa à escolha', en: 'One defence bonus of your choice' }, { pt: 'Derrote Great White One, leve a Shark Fin ao Kaimana e escolha: 30% de Armour, Evasion e Energy Shield, ou o conjunto de Armour contra dano elemental, Deflection e recarga mais rápida', en: 'Kill Great White One, bring the Shark Fin to Kaimana and pick: 30% Armour, Evasion and Energy Shield, or the set with Armour against elemental damage, Deflection and faster recharge' }),
  bonus('justice', 4, 'Abandoned Prison', { pt: '30% de recuperação dos frascos', en: '30% Flask recovery' }, { pt: 'Na estátua Goddess of Justice, escolha vida ou mana', en: 'At the Goddess of Justice statue, pick life or mana' }),
  points('omniphobia', 4, "Journey's End", 'Derrote Omniphobia, Fear Manifest e termine a missão', 'Kill Omniphobia, Fear Manifest and finish the quest'),
  bonus('silent-hall', 4, 'Eye of Hinekora', { pt: '+5% de mana máxima', en: '+5% maximum Mana' }, { pt: 'Preste homenagem no Silent Hall', en: 'Pay your respects at the Silent Hall' }),
  bonus('tawhoa', 4, 'Halls of the Dead', { pt: "Tawhoa's Test", en: "Tawhoa's Test" }, { pt: 'Escolha: +5 Dexterity ou +5% Lightning Resistance', en: 'Pick: +5 Dexterity or +5% Lightning Resistance' }),
  bonus('tasalio', 4, 'Halls of the Dead', { pt: "Tasalio's Test", en: "Tasalio's Test" }, { pt: 'Escolha: +5 Intelligence ou +5% Cold Resistance', en: 'Pick: +5 Intelligence or +5% Cold Resistance' }),
  bonus('ngamahu', 4, 'Halls of the Dead', { pt: "Ngamahu's Test", en: "Ngamahu's Test" }, { pt: 'Escolha: +5 Strength ou +5% Fire Resistance', en: 'Pick: +5 Strength or +5% Fire Resistance' }),
  points('yama', 4, 'Trial of the Ancestors', 'Derrote Yama the White e termine a missão', 'Kill Yama the White and finish the quest'),

  bonus('cisterns', 5, 'The Cisterns', { pt: '+5% de vida máxima', en: '+5% maximum Life' }, { pt: 'Destrua os ninhos e consiga o Mysterious Vial', en: 'Destroy the nests and get the Mysterious Vial' }),
  points('thrax', 5, 'The Grand Arena', 'Derrote Thrax e termine a missão', 'Kill Thrax and finish the quest'),
  bonus('blight', 5, 'Blighted Crypt', same('+40 Spirit'), { pt: 'Derrote Heart of the Blight e use o Gemcrust Skull', en: 'Kill Heart of the Blight and use the Gemcrust Skull' }),
  points('armando', 5, 'Den of Pleasure', 'Derrote Armando, the Showman', 'Kill Armando, the Showman'),

  points('oriana', 6, "Oriana's Dream", 'Derrote Oriana, the Fractured', 'Kill Oriana, the Fractured'),
  points('doryani', 6, 'Ziggurat Refuge', 'Termine a campanha e fale com Doryani', 'Finish the campaign and talk to Doryani'),
];
