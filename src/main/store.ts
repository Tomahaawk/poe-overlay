import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Language } from '../core/i18n.ts';
import type { PanelSize } from '../core/size.ts';
import { splitSupports, type Progress } from '../core/progress.ts';

export interface Config {
  language: Language;
  logPath: string;
  buildDir: string;
  buildId: string;
  character: string;
  toggleKey: string;
  unlockKey: string;
  position: { x: number; y: number } | null;
  size: PanelSize;
  progress: Record<string, Progress>;
  progressVersion: 2;
}

export function loadConfig(path: string, defaults: Config): Config {
  let content: string;
  try {
    content = readFileSync(path, 'utf8');
  } catch {
    return defaults;
  }
  try {
    const saved = JSON.parse(content) as Partial<Config>;
    if (saved.progress && !saved.progressVersion) {
      saved.progress = Object.fromEntries(Object.entries(saved.progress).map(([key, value]) => [key, splitSupports(value)]));
    }
    return { ...defaults, ...saved, progressVersion: 2 };
  } catch {
    // Guarda o arquivo ilegível em vez de perder o progresso ao salvar por cima.
    renameSync(path, `${path}.${Date.now()}.bak`);
    return defaults;
  }
}

export function saveConfig(path: string, config: Config): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(`${path}.tmp`, JSON.stringify(config, null, 2));
  renameSync(`${path}.tmp`, path);
}
