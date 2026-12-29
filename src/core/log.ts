/** `time` é o horário do log (AAAA/MM/DD HH:MM:SS), que se ordena como texto. */
export type LogEvent = { time: string } & (
  | { type: 'level'; name: string; className: string; level: number }
  | { type: 'area'; id: string; act: number | null }
  | { type: 'passive'; id: string }
);

export interface CharacterSummary {
  name: string;
  className: string;
  level: number;
  /** Ato da última área de campanha vista até o level-up mais recente. */
  act: number | null;
  /** Horário do primeiro level-up visto. */
  since: string;
}

// O prefixo ancorado impede que uma mensagem de chat imite um evento do jogo.
const PREFIX = String.raw`^(\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d) \d+ [0-9a-f]+ \[\w+ Client \d+\] `;
const LEVEL = new RegExp(PREFIX + String.raw`: (\S+) \(([^)]+)\) is now level (\d+)\s*$`);
const AREA = new RegExp(PREFIX + String.raw`Generating level \d+ area "([^"]+)"`);
const PASSIVE = new RegExp(PREFIX + String.raw`Successfully allocated passive skill id: ([^\s,]+),`);

export function actOfArea(areaId: string): number | null {
  const match = /^G(\d+)_/.exec(areaId);
  return match ? Number(match[1]) : null;
}

export function parseLine(line: string): LogEvent | null {
  const level = LEVEL.exec(line);
  if (level) return { type: 'level', time: level[1]!, name: level[2]!, className: level[3]!, level: Number(level[4]) };
  const area = AREA.exec(line);
  if (area) return { type: 'area', time: area[1]!, id: area[2]!, act: actOfArea(area[2]!) };
  const passive = PASSIVE.exec(line);
  if (passive) return { type: 'passive', time: passive[1]!, id: passive[2]! };
  return null;
}

/** Acumula o que o log revela sobre cada personagem, do mais recente ao mais antigo. */
export class LogHistory {
  private readonly characters = new Map<string, CharacterSummary>();
  private readonly passives: { id: string; time: string }[] = [];
  private lastAct: number | null = null;

  add(event: LogEvent): void {
    switch (event.type) {
      case 'area':
        if (event.act !== null) this.lastAct = event.act;
        return;
      case 'passive':
        this.passives.push({ id: event.id, time: event.time });
        return;
      case 'level': {
        const since = this.characters.get(event.name)?.since ?? event.time;
        this.characters.delete(event.name);
        this.characters.set(event.name, { name: event.name, className: event.className, level: event.level, act: this.lastAct, since });
      }
    }
  }

  get(name: string): CharacterSummary | undefined {
    return this.characters.get(name);
  }

  list(): CharacterSummary[] {
    return [...this.characters.values()].reverse();
  }

  /** O log não diz de quem é a passiva; considera as posteriores ao primeiro level-up do personagem. */
  passivesOf(name: string, after: string): { id: string; time: string }[] {
    const character = this.characters.get(name);
    if (!character) return [];
    return this.passives.filter(({ time }) => time >= character.since && time > after);
  }
}
