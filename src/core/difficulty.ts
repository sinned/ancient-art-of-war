/** Difficulty settings shared by both modes. Stored in each campaign's state so saves keep their level. */
export type Difficulty = 'easy' | 'normal' | 'hard';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];
export const DIFF: Record<Difficulty, { name: string; blurb: string; foeDmg: number; aiDelay: number; foeExtra: number; score: number }> = {
  easy: { name: 'Recruit', blurb: 'The enemy strikes softer and is slower to react. For learning the ropes.', foeDmg: 0.75, aiDelay: 1.6, foeExtra: 0, score: 0.8 },
  normal: { name: 'Veteran', blurb: 'An even contest against a capable commander.', foeDmg: 1, aiDelay: 1, foeExtra: 0, score: 1 },
  hard: { name: 'Warlord', blurb: 'The enemy hits harder, thinks faster and fields extra troops.', foeDmg: 1.2, aiDelay: 0.7, foeExtra: 1, score: 1.25 },
};
export const diffOf = (st: { diff?: Difficulty }) => DIFF[st.diff ?? 'normal'];

/** Plain-language odds for a strength ratio (yours / theirs). */
export function odds(ratio: number): { text: string; color: string } {
  return ratio >= 2 ? { text: 'Overwhelming', color: '#3f7a2c' } : ratio >= 1.3 ? { text: 'Favourable', color: '#5f8a2e' } : ratio >= 0.85 ? { text: 'Even', color: '#9a7a1c' } : ratio >= 0.55 ? { text: 'Risky', color: '#b0561f' } : { text: 'Grim', color: '#a3262c' };
}
