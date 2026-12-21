import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sessionTime, weekendSpan } from '../src/features/calendar/sessionTimes.js';

const schedule = new URL('../../backend/app/data/season_2027.json', import.meta.url);
const { races, pre_season_testing: testing } = JSON.parse(readFileSync(schedule, 'utf8'));

test('track times match the stored venue dates and clocks across the season', () => {
  const venueDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  for (const event of races) {
    for (const session of event.sessions) {
      const label = event.race_name + ' ' + session.name;
      const time = sessionTime(session, event.venue_tz);
      assert.equal(time.date, venueDate.format(new Date(session.local_date)), label);
      assert.equal(time.time, session.local_start, label);
      const expected = session.id === 'race'
        ? session.local_start
        : session.local_start + ' – ' + session.local_end;
      assert.equal(time.range, expected, label);
    }
  }
});

test('Abu Dhabi displays the full sprint schedule in India, with only the race start', () => {
  const event = races.find(race => race.race_name === 'Abu Dhabi Grand Prix');
  assert.deepEqual(event.sessions.map(s => sessionTime(s, 'Asia/Kolkata').range), [
    '15:00 – 16:00', '19:00 – 19:44', '15:30 – 16:30', '19:30 – 20:30', '18:30',
  ]);
});

test('Las Vegas changes the weekend dates as well as the race time', () => {
  const event = races.find(race => race.race_name === 'Las Vegas Grand Prix');
  const race = event.sessions.find(s => s.id === 'race');
  assert.equal(weekendSpan(event, event.venue_tz), 'Nov 18–20');
  assert.equal(weekendSpan(event, 'Asia/Kolkata'), 'Nov 19–21');
  assert.equal(sessionTime(race, event.venue_tz).weekday, 'Sat');
  assert.equal(sessionTime(race, 'Asia/Kolkata').weekday, 'Sun');
});

test('date-only testing days never shift or display invented start times', () => {
  const zone = 'America/Los_Angeles';
  assert.equal(weekendSpan(testing, zone), 'Feb 24–27');
  const first = sessionTime(testing.sessions[0], zone);
  assert.equal(first.date, '24 Feb 2027');
  assert.equal(first.range, 'Time TBC');
});

test('an overnight session identifies the end date and uses a 24-hour clock', () => {
  const session = { start_utc: '2027-05-31T18:00:00Z', end_utc: '2027-05-31T19:00:00Z' };
  const time = sessionTime(session, 'Asia/Kolkata');
  assert.equal(time.range, '23:30 – 00:30');
  assert.equal(time.endDate, '01 Jun');
});
