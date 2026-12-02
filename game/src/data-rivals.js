// The 12 rivals. Every driver has a style the AI actually plays and ONE counter
// written on screen in the codex — the counter is how you beat them.
export const RIVALS = [
  { name: 'MARA VOSS', country: 'DEU', color: '#e33e2b', skill: 0.99, style: 'BLOCKER', car: 'openwheel', counter: 'Draft past on the straight — never follow her into a hairpin.' },
  { name: 'KENJI MORI', country: 'JPN', color: '#ff9f0a', skill: 0.97, style: 'LATE-BRAKER', car: 'coupe', counter: 'Brake early and take the inside — he always overshoots turn 1.' },
  { name: 'LUCIA FERRO', country: 'ITA', color: '#ff375f', skill: 0.96, style: 'SMOOTH', car: 'prototype', counter: 'Force her off the racing line and her rhythm breaks.' },
  { name: 'DIEGO RAMOS', country: 'BRA', color: '#30d158', skill: 0.94, style: 'DRAFTER', car: 'kart', counter: 'Never let him sit behind you — weave once, then boost clear.' },
  { name: 'ANNA KOVAC', country: 'CZE', color: '#64d2ff', skill: 0.93, style: 'LATE-BRAKER', car: 'openwheel', counter: 'She brakes late and slides wide — cut underneath at the apex.' },
  { name: 'TOM OKAFOR', country: 'NGA', color: '#ffd60a', skill: 0.92, style: 'BLOCKER', car: 'truck', counter: 'Out-brake him into the corner; he defends the straight, not the entry.' },
  { name: 'SOFIA LINDQ', country: 'SWE', color: '#bf5af2', skill: 0.91, style: 'SMOOTH', car: 'coupe', counter: 'She never makes mistakes — beat her in the pits, not on track.' },
  { name: 'RAVI PATEL', country: 'IND', color: '#0a84ff', skill: 0.90, style: 'DRAFTER', car: 'prototype', counter: 'Draft him first, then boost past before the next corner.' },
  { name: 'JACK HOLLOWAY', country: 'GBR', color: '#8e8e93', skill: 0.88, style: 'BLOCKER', car: 'truck', counter: 'He blocks the inside — fake inside, take the outside line.' },
  { name: 'YUKI TANAKA', country: 'JPN', color: '#ff6482', skill: 0.87, style: 'SMOOTH', car: 'kart', counter: 'Steady but slow on cold tires — attack on lap 1.' },
  { name: 'OMAR HADDAD', country: 'EGY', color: '#30b0c7', skill: 0.85, style: 'LATE-BRAKER', car: 'coupe', counter: 'He burns his grip by lap 2 — stay close and pass when he slides.' },
  { name: 'NINA PETROVA', country: 'BGR', color: '#ac8e68', skill: 0.83, style: 'DRAFTER', car: 'prototype', counter: 'Keep her out of your slipstream and she fades on her own.' },
];

// Rival styles change how the AI drives: what it aims for and when it boosts.
export const RIVAL_STYLES = {
  BLOCKER: { weave: 0.55, boostAggression: 0.35, brakeLate: 0.0 },
  'LATE-BRAKER': { weave: 0.1, boostAggression: 0.5, brakeLate: 0.35 },
  SMOOTH: { weave: 0.05, boostAggression: 0.4, brakeLate: 0.0 },
  DRAFTER: { weave: 0.2, boostAggression: 0.75, brakeLate: 0.1 },
};
