import type { CharacterSummary } from './core/log.ts';
import type { Language, TipText } from './core/i18n.ts';
import type { TipStatus } from './core/progress.ts';
import type { PanelSize } from './core/size.ts';
import type { Category } from './core/tips.ts';

export type TipItem = TipText & { id: string; minLevel: number; category: Category; status: TipStatus };

export interface OverlayState {
  language: Language;
  unlocked: boolean;
  size: PanelSize;
  unlockKey: string;
  problem: 'setup' | 'noLog' | null;
  character: string;
  level: number;
  phases: { label: string; fileName: string; tips: TipItem[] }[];
  /** Fase em que o personagem está, que pode não ser a que o jogador está vendo. */
  phase: number;
}

export interface SettingsForm {
  language: Language;
  logPath: string;
  buildDir: string;
  buildId: string;
  character: string;
  toggleKey: string;
  unlockKey: string;
}

export interface SettingsState {
  form: SettingsForm;
  logFound: boolean;
  builds: { id: string; label: string }[];
  badFiles: string[];
  badKeys: string[];
  characters: CharacterSummary[];
}

export interface Api {
  overlayReady(): void;
  onOverlay(listener: (state: OverlayState) => void): void;
  setHeight(height: number): void;
  /** `null` volta ao tamanho padrão. */
  resize(size: PanelSize | null): void;
  saveSize(): void;
  toggleTip(id: string): void;
  setPhase(phase: number): void;
  clearLate(): void;
  openSettings(): void;
  getSettings(): Promise<SettingsState>;
  applySettings(form: SettingsForm): Promise<SettingsState>;
  browse(kind: 'log' | 'builds'): Promise<string | null>;
  resetProgress(): Promise<void>;
  closeSettings(): void;
  quit(): void;
}
