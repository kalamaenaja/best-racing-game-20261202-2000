// The 40 upgrades: 4 categories x 10 tiers. Bought with race credits in the garage and
// applied to the player's car for every race after. Each tier is a named part with a real
// effect — top speed, acceleration, grip or boost power — so the garage screen is a set
// of choices, not a checklist. Costs climb 60 -> 950 per tier.
const COSTS = [60, 90, 130, 180, 250, 340, 450, 580, 750, 950];

function tier(cat, index, name, effect, blurb) {
  return { id: `${cat}-${index + 1}`, cat, tier: index + 1, name, cost: COSTS[index], effect, blurb };
}

export const UPGRADE_CATEGORIES = [
  { id: 'engine', name: 'ENGINE', note: '+ top speed · + accel' },
  { id: 'aero', name: 'AERO', note: '+ grip · + top speed' },
  { id: 'tires', name: 'TIRES', note: '+ grip · steadier' },
  { id: 'boost', name: 'BOOST', note: '+ boost · faster charge' },
];

export const UPGRADES = [
  // ENGINE — top speed and acceleration.
  tier('engine', 0, 'Cold Air Intake', { top: 2, accel: 4, grip: 0, boost: 0 }, 'Denser air, freer breathing.'),
  tier('engine', 1, 'Performance Exhaust', { top: 3, accel: 4, grip: 0, boost: 0 }, 'Lets the engine exhale.'),
  tier('engine', 2, 'Turbo Stage 1', { top: 4, accel: 6, grip: 0, boost: 0 }, 'First taste of forced induction.'),
  tier('engine', 3, 'ECU Remap', { top: 3, accel: 8, grip: 0, boost: 0 }, 'Sharper throttle everywhere.'),
  tier('engine', 4, 'Turbo Stage 2', { top: 5, accel: 7, grip: 0, boost: 0 }, 'Bigger compressor, bigger push.'),
  tier('engine', 5, 'Forged Pistons', { top: 4, accel: 9, grip: 0, boost: 0 }, 'Rev it harder, longer.'),
  tier('engine', 6, 'Turbo Stage 3', { top: 6, accel: 8, grip: 0, boost: 0 }, 'Full-race boost pressure.'),
  tier('engine', 7, 'Nitrous Prep', { top: 5, accel: 10, grip: 0, boost: 0.05 }, 'Plumbed for the bottle.'),
  tier('engine', 8, 'Racing Camshaft', { top: 6, accel: 10, grip: 0, boost: 0 }, 'Top-end power, no compromise.'),
  tier('engine', 9, 'Twin-Turbo V8', { top: 9, accel: 12, grip: 0, boost: 0.05 }, 'The whole engine, rebuilt.'),
  // AERO — grip and a little top speed.
  tier('aero', 0, 'Front Splitter', { top: 1, accel: 0, grip: 3, boost: 0 }, 'Plants the nose.'),
  tier('aero', 1, 'Rear Wing', { top: 1, accel: 0, grip: 4, boost: 0 }, 'Downforce where it counts.'),
  tier('aero', 2, 'Diffuser', { top: 2, accel: 0, grip: 4, boost: 0 }, 'Sucks the car to the road.'),
  tier('aero', 3, 'Undertray', { top: 1, accel: 0, grip: 5, boost: 0 }, 'Smooth air underneath.'),
  tier('aero', 4, 'Dive Planes', { top: 1, accel: 0, grip: 5, boost: 0 }, 'Front-end bite in fast corners.'),
  tier('aero', 5, 'Active Aero', { top: 2, accel: 0, grip: 6, boost: 0 }, 'Wing that thinks.'),
  tier('aero', 6, 'Carbon Body', { top: 3, accel: 3, grip: 5, boost: 0 }, 'Lighter everywhere.'),
  tier('aero', 7, 'Venturi Tunnels', { top: 2, accel: 0, grip: 7, boost: 0 }, 'Ground effect, the old way.'),
  tier('aero', 8, 'Drag Reduction', { top: 4, accel: 0, grip: 5, boost: 0 }, 'Slippery on the straights.'),
  tier('aero', 9, 'Full Ground Effect', { top: 3, accel: 0, grip: 9, boost: 0 }, 'Glued to the asphalt.'),
  // TIRES — grip, and steadier behaviour when grip runs low.
  tier('tires', 0, 'Soft Compound', { top: 0, accel: 0, grip: 4, boost: 0 }, 'Sticky for one hot lap.'),
  tier('tires', 1, 'Medium Compound', { top: 0, accel: 0, grip: 5, boost: 0 }, 'The everyday race tire.'),
  tier('tires', 2, 'Rain Tires', { top: 0, accel: 0, grip: 6, boost: 0 }, 'Cuts through standing water.'),
  tier('tires', 3, 'Tire Warmers', { top: 0, accel: 2, grip: 5, boost: 0 }, 'Grip from the green light.'),
  tier('tires', 4, 'Wide Rears', { top: 0, accel: 0, grip: 6, boost: 0 }, 'More rubber, more traction.'),
  tier('tires', 5, 'Slicks', { top: 1, accel: 0, grip: 7, boost: 0 }, 'No tread, all grip.'),
  tier('tires', 6, 'Endurance Blend', { top: 0, accel: 0, grip: 7, boost: 0 }, 'Grip that lasts the race.'),
  tier('tires', 7, 'Pressure Sensors', { top: 0, accel: 0, grip: 6, boost: 0 }, 'Perfect pressure, every lap.'),
  tier('tires', 8, 'Lightweight Wheels', { top: 1, accel: 3, grip: 6, boost: 0 }, 'Less unsprung weight.'),
  tier('tires', 9, 'Gumball Slicks', { top: 1, accel: 0, grip: 9, boost: 0 }, 'The stickiest rubber made.'),
  // BOOST — boost power and faster draft charging.
  tier('boost', 0, 'Bigger Tank', { top: 0, accel: 0, grip: 0, boost: 0.04 }, 'More boost per fill.'),
  tier('boost', 1, 'Fast Charger', { top: 0, accel: 0, grip: 0, boost: 0.04 }, 'Draft charges the meter quicker.'),
  tier('boost', 2, 'Boost Controller', { top: 0, accel: 0, grip: 0, boost: 0.05 }, 'Smoother, harder delivery.'),
  tier('boost', 3, 'Slipstream Scoop', { top: 0, accel: 0, grip: 0, boost: 0.05 }, 'Drinks the air behind rivals.'),
  tier('boost', 4, 'Overboost', { top: 2, accel: 0, grip: 0, boost: 0.06 }, 'A second kick at full meter.'),
  tier('boost', 5, 'Draft Magnet', { top: 0, accel: 0, grip: 0, boost: 0.06 }, 'Holds the tow from further back.'),
  tier('boost', 6, 'Coolant Spray', { top: 0, accel: 0, grip: 2, boost: 0.06 }, 'Boost without cooking the tires.'),
  tier('boost', 7, 'Boost Map', { top: 0, accel: 0, grip: 0, boost: 0.07 }, 'Every drop of meter, used.'),
  tier('boost', 8, 'Capacitor Bank', { top: 0, accel: 0, grip: 0, boost: 0.07 }, 'Instant charge, instant hit.'),
  tier('boost', 9, 'Afterburner', { top: 3, accel: 0, grip: 0, boost: 0.1 }, 'Fire out the back. Pure speed.'),
];

// Sum the effects of the owned upgrade ids into one bonus object.
export function upgradeBonus(ownedIds) {
  const bonus = { top: 0, accel: 0, grip: 0, boost: 0 };
  for (const up of UPGRADES) {
    if (!ownedIds.includes(up.id)) continue;
    bonus.top += up.effect.top;
    bonus.accel += up.effect.accel;
    bonus.grip += up.effect.grip;
    bonus.boost += up.effect.boost;
  }
  return bonus;
}

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id) || null;
}
