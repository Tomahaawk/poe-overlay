export interface Gem { id: string; minLevel: number }
export interface Skill extends Gem { supports: Gem[] }
export interface Item { slot: string; index: number; name: string; mods: string[]; minLevel: number }

export interface Phase {
  /** Nome do arquivo sem extensão; identifica a fase no progresso salvo. */
  id: string;
  name: string;
  act: number | null;
  passives: string[];
  skills: Skill[];
  items: Item[];
}

export interface Build { id: string; name: string; author: string; phases: Phase[] }

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

function minLevel(value: unknown): number {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === 'number' ? first : 0;
}

/** Remove a marcação do jogo, como `<m>{<red>{texto}}`. */
export function stripMarkup(value: string): string {
  let out = value;
  for (let previous = ''; previous !== out; ) {
    previous = out;
    out = out.replace(/<[^<>{}]+>\{([^{}]*)\}/g, '$1');
  }
  return out;
}

function parseGem(value: unknown): Gem | null {
  if (typeof value === 'string') return { id: value, minLevel: 0 };
  if (!isObject(value) || !text(value.id)) return null;
  return { id: text(value.id), minLevel: minLevel(value.level_interval) };
}

function parseItem(value: unknown): Item | null {
  if (!isObject(value) || !text(value.inventory_id)) return null;
  const lines = stripMarkup(text(value.additional_text)).split('\n').map((line) => line.trim()).filter(Boolean);
  const unique = text(value.unique_name);
  return {
    slot: text(value.inventory_id),
    index: typeof value.slot_x === 'number' ? value.slot_x : 0,
    name: unique || (lines[0] ?? ''),
    mods: (unique ? lines : lines.slice(1)).map((line) => line.replace(/^\d+\.\s*/, '')),
    minLevel: minLevel(value.level_interval),
  };
}

const ACT = /\bact\s*(\d+)\b/i;

export interface ParsedFile { phase: Phase; buildName: string; author: string; link: string }

export function parseBuildFile(fileName: string, content: string): ParsedFile {
  const raw: unknown = JSON.parse(content.replace(/^\uFEFF/, ''));
  if (!isObject(raw) || !text(raw.name)) throw new Error('not a .build file');
  const name = text(raw.name);
  const act = ACT.exec(name) ?? ACT.exec(fileName);
  return {
    buildName: name.replace(/^act\s*\d+\s*[-–:]\s*/i, ''),
    author: text(raw.author),
    link: text(raw.link),
    phase: {
      id: fileName.replace(/\.build$/i, ''),
      name,
      act: act ? Number(act[1]) : null,
      passives: [...new Set(list(raw.passives).map((p) => parseGem(p)?.id).filter((id) => id !== undefined))],
      skills: list(raw.skills).flatMap((value) => {
        const gem = parseGem(value);
        if (!gem) return [];
        const supports = isObject(value) ? list(value.support_skills) : [];
        return [{ ...gem, supports: supports.map(parseGem).filter((s) => s !== null) }];
      }),
      items: list(raw.inventory_slots).map(parseItem).filter((item) => item !== null),
    },
  };
}

/** Junta os arquivos da mesma página (ou de mesmo autor e nome) em uma build. */
export function groupBuilds(files: ParsedFile[]): Build[] {
  const builds = new Map<string, Build>();
  for (const file of files) {
    const id = file.link || `${file.author}|${file.buildName}`;
    const build = builds.get(id) ?? { id, name: file.buildName, author: file.author, phases: [] };
    build.phases.push(file.phase);
    builds.set(id, build);
  }
  for (const build of builds.values()) {
    build.phases.sort((a, b) =>
      (a.act ?? Infinity) === (b.act ?? Infinity)
        ? a.name.localeCompare(b.name, undefined, { numeric: true })
        : (a.act ?? Infinity) - (b.act ?? Infinity),
    );
  }
  return [...builds.values()];
}
