// Relative to a fresh medium on every lap. The wear slider scales these illustrative rates.
export const compounds = {
  Soft: { pace: -.48, wear: .14 },
  Medium: { pace: 0, wear: .08 },
  Hard: { pace: .4, wear: .045 },
};
export const plans = [
  ['Medium','Hard'], ['Soft','Hard'], ['Hard','Medium'],
  ['Soft','Medium','Soft'], ['Medium','Hard','Medium'], ['Soft','Medium','Hard'],
];

export function stintCost(tyre, laps, wearScale) {
  const { pace, wear } = compounds[tyre];
  return pace * laps + wear * wearScale * laps * (laps - 1) / 2;
}

export function evaluatePlan(tyres, stops, rules) {
  const ends = [...stops, rules.laps];
  const lengths = ends.map((end,i) => end - (ends[i-1] || 0));
  if (tyres.length !== lengths.length || lengths.some(n => !Number.isInteger(n) || n < 1)) {
    throw new RangeError('Each stint must contain at least one lap.');
  }
  const pitCost = rules.loss * stops.length;
  const tyreCost = tyres.reduce((sum,t,i) => sum + stintCost(t, lengths[i], rules.wear), 0);
  return { lengths, tyreCost, pitCost, total: pitCost + tyreCost, stops };
}

export function optimise(tyres, rules) {
  let best;
  for (let first=1; first<=rules.laps-tyres.length+1; first++) {
    const last = tyres.length === 3 ? rules.laps-1 : first+1;
    for (let second=first+1; second<=last; second++) {
      const plan = evaluatePlan(tyres, tyres.length===3 ? [first,second] : [first], rules);
      if (!best || plan.total < best.total) best = plan;
    }
  }
  return best;
}
