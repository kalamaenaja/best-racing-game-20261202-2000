// The 12 rivals. Every rival has a racing style, a skill level, and ONE explicit counter
// written on screen — in the codex and in the in-race RIVAL INTEL panel. The counter is
// the whole point: beating a rival means using it, not just out-driving them.
export const RIVALS = [
  {
    id: 'vex', name: 'VEX MARLOWE', style: 'Late braker',
    skill: 0.99, aggression: 0.9, color: '#ff5252', car: 'falcon',
    counter: 'Out-brake him into the hairpin — he overshoots every time.',
    weakTrack: 'canyon', strongTrack: 'sunset',
  },
  {
    id: 'kira', name: 'KIRA SOLANO', style: 'Slipstream queen',
    skill: 0.98, aggression: 0.7, color: '#00e5ff', car: 'comet',
    counter: 'Break her tow early — she only wins off your draft.',
    weakTrack: 'city', strongTrack: 'harbor',
  },
  {
    id: 'dario', name: 'DARIO FONTE', style: 'Rain master',
    skill: 0.96, aggression: 0.6, color: '#37e08a', car: 'aurora',
    counter: 'Force him wide in the dry — his setup is wet-only.',
    weakTrack: 'sunset', strongTrack: 'ridge',
  },
  {
    id: 'tom', name: 'TOM OKAFOR', style: 'Rocket starter',
    skill: 0.95, aggression: 0.85, color: '#ffd400', car: 'viper',
    counter: 'Let him burn his tires — he fades after lap 1.',
    weakTrack: 'forest', strongTrack: 'sunset',
  },
  {
    id: 'mika', name: 'MIKA TANAKA', style: 'Corner surgeon',
    skill: 0.97, aggression: 0.5, color: '#c77dff', car: 'hornet',
    counter: 'Bump-draft him on the straight — he hates contact.',
    weakTrack: 'sunset', strongTrack: 'canyon',
  },
  {
    id: 'zed', name: 'ZED KOVAC', style: 'Blocker',
    skill: 0.93, aggression: 1.0, color: '#ff8fd1', car: 'thunder',
    counter: 'Fake inside, pass outside — he only guards the inside.',
    weakTrack: 'harbor', strongTrack: 'city',
  },
  {
    id: 'lena', name: 'LENA VOSS', style: 'Fuel saver',
    skill: 0.94, aggression: 0.4, color: '#7dff5e', car: 'nebula',
    counter: 'Push the pace — her economy setup overheats.',
    weakTrack: 'ridge', strongTrack: 'forest',
  },
  {
    id: 'rico', name: 'RICO SANTOS', style: 'Oval king',
    skill: 0.92, aggression: 0.75, color: '#ff9f1c', car: 'phoenix',
    counter: 'Take the twisty tracks — he is lost off the oval.',
    weakTrack: 'canyon', strongTrack: 'sunset',
  },
  {
    id: 'ana', name: 'ANA PETROVA', style: 'Night owl',
    skill: 0.95, aggression: 0.65, color: '#8fd1ff', car: 'falcon',
    counter: 'Race her at noon — her night setup is blind in sun.',
    weakTrack: 'sunset', strongTrack: 'forest',
  },
  {
    id: 'jax', name: 'JAX RYDER', style: 'Boost junkie',
    skill: 0.91, aggression: 0.95, color: '#ff5252', car: 'thunder',
    counter: 'Let him boost first — he burns grip and slides.',
    weakTrack: 'city', strongTrack: 'harbor',
  },
  {
    id: 'sofia', name: 'SOFIA MARIN', style: 'Pit strategist',
    skill: 0.96, aggression: 0.55, color: '#ffd400', car: 'aurora',
    counter: 'Stay out long — she pits early every race.',
    weakTrack: 'forest', strongTrack: 'city',
  },
  {
    id: 'eli', name: 'ELI GRANT', style: 'Rookie rocket',
    skill: 0.9, aggression: 0.8, color: '#f2f5fa', car: 'viper',
    counter: 'Pressure him — he cracks under a close chase.',
    weakTrack: 'ridge', strongTrack: 'harbor',
  },
];

export function rivalById(id) {
  return RIVALS.find((r) => r.id === id) || RIVALS[0];
}
