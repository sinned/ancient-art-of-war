import { describe, expect, test } from 'vitest';
import { T, MUSTER, TYPES, MORALE } from '../src/land/data';
import { createLand, stepLand, total, fortPos, strength } from '../src/land/sim';
import { autoResolve, beginFight, concludeBattle, createBattle, setOrder, setRetreat, stepBattle } from '../src/land/battle';
import { createSea } from '../src/sea/sim';
import { autoResolveSea, concludeSeaBattle, createSeaBattle, shipOf } from '../src/sea/battle';
import { odds } from '../src/core/difficulty';
import { rate } from '../src/core/rating';

const DT = 1 / 30;
function stage(seed: number, a: [number, number, number], e: [number, number, number], diff: 'easy' | 'normal' | 'hard' = 'normal') {
  const st = createLand(seed, diff);
  const p = st.squads[0], q = st.squads[4];
  p.counts = { knight: a[0], barbarian: a[1], archer: a[2] }; q.counts = { knight: e[0], barbarian: e[1], archer: e[2] }; q.role = 'assault';
  p.x = 600; p.y = 300; q.x = 640; q.y = 300; // open field, away from both forts
  st.battle = createBattle(st, p, q, T.Plain, -1);
  return st;
}

describe('difficulty', () => {
  test('warlord fields extra enemy troops; recruit does not', () => {
    const foe = (d: 'easy' | 'normal' | 'hard') => createLand(5, d).squads.filter((s) => s.side === 1).reduce((a, s) => a + total(s.counts), 0);
    expect(foe('hard')).toBeGreaterThan(foe('normal'));
    expect(foe('easy')).toBe(foe('normal'));
  });
  test('enemy blows land softer on recruit than on warlord', () => {
    const lost = (d: 'easy' | 'hard') => {
      const st = stage(3, [4, 0, 0], [4, 0, 0], d); st.battle!.morale = [999, 999]; beginFight(st); setOrder(st.battle!, 0, null, 'attack');
      for (let i = 0; i < 30 * 20; i++) stepBattle(st, DT);
      return st.battle!.soldiers.filter((s) => s.side === 0).reduce((a, s) => a + (110 - Math.max(0, s.hp)), 0);
    };
    expect(lost('easy')).toBeLessThan(lost('hard'));
  });
});

describe('land: morale, honours, muster, quick resolve', () => {
  test('a badly outmatched squad routs before it is wiped out', () => {
    const st = stage(7, [2, 1, 1], [8, 4, 4]); beginFight(st);
    let routed = false;
    for (let i = 0; i < 30 * 120 && st.battle!.phase === 'fight'; i++) { stepBattle(st, DT); if (st.events.includes('rout')) routed = true; st.events.length = 0; }
    expect(routed).toBe(true);
    expect(st.battle!.routed[0]).toBe(true);
    expect(st.battle!.morale[0]).toBeLessThanOrEqual(0);
  });
  test('squads defending their own fort cannot retreat', () => {
    const st = createLand(8); const p = st.squads[3], q = st.squads[4];
    q.x = p.x + 10; q.y = p.y;
    const b = createBattle(st, p, q, T.Fort, 0);
    expect(b.mayRetreat[0]).toBe(false);
  });
  test('winning a real battle earns a star that raises strength', () => {
    const st = stage(9, [6, 4, 4], [1, 1, 1]); const p = st.squads[0], before = strength(p);
    autoResolve(st);
    expect(st.battle!.report!.winner).toBe(0);
    concludeBattle(st);
    expect(p.vet).toBe(1);
    expect(strength(p)).toBeGreaterThan(before * (total(p.counts) / 14) * 1.0);
  });
  test('quick resolve fights the battle to a report without player input', () => {
    const st = stage(10, [4, 3, 4], [4, 3, 4]);
    autoResolve(st);
    expect(st.battle!.phase).toBe('over');
    expect(st.battle!.report).toBeTruthy();
  });
  test('squads resting at their fort muster recruits from a limited levy', () => {
    const st = createLand(11); st.squads = st.squads.filter((s) => s.id === 4 || s.id === 5);
    const g = st.squads[0]; g.counts = { knight: 1, barbarian: 1, archer: 1 };
    for (let i = 0; i < 30 * (MUSTER.every * 3 + 1); i++) stepLand(st, DT);
    expect(total(g.counts)).toBe(6);
    expect(st.levy![0]).toBe(MUSTER.levy - 3);
    expect(Math.hypot(g.x - fortPos(0).x, g.y - fortPos(0).y)).toBeLessThan(44);
  });
});

describe('sea: honours and quick resolve', () => {
  test('quick resolve finishes the action; surviving victors earn honours', () => {
    let honoured = 0, finished = 0;
    for (const seed of [1, 2, 3, 4]) {
      const st = createSea(seed);
      const a = st.squadrons.find((q) => q.id === 2)!, e = st.squadrons.find((q) => q.id === 4)!;
      a.x = 380; a.y = 520; e.x = 400; e.y = 520;
      st.battle = createSeaBattle(st, [a, e], { x: 390, y: 520 });
      autoResolveSea(st);
      if (st.battle.phase === 'over') finished++;
      if (st.battle.report?.winner === 0 && st.battle.units.some((u) => (shipOf(st, u).vet ?? 0) > 0 && shipOf(st, u).side === 0)) honoured++;
      concludeSeaBattle(st);
    }
    expect(finished).toBe(4);
    expect(honoured).toBeGreaterThan(0);
  });
});

describe('odds and ratings', () => {
  test('odds words track the strength ratio', () => {
    expect(odds(3).text).toBe('Overwhelming'); expect(odds(1).text).toBe('Even'); expect(odds(0.3).text).toBe('Grim');
  });
  test('ratings reward speed, thrift and difficulty', () => {
    expect(rate('land', false, 5, 0, 'hard').stars).toBe(0);
    expect(rate('land', true, 8, 0.1, 'normal').stars).toBe(3);
    expect(rate('land', true, 30, 0.9, 'normal').stars).toBe(1);
    expect(rate('land', true, 8, 0.1, 'easy').stars).toBe(2);
    expect(rate('sea', true, 30, 0.9, 'hard').stars).toBe(2);
  });
});
void TYPES; void MORALE; void setRetreat;
