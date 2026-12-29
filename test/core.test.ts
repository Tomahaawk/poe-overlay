import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LogHistory, actOfArea, parseLine } from '../src/core/log.ts';
import { groupBuilds, parseBuildFile, stripMarkup } from '../src/core/build.ts';
import { gemName } from '../src/core/names.ts';
import { generateTips } from '../src/core/tips.ts';
import { finishPreviousPhases, newProgress, reachAct, setPhase, splitSupports, tipStatuses, toggleDone } from '../src/core/progress.ts';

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
  assert.ok(tips.every((t) => p.done.includes(t.id) === (t.phase === 0)));
});

test('progresso da versão 0.1 mantém os suportes marcados', () => {
  const p = splitSupports({ ...newProgress(), done: ['A|skill:x', 'A|passives'] });
  assert.deepEqual(p.done, ['A|skill:x', 'A|passives', 'A|supports:x']);
});
