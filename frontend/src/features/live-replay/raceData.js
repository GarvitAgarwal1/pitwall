// Archived positions describe a driver's own lap crossing. Never fill missing
// positions with finishing order or extrapolate the location of a lapped car.
export function indexRace(session) {
  const laps = new Map();
  for (const driver of session.drivers) {
    const entries = new Map((driver.laps || []).map(l => [l.number, l]));
    for (const [number, lap] of entries) {
      if (!(number > 0)) continue;
      if (!laps.has(number)) laps.set(number, []);
      const stint = driver.stints?.find(s => s.start <= number && s.end >= number);
      const previous = number === 1 ? driver.grid : entries.get(number - 1)?.position;
      laps.get(number).push({
        driver, lap, stint,
        change: previous > 0 && lap.position > 0 ? previous - lap.position : null,
      });
    }
  }
  for (const rows of laps.values()) {
    rows.sort((a, b) => (a.lap.position || Infinity) - (b.lap.position || Infinity) ||
      a.driver.code.localeCompare(b.driver.code));
  }
  return { laps, count: Math.max(0, ...laps.keys()) };
}

export function availableRaces(meetings) {
  return meetings.flatMap(m => m.sessions.filter(s => /\/(r|s)$/.test(s.key))
    .map(s => ({ key: s.key, name: m.name + (s.key.endsWith('/s') ? ' · Sprint' : '') })));
}

export const archiveYears = Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i);

const nonStarters = new Set(['DNS', 'DNQ', 'DNPQ', 'DNP']);
const labels = {
  DNF: 'Retired', DNS: 'Did not start', DNQ: 'Did not qualify',
  DNPQ: 'Did not pre-qualify', DNP: 'Did not participate',
  DSQ: 'Disqualified', EX: 'Excluded', NC: 'Not classified',
};

export function isRetirement(driver) {
  const { status, position } = driver.result;
  // A late retirement can still earn a classified position and points.
  return status === 'DNF' || (position > 0 && !status && Boolean(driver.reason));
}

export function lapTotal(n) {
  if (n == null) return '';
  return n + (n === 1 ? ' lap' : ' laps');
}

// Numbers here are each car's completed distance, not the leader's lap at
// the incident. Never infer a retirement from a gap in the timing feed.
export function outcomeAt(driver, distance, finish, timed) {
  const { status, laps } = driver.result;
  const atEnd = distance >= finish;
  const retired = isRetirement(driver);
  const known = nonStarters.has(status) || atEnd ||
    (retired && laps != null && (timed ? distance > laps : distance >= laps));
  return known ? finalOutcome(driver, atEnd) : null;
}

export function finalOutcome(driver, atEnd = true) {
  const { status, position, laps } = driver.result;
  const retired = isRetirement(driver);
  const code = status || (retired ? 'Retired' : 'Finished');
  const classified = position > 0 && atEnd ? 'P' + position : '';
  return {
    code, retired, classified,
    label: labels[code] || code,
    reason: driver.reason || '',
    laps,
  };
}

export function entryName(driver) {
  const car = driver.car ? ' #' + driver.car : '';
  return driver.name + (driver.shared ? ' · Shared car' + car : car);
}

export function buildReplay(session) {
  const { laps, count } = indexRace(session);
  const timed = count > 0;
  const finish = Math.max(count, ...session.drivers.map(d => d.result.laps || 0));
  const events = new Map();
  function record(n, driver, type, time) {
    if (!Number.isInteger(n) || n < 0 || n > finish) return;
    if (!events.has(n)) events.set(n, []);
    events.get(n).push({ driver, type, time });
  }
  for (const driver of session.drivers) {
    if (isRetirement(driver)) record(driver.result.laps, driver, 'retired');
    if (driver.best_lap > 0 && driver.best_lap_number > 0) {
      record(driver.best_lap_number, driver, 'best', driver.best_lap);
    }
    for (const [lap, time] of driver.stops || []) record(lap, driver, 'stop', time);
  }
  // The grid has its own frame so zero-lap retirements aren't shown before the start.
  const steps = timed ? Array.from({ length:finish }, (_,i) => i+1)
    : [-1, ...Array.from(new Set([...events.keys(), finish])).sort((a,b) => a-b)];
  const grid = [...session.drivers].sort((a,b) =>
    (a.grid || Infinity) - (b.grid || Infinity) || a.name.localeCompare(b.name));
  return { timed, laps, steps, events, finish, grid };
}

export function followDriver(driver, replay, distance) {
  const { timed, finish, laps, steps } = replay;
  const result = outcomeAt(driver, distance, finish, timed);
  const current = laps.get(distance)?.find(row => row.driver === driver);
  const last = (driver.laps || []).reduce((prev, lap) =>
    lap.number > 0 && lap.number <= distance && (!prev || lap.number > prev.number) ? lap : prev, null);
  let outcome = finish;
  if (nonStarters.has(driver.result.status)) outcome = steps[0];
  else if (isRetirement(driver) && driver.result.laps != null) {
    outcome = Math.min(finish, driver.result.laps + (timed ? 1 : 0));
  }
  return { current, last, result, outcomeIndex:steps.indexOf(outcome) };
}

