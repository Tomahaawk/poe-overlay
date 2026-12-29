export type LogEvent =
  | { type: 'level'; name: string; className: string; level: number }
  | { type: 'area'; id: string; act: number | null };

export interface CharacterSummary {
  name: string;
  className: string;
  level: number;
  /** Ato da última área de campanha vista até o level-up mais recente. */
  act: number | null;
}

// O prefixo ancorado impede que uma mensagem de chat imite um evento do jogo.
const PREFIX = String.raw`^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d \d+ [0-9a-f]+ \[\w+ Client \d+\] `;
const LEVEL = new RegExp(PREFIX + String.raw`: (\S+) \(([^)]+)\) is now level (\d+)\s*$`);
const AREA = new RegExp(PREFIX + String.raw`Generating level \d+ area "([^"]+)"`);

export function actOfArea(areaId: string): number | null {
  const match = /^G(\d+)_/.exec(areaId);
  return match ? Number(match[1]) : null;
}

export function parseLine(line: string): LogEvent | null {
  const level = LEVEL.exec(line);
  if (level) return { type: 'level', name: level[1]!, className: level[2]!, level: Number(level[3]) };
  const area = AREA.exec(line);
  if (area) return { type: 'area', id: area[1]!, act: actOfArea(area[1]!) };
  return null;
}

/** Acumula o que o log revela sobre cada personagem, do mais recente ao mais antigo. */
export class LogHistory {
  private readonly characters = new Map<string, CharacterSummary>();
  private lastAct: number | null = null;

  add(event: LogEvent): void {
    switch (event.type) {
      case 'area':
        if (event.act !== null) this.lastAct = event.act;
        return;
      case 'level': {
        this.characters.delete(event.name);
        this.characters.set(event.name, { name: event.name, className: event.className, level: event.level, act: this.lastAct });
      }
    }
  }

  get(name: string): CharacterSummary | undefined {
    return this.characters.get(name);
  }

  list(): CharacterSummary[] {
    return [...this.characters.values()].reverse();
  }
}
