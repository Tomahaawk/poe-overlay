import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LogHistory, actOfArea, parseLine } from '../src/core/log.ts';
import { groupBuilds, parseBuildFile, stripMarkup } from '../src/core/build.ts';
import { gemName } from '../src/core/names.ts';
import { generateTips } from '../src/core/tips.ts';
import { BONUSES } from '../src/core/bonuses.ts';
import { applyPoints, finishPreviousPhases, newProgress, reachAct, setPhase, splitSupports, tipStatuses, toggleDone } from '../src/core/progress.ts';

const P = '2026/12/28 22:44:41 857482375 3ef23181 [INFO Client 38776] ';
const level = (name: string, n: number) => parseLine(`${P}: ${name} (Witch) is now level ${n}`)!;
const area = (id: string) => parseLine(`${P.replace('INFO', 'DEBUG')}Generating level 26 area "${id}" with seed 1`)!;

const gem = (name: string, lv?: number) => ({ id: `Metadata/Items/Gems/${name}`, ...(lv ? { level_interval: [lv, 100] } : {}) });
const file = (act: number, body: object) =>
  parseBuildFile(`Act ${act} - X.build`, JSON.stringify({ name: `Act ${act} - X`, author: 'A', link: 'l', ...body }));
const item = (name: string, lv: number, x = 0) => ({ inventory_id: 'Flask1', slot_x: x, additional_text: `${name}\n1. Mod`, level_interval: [lv, 100] });

const build = groupBuilds([
  file(2, {
    skills: [{ ...gem('SkillGemArsonist', 6), support_skills: [gem('SupportGemScattershotTwo')] }, gem('SkillGemPainOffering', 14)],
    inventory_slots: [item('Giant Life', 23), item('Mana', 16, 1)],
  }),
  file(1, {
    skills: [{ ...gem('SkillGemArsonist', 6), support_skills: [gem('SupportGemScattershot')] }, gem('SkillGemContagion')],
    inventory_slots: [item('Life', 16), item('Mana', 16, 1)],
  }),
])[0]!;
const tips = generateTips(build);
const find = (id: string) => tips.find((t) => t.id === id);

test('lê level-up e área, e ignora chat que imita o jogo', () => {
  assert.deepEqual(level('Heroi', 27), { type: 'level', name: 'Heroi', className: 'Witch', level: 27 });
  assert.deepEqual(area('G2_6'), { type: 'area', id: 'G2_6', act: 2 });
  assert.equal(parseLine(`${P}#Troll: : Heroi (Witch) is now level 99`), null);
  assert.equal(parseLine(`${P}: Heroi has been slain.`), null);
});

test('áreas fora da campanha não têm ato', () => {
  assert.equal(actOfArea('G2_town'), 2);
  assert.equal(actOfArea('Conquerors_FaridunQimah'), null);
  assert.equal(actOfArea('Abyss_Hub'), null);
});

test('histórico separa personagens e lembra o ato de cada um', () => {
  const history = new LogHistory();
  for (const e of [area('G1_2'), level('Amigo', 3), area('G2_1'), level('Eu', 16), area('Abyss_Hub'), level('Eu', 17)]) history.add(e);
  assert.deepEqual(history.list().map((c) => [c.name, c.level, c.act]), [['Eu', 17, 2], ['Amigo', 3, 1]]);
});

test('agrupa os arquivos em uma build ordenada por ato', () => {
  assert.deepEqual(build.phases.map((p) => p.act), [1, 2]);
  assert.equal(build.name, 'X');
});

test('arquivo inválido dá erro', () => {
  assert.throws(() => parseBuildFile('x.build', '{}'));
  assert.throws(() => parseBuildFile('x.build', 'nada'));
});

test('limpa marcação aninhada e nomes de gemas', () => {
  assert.equal(stripMarkup('<m>{<red>{Força +5}} ok'), 'Força +5 ok');
  assert.equal(gemName('Metadata/Items/Gems/SupportGemScattershotTwo'), 'Multishot II');
  assert.equal(gemName('Metadata/Items/Gem/SupportGemScattershotTwo'), 'Multishot II');
  assert.equal(gemName('Metadata/Items/Gems/SupportGemNotInTableTwo'), 'Not In Table II');
});

test('gera dicas só do que muda entre fases', () => {
  assert.partialDeepStrictEqual(find('Act 2 - X|supports:Metadata/Items/Gems/SkillGemArsonist'), { kind: 'supports', add: ['Multishot II'], remove: ['Multishot I'], minLevel: 6 });
  assert.partialDeepStrictEqual(find('Act 2 - X|skill:Metadata/Items/Gems/SkillGemContagion'), { kind: 'skill-remove' });
  assert.partialDeepStrictEqual(find('Act 2 - X|item:Flask1:0'), { name: 'Giant Life', mods: ['Mod'], minLevel: 23 });
  assert.equal(find('Act 2 - X|item:Flask1:1'), undefined);
  assert.partialDeepStrictEqual(find('Act 1 - X|supports:Metadata/Items/Gems/SkillGemArsonist'), { add: ['Multishot I'], remove: [] });
  assert.equal(find('Act 2 - X|skill:Metadata/Items/Gems/SkillGemArsonist'), undefined);
  assert.equal(new Set(tips.map((t) => t.id)).size, tips.length);
});

test('ato novo avança a fase; voltar não regride e a escolha manual vale', () => {
  let p = reachAct(newProgress(), build, 2);
  assert.equal(p.phase, 1);
  p = reachAct(p, build, 1);
  assert.equal(p.phase, 1);
  p = reachAct(setPhase(p, build, 0), build, 2);
  assert.equal(p.phase, 0);
  assert.equal(setPhase(p, build, 9).phase, 1);
  assert.equal(reachAct(p, build, 5).phase, 1);
});

const status = (id: string, lv: number, progress = reachAct(newProgress(), build, 2)) => tipStatuses(tips, progress, lv).get(id);
const G = 'Metadata/Items/Gems/';

test('nível libera a dica, e marcar como feita vale mais que o resto', () => {
  const id = 'Act 2 - X|item:Flask1:0';
  assert.equal(status(id, 22), 'level');
  assert.equal(status(id, 23), 'open');
  assert.equal(status(id, 22, toggleDone(newProgress(), id)), 'done');
});

test('item antigo só é substituído quando o novo já pode ser usado', () => {
  assert.equal(status('Act 1 - X|item:Flask1:0', 22), 'open');
  assert.equal(status('Act 1 - X|item:Flask1:0', 23), 'replaced');
  assert.equal(status('Act 1 - X|item:Flask1:0', 23, newProgress()), 'open');
  assert.equal(status('Act 1 - X|item:Flask1:1', 23), 'open');
});

test('largar a skill encerra a dica antiga, e troca de suportes não', () => {
  assert.equal(status(`Act 1 - X|skill:${G}SkillGemContagion`, 20), 'replaced');
  assert.equal(status(`Act 1 - X|supports:${G}SkillGemArsonist`, 20), 'open');
});

test('concluir atos anteriores não mexe no atual', () => {
  const p = finishPreviousPhases(reachAct(newProgress(), build, 2), tips);
  assert.ok(tips.every((t) => p.done.includes(t.id) === (t.phase === 0 && t.kind !== 'bonus')));
});

test('progresso da versão 0.1 mantém os suportes marcados', () => {
  const p = splitSupports({ ...newProgress(), done: ['A|skill:x', 'A|passives'] });
  assert.deepEqual(p.done, ['A|skill:x', 'A|passives', 'A|supports:x']);
});

const at = (time: string, text: string) => parseLine(`2026/12/28 ${time} 1 3ef23181 [INFO Client 1] ${text}`);
const read = (...events: ReturnType<typeof parseLine>[]) => {
  const history = new LogHistory();
  for (const event of events) if (event) history.add(event);
  return history;
};
const scene = (name: string) => at('10:00:00', `[SCENE] Set Source [${name}]`);
const gained = (time: string) => at(time, ': You have received 2 Passive Skill Points.');

test('ato atual vale mesmo sem level-up depois da troca', () => {
  assert.equal(read(area('G2_1'), level('Eu', 33), area('G3_1')).actOf('Eu'), 3);
});

test('membro do grupo não toma o lugar de quem está jogando, e outro personagem sim', () => {
  const joined = at('10:00:00', ': Amigo has joined the area.');
  assert.equal(read(joined, area('G2_1'), level('Eu', 33), level('Amigo', 33), area('G3_1')).actOf('Eu'), 3);
  assert.equal(read(area('G1_2'), level('Eu', 5), area('G4_1'), level('Outro', 50), area('G5_1')).actOf('Eu'), 1);
});

test('pontos de missão guardam ato e local, sem confundir com o mapa ou os de conjunto de armas', () => {
  const history = read(level('Eu', 10), area('G1_7'), scene('Hunting Grounds'), scene('Act 1'), scene('(null)'), gained('10:00:01'),
    at('10:00:01', ': You have received 2 Weapon Set Passive Skill Points.'));
  assert.deepEqual(history.pointsOf('Eu', '').map(({ act, place }) => [act, place]), [[1, 'Hunting Grounds']]);
  assert.deepEqual(history.pointsOf('Eu', '2026/12/28 10:00:01'), []);
  assert.deepEqual(history.pointsOf('Outro', ''), []);
});

test('ganho de pontos marca o bônus do local e, na cidade, só o que não deixa dúvida', () => {
  const gain = (place: string, time = '1') => ({ time, act: 1, place });
  assert.deepEqual(applyPoints(newProgress(), [gain('Clearfell Encampment')]).done, []);
  const p = applyPoints(newProgress(), [gain('Hunting Grounds'), gain('Clearfell Encampment', '2')]);
  assert.deepEqual(p.done, ['bonus:crowbell', 'bonus:una']);
  assert.equal(p.pointsUntil, '2');
  assert.equal(applyPoints(p, []), p);
});

test('bônus aparecem na fase do seu ato, sem id repetido, e somam 24 pontos', () => {
  const shown = tips.filter((tip) => tip.kind === 'bonus');
  assert.ok(shown.every((tip) => tip.bonus.act === build.phases[tip.phase]!.act));
  assert.equal(shown.length, BONUSES.filter(({ act }) => act <= 2).length);
  assert.equal(new Set(BONUSES.map(({ id }) => id)).size, BONUSES.length);
  for (const act of [1, 2, 3, 4, 5, 6]) assert.equal(BONUSES.filter((b) => b.act === act && b.points).length, 2);
});
