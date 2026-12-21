const formatters = new Map();

function localParts(instant, timeZone) {
  if (!instant || !timeZone || !Number.isFinite(Date.parse(instant))) return null;
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      });
    } catch {
      return null;
    }
    formatters.set(timeZone, formatter);
  }
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(instant)).map(({ type, value }) => [type, value]),
  );
  return {
    day: parts.day,
    month: parts.month,
    weekday: parts.weekday,
    date: `${parts.day} ${parts.month} ${parts.year}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

export function sessionTime(session, timeZone) {
  const start = localParts(session.start_utc, timeZone);
  if (!start) {
    // Testing dates without a published time are venue dates, not UTC instants.
    const date = localParts(session.local_date, 'UTC');
    return { ...date, time: 'TBC', range: 'Time TBC' };
  }

  // A Grand Prix's calendar slot is not a scheduled finish.
  const end = session.id !== 'race' && localParts(session.end_utc, timeZone);
  return {
    ...start,
    range: end ? `${start.time} – ${end.time}` : start.time,
    endDate: end && end.date !== start.date ? `${end.day} ${end.month}` : null,
  };
}

export function weekendSpan(event, timeZone) {
  const sessions = event.sessions || [];
  const first = localParts(sessions[0]?.start_utc, timeZone) || localParts(event.start_date, 'UTC');
  const last = localParts(sessions.at(-1)?.start_utc, timeZone) || localParts(event.end_date || event.date, 'UTC');
  if (!first || !last) return '';
  const start = `${first.month} ${Number(first.day)}`;
  if (first.date === last.date) return start;
  return first.month === last.month
    ? `${start}–${Number(last.day)}`
    : `${start} – ${last.month} ${Number(last.day)}`;
}
