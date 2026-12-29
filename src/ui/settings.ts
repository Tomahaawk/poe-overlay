import { UI, type Language } from '../core/i18n.ts';
import type { Api, SettingsForm, SettingsState } from '../shared.ts';

declare const api: Api;

const form = document.querySelector<HTMLFormElement>('#form')!;
let state: SettingsState;
let draft: SettingsForm;
let reset: 'idle' | 'asking' | 'done' = 'idle';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const error = (message: string) => el('p', { className: 'error' }, message);

function select(options: [string, string][], value: string, onChange: (value: string) => void): HTMLSelectElement {
  const node = el('select', { onchange: () => onChange(node.value) }, ...options.map(([v, label]) => el('option', { value: v }, label)));
  node.value = value;
  return node;
}

function textInput(key: 'logPath' | 'buildDir' | 'toggleKey' | 'unlockKey'): HTMLInputElement {
  const node = el('input', { value: draft[key], spellcheck: false, oninput: () => (draft[key] = node.value.trim()) });
  return node;
}

/** Aplica já o caminho escolhido, para as listas de builds e personagens refletirem ele. */
async function browse(kind: 'log' | 'builds'): Promise<void> {
  const path = await api.browse(kind);
  if (!path) return;
  draft[kind === 'log' ? 'logPath' : 'buildDir'] = path;
  await apply();
}

async function apply(): Promise<void> {
  state = await api.applySettings(draft);
  draft = { ...state.form };
  draw();
}

const isComplete = () =>
  state.logFound && !state.badKeys.length && state.builds.some((b) => b.id === state.form.buildId) && state.form.character !== '';

function setReset(value: typeof reset): void {
  reset = value;
  draw();
  if (value === 'asking') form.querySelector<HTMLButtonElement>('#cancel-reset')?.focus();
}

/** Age sobre o personagem e a build salvos, não sobre a escolha ainda não salva. */
function resetSection(): HTMLElement[] {
  const t = UI[draft.language];
  const { character, buildId } = state.form;
  if (!character || !state.builds.some((b) => b.id === buildId)) return [];
  const label = `${t.reset} (${character})`;
  if (reset !== 'asking') {
    return [
      el('button', { type: 'button', onclick: () => setReset('asking') }, label),
      ...(reset === 'done' ? [el('p', { className: 'note', role: 'status' }, `✓ ${t.resetDone}`)] : []),
    ];
  }
  const confirm = async () => {
    await api.resetProgress();
    setReset('done');
  };
  return [el('div', { className: 'confirm' },
    el('b', {}, label),
    el('p', {}, t.resetWarning),
    el('div', { className: 'row' },
      el('button', { type: 'button', id: 'cancel-reset', onclick: () => setReset('idle') }, t.cancel),
      el('button', { type: 'button', className: 'danger', onclick: () => void confirm() }, t.confirmReset)),
  )];
}

function draw(): void {
  const t = UI[draft.language];
  const pathRow = (key: 'logPath' | 'buildDir', kind: 'log' | 'builds') =>
    el('div', { className: 'row' }, textInput(key), el('button', { type: 'button', onclick: () => void browse(kind) }, t.browse));
  const empty: [string, string] = ['', t.choose];

  form.replaceChildren(
    el('label', {}, t.language, select([['pt', 'Português'], ['en', 'English']], draft.language, (v) => { draft.language = v as Language; draw(); })),
    el('label', {}, t.logPath, pathRow('logPath', 'log')),
    ...(state.logFound ? [] : [error(t.noLog)]),
    el('label', {}, t.buildDir, pathRow('buildDir', 'builds')),
    ...(state.builds.length ? [] : [error(t.noBuilds)]),
    ...(state.badFiles.length ? [error(`${t.badFiles} ${state.badFiles.join(', ')}`)] : []),
    el('label', {}, t.build, select([empty, ...state.builds.map((b): [string, string] => [b.id, b.label])], draft.buildId, (v) => (draft.buildId = v))),
    el('label', {}, t.character, select(
      [empty, ...state.characters.map((c): [string, string] => [c.name, `${c.name} · ${c.className} · ${t.level} ${c.level}`])],
      draft.character, (v) => (draft.character = v),
    )),
    ...(state.logFound && !state.characters.length ? [error(t.noCharacters)] : []),
    el('label', {}, t.toggleKey, textInput('toggleKey')),
    el('label', {}, t.unlockKey, textInput('unlockKey')),
    ...(state.badKeys.length ? [error(`${t.badKeys} ${state.badKeys.join(', ')}`)] : []),
    el('button', { className: 'primary' }, t.save),
    ...resetSection(),
    el('button', { type: 'button', onclick: () => api.quit() }, t.quit),
    el('p', { className: 'note' }, t.privacy),
    el('p', { className: 'note' }, t.disclaimer),
  );
}

form.onsubmit = async (event) => {
  event.preventDefault();
  await apply();
  if (isComplete()) api.closeSettings();
};

void api.getSettings().then((loaded) => {
  state = loaded;
  draft = { ...loaded.form };
  draw();
});
