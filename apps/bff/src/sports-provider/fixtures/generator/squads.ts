import type { SmPlayer, SmPosition, SmSquadEntry } from '../../sportmonks.types';
import { FIRST_NAMES, LAST_NAMES, NATIONALITIES } from './names';
import type { Rng } from './prng';
import { slugify } from './slug';

/** 3 porteros, 8 defensas, 8 centrocampistas y 6 delanteros. */
const COMPOSITION: readonly [SmPosition, number][] = [
  ['Goalkeeper', 3],
  ['Defender', 8],
  ['Midfielder', 8],
  ['Attacker', 6],
];
const GK_NUMBERS = [1, 13, 25];

export interface SquadPlayer {
  player: SmPlayer;
  entry: SmSquadEntry;
}

export function buildSquad(
  rng: Rng,
  teamIndex: number,
  teamId: string,
  seasonId: string,
  usedSlugs: Set<string>,
): SquadPlayer[] {
  const outfieldNumbers = rng.shuffle(Array.from({ length: 35 }, (_, i) => i + 1).filter((n) => !GK_NUMBERS.includes(n)));
  const team = String(teamIndex + 1).padStart(2, '0');
  const result: SquadPlayer[] = [];
  let gk = 0;
  for (const [position, count] of COMPOSITION) {
    for (let i = 0; i < count; i++) {
      const n = String(result.length + 1).padStart(2, '0');
      const firstname = rng.pick(FIRST_NAMES);
      const lastname = rng.pick(LAST_NAMES);
      let slug = slugify(`${firstname} ${lastname}`);
      for (let k = 2; usedSlugs.has(slug); k++) slug = `${slugify(`${firstname} ${lastname}`)}-${k}`;
      usedSlugs.add(slug);
      const height = position === 'Goalkeeper' ? rng.int(184, 197) : rng.int(168, 192);
      const player: SmPlayer = {
        id: `player-${team}-${n}`,
        team_id: teamId,
        firstname,
        lastname,
        display_name: null,
        slug,
        date_of_birth: `${rng.int(1992, 2007)}-${String(rng.int(1, 12)).padStart(2, '0')}-${String(rng.int(1, 28)).padStart(2, '0')}`,
        nationality_code: rng.pick(NATIONALITIES),
        height,
        weight: height - 100 + rng.int(-6, 6),
        preferred_foot: rng.chance(0.7) ? 'right' : rng.chance(0.85) ? 'left' : 'both',
        position,
        image_path: null,
      };
      const jersey = position === 'Goalkeeper' ? GK_NUMBERS[gk++]! : outfieldNumbers.shift()!;
      result.push({
        player,
        entry: { id: `squad-${seasonId}-${team}-${n}`, player_id: player.id, team_id: teamId, season_id: seasonId, jersey_number: jersey },
      });
    }
  }
  return result;
}
