/* Era rules. A rule is an object of optional hooks (onBattleStart, onRoundStart, onAction, onBreak,
   onHeal, onFall), each `(state, info) => events`. A hook may edit `state`, and onAction may add
   `info.bonus` to an enemy's damage. The battle calls them, so rules can later be stacked. */

const WATER_FULL = 3, WAVE = 14;

export const RULES = {
  viet: {
    onBattleStart(state) { state.rule.water = 0; return []; },
    onAction(state, info) {
      if (!info.foe) return [];
      const level = (state.rule.water || 0) + 1;
      if (level < WATER_FULL) { state.rule.water = level; return [{ kind: 'rule', name: 'water', level }]; }
      state.rule.water = 0;
      info.bonus += WAVE;
      return [{ kind: 'rule', name: 'wave', level: WATER_FULL }];
    },
    onBreak(state) {
      const level = state.rule.water = Math.max(0, (state.rule.water || 0) - 1);
      return [{ kind: 'rule', name: 'water', level }];
    }
  }
};

export function callRule(hook, state, info = {}) {
  const f = RULES[state.era]?.[hook];
  return f ? f(state, info) : [];
}

/** The damage an enemy's planned move will really do, before the line-up and guard. */
export function plannedDamage(state, foe) {
  if (!foe.intent) return 0;
  const info = { foe, bonus: 0 };
  callRule('onAction', structuredClone(state), info);
  return foe.intent.amount + info.bonus;
}
