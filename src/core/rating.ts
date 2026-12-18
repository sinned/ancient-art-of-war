import { Difficulty } from './difficulty';

const TITLES = {
  land: ['Captain of the Crimson Host', 'Marshal of the Crimson Host', 'Warlord of the Greywater'],
  sea: ['Commodore of the Royal Squadron', 'Rear-Admiral of the Red', 'Admiral of the Narrow Sea'],
};
/** One to three stars for a victory: fast and frugal wins on harder settings rate best. */
export function rate(mode: 'land' | 'sea', win: boolean, minutes: number, lossFrac: number, diff: Difficulty): { stars: number; title: string; notes: string[] } {
  if (!win) return { stars: 0, title: '', notes: [] };
  const notes: string[] = [];
  let pts = 1;
  const fast = mode === 'land' ? 12 : 14;
  if (minutes <= fast) { pts++; notes.push(`Swift: won inside ${fast} minutes`); } else notes.push(`Win inside ${fast} minutes for a star`);
  if (lossFrac <= 0.4) { pts++; notes.push('Frugal: lost under 40% of your force'); } else notes.push('Lose under 40% of your force for a star');
  if (diff === 'easy') { pts = Math.min(pts, 2); notes.push('Recruit victories earn at most two stars'); }
  if (diff === 'hard' && pts < 3) { pts++; notes.push('Warlord: a bonus star for the hardest setting'); }
  const stars = Math.max(1, Math.min(3, pts));
  return { stars, title: TITLES[mode][stars - 1], notes };
}
