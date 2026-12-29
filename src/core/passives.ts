import table from '../data/passives.json' with { type: 'json' };

export interface Passive {
  name: string;
  /** 0: keystone, 1: notável, 2: comum, 3: atributo. */
  rank: number;
  ascendancy: boolean;
  stats: string[];
}

const PASSIVES: Partial<Record<string, Passive>> = table;

export const passive = (id: string): Passive => PASSIVES[id] ?? { name: id, rank: 2, ascendancy: false, stats: [] };

export const byImportance = (a: string, b: string): number => passive(a).rank - passive(b).rank;
