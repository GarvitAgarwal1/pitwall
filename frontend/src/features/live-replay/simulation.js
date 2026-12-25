import { outcomeAt } from './raceData.js';

// Only the original grid and the finish are known for untimed races. Remove
// stopped cars without inventing overtakes. Shared cars occupy a single slot.
export function runningOrder(replay, distance) {
  const {grid, finish, timed, laps} = replay;
  const current = new Map((laps.get(distance) || []).map(row => [row.driver,row]));
  const active = [], stopped = [], slots = new Map();
  for (const driver of grid) {
    const result = outcomeAt(driver,distance,finish,timed);
    const row = {driver, ...current.get(driver), result};
    if (distance >= finish) {
      row.position = driver.result.position;
    } else if (result) {
      stopped.push(row);
      continue;
    } else if (timed && distance > 0) {
      row.position = row.lap?.position;
    } else if (driver.grid > 0) {
      const key = driver.shared && driver.car ? driver.car : driver;
      if (!slots.has(key)) slots.set(key, slots.size+1);
      row.position = distance < 0 ? driver.grid : slots.get(key);
    }
    active.push(row);
  }
  active.sort((a,b) => (a.position || Infinity) - (b.position || Infinity));
  stopped.sort((a,b) => (b.result.laps ?? -1) - (a.result.laps ?? -1));
  return active.concat(stopped);
}

export function lapSteps(replay) {
  // The grid precedes the opening lap, even for a zero-lap retirement.
  return [-1,...Array.from({length:replay.finish},(_,i)=>i+1)];
}

// A timing feed supplies crossings, not GPS. Convert consecutive lap times
// to a common elapsed clock. A gap ends that driver's usable time series.
export function timingClock(replay) {
  const times = new Map();
  const leaders = [0];
  for (const driver of replay.grid) {
    const elapsed = [0];
    for (const lap of [...(driver.laps || [])].sort((a,b)=>a.number-b.number)) {
      if (lap.number !== elapsed.length || !(lap.time > 0)) break;
      const time = elapsed.at(-1) + lap.time;
      elapsed.push(time);
      leaders[lap.number] = Math.min(time,leaders[lap.number] ?? Infinity);
    }
    times.set(driver,elapsed);
  }
  return {times,leaders};
}

export function estimatedDistance(clock, row, lap) {
  const position = row.position;
  if (!(position > 0)) return null;
  if (lap <= 0) return -(position-1) * 0.008;
  const elapsed = clock.times.get(row.driver);
  const t = clock.leaders[lap];
  if (elapsed?.length > 1 && elapsed.at(-1) >= t && t > 0) {
    const i = elapsed.findIndex(v => v >= t);
    if (i > 0) return i-1+(t-elapsed[i-1])/(elapsed[i]-elapsed[i-1]);
  }
  // Visual separation only. No measured gaps are reported for untimed laps.
  const completed = row.result?.laps;
  if (completed != null && completed < lap) return completed;
  return lap - Math.min(.88,(position-1)*.025);
}

export function simulationFrames(replay) {
  const clock = timingClock(replay);
  return lapSteps(replay).map(lap => {
    const frame = new Map(), shared = new Set();
    for (const row of runningOrder(replay,lap)) {
      const {driver,result} = row;
      if (result && result.code !== 'Finished') continue;
      if (driver.shared && driver.car && shared.has(driver.car)) continue;
      const distance = estimatedDistance(clock,row,lap);
      if (distance == null) continue;
      if (driver.shared && driver.car) shared.add(driver.car);
      frame.set(driver,distance);
    }
    return frame;
  });
}
