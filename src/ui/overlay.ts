import { UI } from '../core/i18n.ts';
import { DEFAULT_MAX_HEIGHT } from '../core/size.ts';
import { CATEGORIES } from '../core/tips.ts';
import type { Api, OverlayState, TipItem } from '../shared.ts';

declare const api: Api;

const TABS = [...CATEGORIES, 'passives'] as const;
const LOCKED_TIPS = 4;
const LOCKED_DETAILS = 3;
const RESIZE_SLACK = 12;
const NOTICE_MS = 6000;
const panel = document.querySelector<HTMLElement>('#panel')!;
const grip = document.querySelector<HTMLElement>('#grip')!;

let state: OverlayState;
let category: (typeof TABS)[number] = 'skills';
let viewed = 0;
let notice: { tip: TipItem; done: boolean } | null = null;
let noticeTimer: number | undefined;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

function button(className: string, action: () => void, ...children: (Node | string)[]): HTMLButtonElement {
  const node = el('button', className, ...children);
  node.onclick = action;
  return node;
}

const isOpen = (tip: TipItem) => tip.status === 'open';
const openIn = (phase: number) => state.phases[phase]?.tips.filter(isOpen).length ?? 0;
const badge = (count: number, late = false) => (count ? [el('span', late ? 'badge late' : 'badge', String(count))] : []);

function show(change: () => void): void {
  change();
  panel.querySelector('.list')?.scrollTo(0, 0);
  draw();
}

function toggle(tip: TipItem): void {
  notice = { tip, done: tip.status !== 'done' };
  clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => { notice = null; draw(); }, NOTICE_MS);
  api.toggleTip(tip.id);
}

function tipNode(tip: TipItem, detailLimit = Infinity): HTMLElement {
  const t = UI[state.language];
  const content = el('span', 'content', el('b', '', tip.title), ...tip.details.slice(0, detailLimit).map((d) => el('small', '', d)));
  if (tip.status === 'level') content.prepend(el('small', 'level', `${t.level} ${tip.minLevel}`));
  if (!state.unlocked) return el('div', `tip ${tip.status}`, content);
  const node = button(`tip ${tip.status}`, () => toggle(tip), el('span', 'check', tip.status === 'done' ? '✓' : ''), content);
  node.setAttribute('role', 'checkbox');
  node.setAttribute('aria-checked', String(tip.status === 'done'));
  return node;
}

function section(title: string, tips: TipItem[]): HTMLElement[] {
  return tips.length ? [el('h2', '', `${title} (${tips.length})`), ...tips.map((tip) => tipNode(tip))] : [];
}

function header(): HTMLElement {
  const t = UI[state.language];
  const node = el('header', '', el('span', 'who', state.character && !state.problem ? `${state.character} · ${t.level} ${state.level}` : 'PoE Overlay'));
  if (!state.unlocked && !state.problem) node.append(el('span', 'phase', state.phases[state.phase]?.label ?? ''));
  if (state.unlocked) {
    const gear = button('', () => api.openSettings(), '⚙');
    gear.title = t.settings;
    node.append(gear);
  }
  return node;
}

function actRow(): HTMLElement {
  return el('nav', 'acts', ...state.phases.map((phase, index) => {
    const past = index < state.phase;
    const node = button(index === viewed ? 'selected' : '', () => show(() => (viewed = index)), phase.label, ...(past ? badge(openIn(index), true) : []));
    if (index === state.phase) {
      node.classList.add('current');
      node.title = UI[state.language].here;
    }
    node.setAttribute('aria-pressed', String(index === viewed));
    return node;
  }));
}

function categoryRow(tips: TipItem[]): HTMLElement {
  return el('nav', 'tabs', ...TABS.map((name) => {
    const count = tips.filter((tip) => tip.category === name && isOpen(tip)).length;
    const children = [UI[state.language][name], ...badge(count)];
    const className = name === category ? 'selected' : '';
    if (!state.unlocked) return el('span', className, ...children);
    const node = button(className, () => show(() => (category = name)), ...children);
    node.setAttribute('aria-pressed', String(name === category));
    return node;
  }));
}

/** O planner do jogo já destaca as passivas na árvore; o painel só ensina a abri-lo. */
function plannerGuide(): HTMLElement {
  const t = UI[state.language];
  return el('p', 'guide', t.planner, el('b', '', state.phases[viewed]?.fileName ?? ''), t.plannerResult);
}

function lockedBody(tips: TipItem[], limit: number): HTMLElement[] {
  if (category === 'passives') return [plannerGuide()];
  const t = UI[state.language];
  const open = tips.filter(isOpen);
  const next = tips.find((tip) => tip.status === 'level');
  const late = state.phases.slice(0, state.phase).reduce((sum, _phase, index) => sum + openIn(index), 0);
  const notes: string[] = [];
  if (open.length > limit) notes.push(`+${open.length - limit} ${t.more}`);
  if (late) notes.push(`${t.late}: ${late}`);
  return [
    ...open.slice(0, limit).map((tip) => tipNode(tip, LOCKED_DETAILS)),
    ...(open.length ? [] : [el('p', 'hint', tips.length ? (next ? t.later : t.allDone) : t.empty)]),
    ...(next && open.length < limit ? [tipNode(next, LOCKED_DETAILS)] : []),
    ...(notes.length ? [el('p', 'hint', `${notes.join(' · ')} · ${state.unlockKey}`)] : []),
  ];
}

function unlockedBody(tips: TipItem[]): HTMLElement[] {
  const t = UI[state.language];
  const withStatus = (status: TipItem['status']) => tips.filter((tip) => tip.status === status);
  const nodes: HTMLElement[] = [];
  if (viewed !== state.phase) nodes.push(button('wide', () => api.setPhase(viewed), t.moveHere));
  if (category === 'passives') return [...nodes, plannerGuide()];
  if (!tips.length) nodes.push(el('p', 'hint', t.empty));
  else if (!withStatus('open').length && !withStatus('level').length) nodes.push(el('p', 'hint', t.allDone));
  nodes.push(
    ...section(t.open, withStatus('open')),
    ...section(t.later, withStatus('level')),
    ...section(t.done, withStatus('done')),
    ...section(t.replaced, withStatus('replaced')),
  );
  if (category !== 'bonuses' && viewed === state.phase && state.phases.some((_phase, index) => index < state.phase && state.phases[index]!.tips.some((tip) => isOpen(tip) && tip.category !== 'bonuses'))) {
    nodes.push(button('wide', () => api.clearLate(), t.clearLate));
  }
  return nodes;
}

function noticeBar(): HTMLElement[] {
  if (!notice || !state.unlocked) return [];
  const t = UI[state.language];
  const { tip, done } = notice;
  const undo = () => {
    notice = null;
    clearTimeout(noticeTimer);
    api.toggleTip(tip.id);
  };
  const bar = el('div', 'notice', el('span', '', `${done ? `✓ ${t.marked}` : t.unmarked}: ${tip.title}`), button('', undo, t.undo));
  bar.setAttribute('role', 'status');
  return [bar];
}

function draw(): void {
  const list = panel.querySelector('.list');
  const scroll = list?.scrollTop ?? 0;
  const { width, height } = state.size;
  panel.className = state.unlocked ? 'unlocked' : '';
  panel.style.width = `${width}px`;
  panel.style.maxHeight = `${height ?? DEFAULT_MAX_HEIGHT}px`;
  // Destravado, a altura escolhida aparece inteira; travado, o painel encolhe até o conteúdo.
  panel.style.height = state.unlocked && height !== null ? `${height}px` : '';
  grip.title = UI[state.language].resize;
  if (state.problem) {
    panel.replaceChildren(header(), el('p', 'hint', UI[state.language][state.problem]));
  } else {
    const phaseTips = state.phases[viewed]?.tips ?? [];
    const tips = phaseTips.filter((tip) => tip.category === category);
    const body = el('div', 'list', ...(state.unlocked ? unlockedBody(tips) : lockedBody(tips, LOCKED_TIPS)));
    panel.replaceChildren(header(), ...(state.unlocked ? [actRow()] : []), categoryRow(phaseTips), body, ...noticeBar());
    // Travado não dá para rolar: mostra só as dicas que cabem e conta o resto.
    for (let limit = LOCKED_TIPS - 1; !state.unlocked && limit > 0 && body.scrollHeight > body.clientHeight; limit--) {
      body.replaceChildren(...lockedBody(tips, limit));
    }
    body.scrollTop = scroll;
  }
  api.setHeight(panel.offsetHeight);
}

grip.onpointerdown = (down) => {
  if (down.button !== 0) return;
  const start = { width: panel.offsetWidth, height: panel.offsetHeight, chosen: state.size.height };
  let vertical = false;
  grip.setPointerCapture(down.pointerId);
  grip.onpointermove = (move) => {
    const dy = move.screenY - down.screenY;
    // Alargar o painel não deve fixar a altura por causa de um tremor da mão.
    vertical ||= Math.abs(dy) > RESIZE_SLACK;
    api.resize({ width: start.width + move.screenX - down.screenX, height: vertical ? start.height + dy : start.chosen });
  };
  grip.onlostpointercapture = () => {
    grip.onpointermove = null;
    grip.onlostpointercapture = null;
    api.saveSize();
  };
};
grip.ondblclick = () => {
  api.resize(null);
  api.saveSize();
};

api.onOverlay((next) => {
  // Travado, o painel sempre mostra a fase atual; destravado, respeita o ato consultado.
  if (!next.unlocked || !state || next.phase !== state.phase) viewed = next.phase;
  if (!next.unlocked) notice = null;
  state = next;
  draw();
});
api.overlayReady();
