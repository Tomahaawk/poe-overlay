import { BrowserWindow, app, dialog, globalShortcut, ipcMain, screen } from 'electron';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { groupBuilds, parseBuildFile, type Build, type ParsedFile } from '../core/build.ts';
import { tipText } from '../core/i18n.ts';
import { isSafeShortcut } from '../core/keys.ts';
import { LogHistory, parseLine } from '../core/log.ts';
import { applyPoints, finishPreviousPhases, newProgress, reachAct, setPhase, tipStatuses, toggleDone, type Progress } from '../core/progress.ts';
import { DEFAULT_MAX_HEIGHT, DEFAULT_SIZE, clampSize, type PanelSize } from '../core/size.ts';
import { categoryOf, generateTips, type Tip } from '../core/tips.ts';
import type { OverlayState, SettingsForm, SettingsState, TipItem } from '../shared.ts';
import { findLog } from './detect.ts';
import { loadConfig, saveConfig, type Config } from './store.ts';
import { Tail } from './tail.ts';

const MARGIN = 16;
const RELOAD_MS = 3000;

let config: Config;
let configPath: string;
let overlay: BrowserWindow;
let settings: BrowserWindow | null = null;
let unlocked = false;
let builds: Build[] = [];
let badFiles: string[] = [];
let badKeys: string[] = [];
let tips: Tip[] = [];
let history = new LogHistory();
let tail: Tail | null = null;
let logFound = false;

const build = () => builds.find((b) => b.id === config.buildId);
const workArea = () => screen.getDisplayMatching(overlay.getBounds()).workArea;
const panelSize = () => clampSize(config.size, workArea());
const progressKey = () => `${config.character}|${config.buildId}`;
const progress = (): Progress => ({ ...newProgress(), ...config.progress[progressKey()] });

function changeProgress(change: (current: Progress, build: Build) => Progress): void {
  const current = build();
  if (!current || !config.character) return;
  const before = progress();
  const after = change(before, current);
  if (after !== before) {
    config.progress[progressKey()] = after;
    saveConfig(configPath, config);
  }
  render();
}

function overlayState(): OverlayState {
  const current = build();
  const level = history.get(config.character)?.level ?? 1;
  const saved = progress();
  const statuses = tipStatuses(tips, saved, level);
  const item = (tip: Tip): TipItem => ({
    ...tipText(tip, config.language), id: tip.id, minLevel: tip.minLevel, category: categoryOf(tip), status: statuses.get(tip.id)!,
  });
  return {
    language: config.language,
    unlocked,
    size: panelSize(),
    unlockKey: config.unlockKey,
    problem: !logFound ? 'noLog' : !current || !config.character ? 'setup' : null,
    character: config.character,
    level,
    phases: current?.phases.map((p, index) => ({
      label: p.act === null ? p.name : `Act ${p.act}`,
      fileName: p.name,
      tips: tips.filter((tip) => tip.phase === index).map(item),
    })) ?? [],
    phase: saved.phase,
  };
}

function render(): void {
  if (!overlay.isDestroyed()) overlay.webContents.send('overlay', overlayState());
}

async function loadBuilds(): Promise<void> {
  const files: ParsedFile[] = [];
  badFiles = [];
  const names = await readdir(config.buildDir).catch(() => []);
  for (const name of names.filter((n) => n.toLowerCase().endsWith('.build'))) {
    try {
      files.push(parseBuildFile(name, await readFile(join(config.buildDir, name), 'utf8')));
    } catch {
      badFiles.push(name);
    }
  }
  builds = groupBuilds(files);
  const current = build();
  tips = current ? generateTips(current) : [];
}

async function loadLog(): Promise<void> {
  tail?.stop();
  history = new LogHistory();
  let live = false;
  const next = new Tail(config.logPath, (lines) => {
    if (tail !== next) return;
    let changed = false;
    for (const line of lines) {
      const event = parseLine(line);
      if (!event) continue;
      history.add(event);
      changed = true;
    }
    if (live && changed) followLog();
  });
  tail = next;
  try {
    await next.read();
    logFound = true;
  } catch {
    logFound = false;
  }
  live = true;
  next.follow();
}

/** Aplica ao progresso o ato e os pontos de missão que o log mostra para o personagem. */
function followLog(): void {
  changeProgress((p, b) => applyPoints(reachAct(p, b, history.actOf(config.character)), history.pointsOf(config.character, p.pointsUntil)));
  render();
}

function setUnlocked(value: boolean): void {
  unlocked = value;
  overlay.setIgnoreMouseEvents(!value);
  if (value) overlay.showInactive();
  render();
}

function registerKeys(): void {
  globalShortcut.unregisterAll();
  badKeys = [];
  const register = (key: string, action: () => void) => {
    try {
      if (isSafeShortcut(key) && globalShortcut.register(key, action)) return;
    } catch {
      // Combinação que o Electron não reconhece.
    }
    badKeys.push(key);
  };
  register(config.toggleKey, () => (overlay.isVisible() ? overlay.hide() : overlay.showInactive()));
  register(config.unlockKey, () => setUnlocked(!unlocked));
}

const webPreferences = { preload: join(import.meta.dirname, 'preload.cjs'), sandbox: true, contextIsolation: true };

function startPosition(): { x: number; y: number } {
  const saved = config.position;
  if (saved) {
    const { workArea } = screen.getDisplayNearestPoint(saved);
    const visible = saved.x + config.size.width > workArea.x && saved.x < workArea.x + workArea.width
      && saved.y >= workArea.y && saved.y < workArea.y + workArea.height;
    if (visible) return saved;
  }
  const { workArea } = screen.getPrimaryDisplay();
  return { x: workArea.x + MARGIN, y: workArea.y + Math.round(workArea.height * 0.2) };
}

function createOverlay(): void {
  overlay = new BrowserWindow({
    ...startPosition(), width: config.size.width, height: 120,
    frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false,
    skipTaskbar: true, focusable: false, alwaysOnTop: true, hasShadow: false, show: false, title: 'PoE Overlay',
    webPreferences,
  });
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.setIgnoreMouseEvents(true);
  overlay.on('moved', () => {
    const { x, y } = overlay.getBounds();
    config.position = { x, y };
    saveConfig(configPath, config);
  });
  overlay.on('closed', () => app.quit());
  overlay.once('ready-to-show', () => overlay.showInactive());
  const load = () => void overlay.loadFile(join(import.meta.dirname, 'overlay.html'));
  // Sem isto, a queda do processo que desenha o painel deixa uma janela vazia até reabrir o app.
  overlay.webContents.on('render-process-gone', () => setTimeout(() => { if (!overlay.isDestroyed()) load(); }, RELOAD_MS));
  load();
}

function openSettings(): void {
  if (settings) {
    settings.focus();
    return;
  }
  settings = new BrowserWindow({ width: 560, height: 800, autoHideMenuBar: true, title: 'PoE Overlay', backgroundColor: '#14110f', webPreferences });
  settings.on('closed', () => (settings = null));
  void settings.loadFile(join(import.meta.dirname, 'settings.html'));
}

function settingsState(): SettingsState {
  const { language, logPath, buildDir, buildId, character, toggleKey, unlockKey } = config;
  return {
    form: { language, logPath, buildDir, buildId, character, toggleKey, unlockKey },
    logFound, badFiles, badKeys,
    builds: builds.map((b) => ({ id: b.id, label: b.author ? `${b.name} (${b.author})` : b.name })),
    characters: history.list(),
  };
}

async function applySettings(form: SettingsForm): Promise<void> {
  const logChanged = form.logPath !== config.logPath;
  config = { ...config, ...form };
  saveConfig(configPath, config);
  await loadBuilds();
  if (logChanged || !logFound) await loadLog();
  registerKeys();
  followLog();
}

function registerIpc(): void {
  ipcMain.on('overlay-ready', render);
  ipcMain.on('height', (_event, height: number) => {
    const { x, y } = overlay.getBounds();
    const size = panelSize();
    overlay.setBounds({ x, y, width: size.width, height: Math.min(Math.max(Math.ceil(height), 40), size.height ?? DEFAULT_MAX_HEIGHT) });
  });
  ipcMain.on('resize', (_event, size: PanelSize | null) => {
    config.size = clampSize(size ?? DEFAULT_SIZE, workArea());
    render();
  });
  ipcMain.on('save-size', () => saveConfig(configPath, config));
  ipcMain.on('toggle-tip', (_event, id: string) => changeProgress((p) => toggleDone(p, id)));
  ipcMain.on('set-phase', (_event, phase: number) => changeProgress((p, b) => setPhase(p, b, phase)));
  ipcMain.on('clear-late', () => changeProgress((p) => finishPreviousPhases(p, tips)));
  ipcMain.on('open-settings', openSettings);
  ipcMain.on('close-settings', () => settings?.close());
  ipcMain.on('quit', () => app.quit());
  ipcMain.handle('get-settings', async () => {
    await loadBuilds();
    render();
    return settingsState();
  });
  ipcMain.handle('apply-settings', async (_event, form: SettingsForm) => {
    await applySettings(form);
    return settingsState();
  });
  ipcMain.handle('reset-progress', () => {
    delete config.progress[progressKey()];
    saveConfig(configPath, config);
    followLog();
  });
  ipcMain.handle('browse', async (_event, kind: 'log' | 'builds') => {
    const result = await dialog.showOpenDialog(kind === 'log'
      ? { properties: ['openFile'], filters: [{ name: 'Client.txt', extensions: ['txt'] }] }
      : { properties: ['openDirectory'] });
    return result.filePaths[0] ?? null;
  });
}

async function start(): Promise<void> {
  configPath = join(app.getPath('userData'), 'config.json');
  config = loadConfig(configPath, {
    language: app.getLocale().startsWith('pt') ? 'pt' : 'en',
    logPath: '',
    buildDir: join(app.getPath('documents'), 'My Games', 'Path of Exile 2', 'BuildPlanner'),
    buildId: '', character: '', toggleKey: 'Control+F9', unlockKey: 'Control+F10', position: null, size: DEFAULT_SIZE, progress: {}, progressVersion: 2,
  });
  config.logPath ||= await findLog();
  registerIpc();
  await Promise.all([loadBuilds(), loadLog()]);
  createOverlay();
  registerKeys();
  followLog();
  if (!logFound || !build() || !config.character || badKeys.length) openSettings();
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', openSettings);
  app.on('will-quit', () => globalShortcut.unregisterAll());
  void app.whenReady().then(start);
} else {
  app.quit();
}
