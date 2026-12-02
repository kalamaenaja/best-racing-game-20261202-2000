// The 40 upgrades (4 categories x 10 levels). Bought with credits earned in races,
// kept in localStorage, applied to the player's car. The garage screen shows them all.
const CATEGORIES = [
  { cat: 'ENGINE', stat: 'topSpeed', per: 0.02, names: ['Stage 1 Tune', 'Stage 2 Tune', 'Stage 3 Tune', 'Turbo I', 'Turbo II', 'Turbo III', 'Race Cam', 'Forged Internals', 'Hybrid Assist', 'Works Engine'] },
  { cat: 'TIRES', stat: 'gripMax', per: 0.03, names: ['Soft Compound', 'Grip Tape', 'Wide Rears', 'Slick I', 'Slick II', 'Slick III', 'Warmers', 'Dual Compound', 'Aero Grip', 'Qualifying Rubber'] },
  { cat: 'AERO', stat: 'handling', per: 0.03, names: ['Front Splitter', 'Rear Wing I', 'Rear Wing II', 'Diffuser', 'Side Skirts', 'Undertray', 'Active Aero', 'Vortex Kit', 'Ground Effect', 'Full Aero Pack'] },
  { cat: 'BOOST', stat: 'boostMax', per: 0.05, names: ['Boost Tank I', 'Boost Tank II', 'Boost Tank III', 'Draft Scoop', 'Slipstream Wing', 'Boost Cooler', 'Overboost I', 'Overboost II', 'Nitro Lines', 'Max Charge'] },
];

export const UPGRADES = [];
for (const group of CATEGORIES) {
  for (let level = 0; level < 10; level += 1) {
    UPGRADES.push({
      id: `${group.cat.toLowerCase()}-${level + 1}`,
      cat: group.cat,
      level: level + 1,
      name: group.names[level],
      stat: group.stat,
      per: group.per,
      cost: 100 + level * 120 + (group.cat === 'ENGINE' ? 40 : 0),
    });
  }
}

export function upgradeStatBonus(stat, ownedIds) {
  let bonus = 0;
  for (const upgrade of UPGRADES) {
    if (upgrade.stat === stat && ownedIds.includes(upgrade.id)) bonus += upgrade.per;
  }
  return bonus;
}
