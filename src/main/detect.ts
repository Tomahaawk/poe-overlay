import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const LOG = join('logs', 'Client.txt');
const run = promisify(execFile);

async function steamRoot(): Promise<string | null> {
  try {
    const { stdout } = await run('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'], { windowsHide: true });
    return /SteamPath\s+REG_SZ\s+(.+)/.exec(stdout)?.[1]?.trim() ?? null;
  } catch {
    return null;
  }
}

export function libraryPaths(vdf: string): string[] {
  return [...vdf.matchAll(/"path"\s+"([^"]+)"/g)].map((m) => m[1]!.replace(/\\\\/g, '\\'));
}

/** Procura o Client.txt nas bibliotecas da Steam e no instalador próprio do jogo. */
export async function findLog(): Promise<string> {
  const programs = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
  const steam = (await steamRoot()) ?? join(programs, 'Steam');
  const vdf = await readFile(join(steam, 'steamapps', 'libraryfolders.vdf'), 'utf8').catch(() => '');
  const candidates = [
    ...[steam, ...libraryPaths(vdf)].map((root) => join(root, 'steamapps', 'common', 'Path of Exile 2', LOG)),
    join(programs, 'Grinding Gear Games', 'Path of Exile 2', LOG),
  ];
  return candidates.find((path) => existsSync(path)) ?? '';
}
