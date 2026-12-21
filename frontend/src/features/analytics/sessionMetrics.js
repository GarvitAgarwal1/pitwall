// These calculations never substitute a running position for a published result.
export function sessionType(name) {
  if (/shootout|qualifying/i.test(name)) return /sprint/i.test(name) ? 'sq' : 'quali';
  if (name === 'Sprint') return 'sprint';
  return name === 'Race' ? 'race' : 'practice';
}

export const views = {
  race: ['positions', 'pace', 'strategy', 'sectors'],
  sprint: ['positions', 'start', 'pace'],
  quali: ['phases', 'sectors', 'pace'],
  sq: ['phases', 'sectors', 'pace'],
  practice: ['best', 'runs', 'sectors', 'pace'],
};

export function places(driver, opening = false) {
  const finish = opening ? driver.laps.find(lap => lap.number === 1)?.position : driver.result?.position;
  if (driver.shared || !driver.grid || !finish || (!opening && driver.result?.status)) return null;
  return driver.grid - finish;
}

export function median(times) {
  if (!times.length) return null;
  const sorted = [...times].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
}

export function longRuns(drivers, compound) {
  return drivers.flatMap(driver => {
    const stints = driver.stints.filter(s => !compound || s.compound === compound);
    const runs = stints.map(stint => {
      // Trim both ends, since a pit entry may be recorded as an ordinary lap.
      const laps = driver.laps.filter(l => l.number > stint.start && l.number < stint.end
        && !l.out_lap && l.time > 0);
      return { driver, stint, count: laps.length, time: median(laps.map(l => l.time)) };
    }).filter(run => run.count >= 4);
    return runs.sort((a, b) => b.count - a.count || a.time - b.time).slice(0, 1);
  }).sort((a, b) => a.time - b.time);
}

export function rankedTimes(drivers, phase = null) {
  return drivers.filter(d => !['DSQ', 'DNS'].includes(d.result?.status)).map(driver => ({
    driver,
    time: phase == null ? driver.result?.duration : driver.result?.phases?.[phase],
  })).filter(row => row.time > 0).sort((a, b) => a.time - b.time);
}

export function traceData(drivers, metric, reference, filter, lastLap) {
  const rows = Array.from({ length: lastLap }, (_, i) => ({ lap: i + 1 }));
  const pace = metric === 'time' || metric === 'delta';
  for (const driver of drivers) {
    const standard = filter && pace && median(driver.laps
      .filter(l => !l.out_lap && l.time > 0).map(l => l.time));
    for (const lap of driver.laps) {
      if (pace && filter && (lap.out_lap || (standard && lap.time > standard * 1.12))) continue;
      const value = pace ? lap.time : metric === 'gap' ? lap.finish_time : lap.position;
      if (Number.isFinite(value)) rows[lap.number - 1][driver.number] = value;
    }
  }
  if (metric === 'gap' || metric === 'delta') {
    for (const row of rows) {
      const base = row[reference];
      for (const driver of drivers) {
        const value = row[driver.number];
        row[driver.number] = base == null || value == null ? null : +(value - base).toFixed(3);
      }
    }
  }
  return rows;
}

export function sessionHighlights(drivers, type) {
  const winner = drivers.find(d => d.result?.position === 1 && !d.result.status);
  const second = drivers.find(d => d.result?.position === 2 && !d.result.status);
  const fastest = drivers.filter(d => d.best_lap && d.result?.status !== 'DSQ')
    .sort((a,b) => a.best_lap - b.best_lap)[0];
  const mover = drivers.filter(d => places(d) > 0).sort((a,b) => places(b) - places(a))[0];
  const speed = drivers.filter(d => d.top_speed).sort((a,b) => b.top_speed - a.top_speed)[0];
  const distance = drivers.filter(d => d.result?.laps).sort((a,b) => b.result.laps - a.result.laps)[0];
  const phase = type === 'sq' || type === 'quali'
    ? [2, 1, 0].find(i => drivers.some(d => d.result?.phases?.[i])) ?? null : null;
  const top = rankedTimes(drivers, phase);
  const margin = top.length > 1 ? +(top[1].time - top[0].time).toFixed(3) : null;
  return { winner, second, fastest, mover, speed, distance, margin, top, phase };
}
