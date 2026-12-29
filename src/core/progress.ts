import type { Build } from './build.ts';
import { extraId, type Tip } from './tips.ts';

export interface Progress {
  phase: number;
  /** Maior ato já visto; só um ato maior avança a fase, então a escolha manual é respeitada. */
  seenAct: number;
  done: string[];
  /** Passivas que o log mostrou sendo alocadas. */
  passives: string[];
  /** Horário da última passiva lida, para não remarcar o que o jogador desmarcou. */
  passivesUntil: string;
}

/** `level`: espera um nível maior. `replaced`: uma dica mais nova já cobre o mesmo assunto. */
export type TipStatus = 'open' | 'level' | 'done' | 'replaced';

export const newProgress = (): Progress => ({ phase: 0, seenAct: 0, done: [], passives: [], passivesUntil: '' });

export function reachAct(progress: Progress, build: Build, act: number | null): Progress {
  if (act === null || act <= progress.seenAct) return progress;
  const phase = build.phases.findLastIndex((p) => p.act !== null && p.act <= act);
  return { ...progress, seenAct: act, phase: phase === -1 ? progress.phase : phase };
}

export function setPhase(progress: Progress, build: Build, phase: number): Progress {
  return { ...progress, phase: Math.min(Math.max(phase, 0), build.phases.length - 1) };
}

export function toggleDone(progress: Progress, tipId: string): Progress {
  const done = progress.done.includes(tipId)
    ? progress.done.filter((id) => id !== tipId)
    : [...progress.done, tipId];
  return { ...progress, done };
}

export function finishPreviousPhases(progress: Progress, tips: Tip[]): Progress {
  const previous = tips.filter((tip) => tip.phase < progress.phase).map((tip) => tip.id);
  return { ...progress, done: [...new Set([...progress.done, ...previous])] };
}

function replaces(newer: Tip, older: Tip): boolean {
  if (newer.phase <= older.phase) return false;
  // Largar uma skill também encerra os suportes dela.
  if (newer.kind === 'skill-remove') return older.subject.replace(/^supports:/, 'skill:') === newer.subject;
  // Uma troca de suportes lista só a diferença, então não cobre a troca anterior.
  return newer.kind !== 'supports' && newer.subject === older.subject;
}

export function tipStatuses(tips: Tip[], progress: Progress, level: number): Map<string, TipStatus> {
  const available = tips.filter((tip) => tip.phase <= progress.phase && tip.minLevel <= level);
  const done = new Set(progress.done);
  return new Map(tips.map((tip) => {
    if (done.has(tip.id)) return [tip.id, 'done'];
    if (available.some((newer) => replaces(newer, tip))) return [tip.id, 'replaced'];
    return [tip.id, tip.minLevel > level ? 'level' : 'open'];
  }));
}

export function allocate(progress: Progress, tips: Tip[], events: { id: string; time: string }[]): Progress {
  const last = events.at(-1);
  if (!last) return progress;
  const ids = new Set(events.map((event) => event.id));
  const taken = tips.filter((tip) => tip.kind === 'passive-add' && ids.has(tip.passiveId)).map((tip) => tip.id);
  const extras = new Set([...ids].map(extraId));
  return {
    ...progress,
    done: [...new Set([...progress.done.filter((id) => !extras.has(id)), ...taken])],
    passives: [...new Set([...progress.passives, ...ids])],
    passivesUntil: last.time,
  };
}

/** Até a versão 0.2, cada fase tinha uma única dica de passivas; marca as que ela representava. */
export function splitPassives(progress: Progress, build: Build, tips: Tip[]): Progress {
  const finished = build.phases.flatMap((phase, index) => (progress.done.includes(`${phase.id}|passives`) ? [index] : []));
  if (!finished.length) return progress;
  const legacy = new Set(finished.map((index) => `${build.phases[index]!.id}|passives`));
  const split = tips.filter((tip) => finished.includes(tip.phase) && tip.subject.startsWith('passive:')).map((tip) => tip.id);
  return { ...progress, done: [...new Set([...progress.done.filter((id) => !legacy.has(id)), ...split])] };
}

/** Até a versão 0.1, os suportes faziam parte da dica da skill; preserva o que já foi marcado. */
export function splitSupports(progress: Progress): Progress {
  const supports = progress.done.filter((id) => id.includes('|skill:')).map((id) => id.replace('|skill:', '|supports:'));
  return { ...progress, done: [...new Set([...progress.done, ...supports])] };
}
