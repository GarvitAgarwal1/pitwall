import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Globe,
  MapPin,
  Zap,
} from 'lucide-react';
import { usePreferences } from '../../store/preferences';
import { calendarApi } from '../../api/domainApis';
import {
  formatSessionInTimezone,
  formatSessionWindowInTimezone,
} from '../../utils/formatters';
import { SectionHeader } from '../../components/ui/Primitives';
import CountryFlag from '../../components/common/CountryFlag';
import Modal from '../../components/common/Modal';

const COMMON_TIMEZONES = [
  'UTC',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Asia/Tokyo',
  'Asia/Kolkata',
  'Australia/Melbourne',
];

const SESSION_BADGE_STYLES = {
  fp1: 'bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-200',
  fp2: 'bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-200',
  fp3: 'bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-200',
  sq: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
  sprint: 'bg-amber-500 text-slate-950 font-black',
  qualifying: 'bg-sky-600 dark:bg-sky-500 text-white font-bold',
  race: 'bg-[#E10600] text-white font-black',
};

function testDayLabel(session, timezone) {
  if (!session.start_utc) {
    const day = new Date(session.local_date).toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
    });
    return `${day} • Time TBC`;
  }
  const win = formatSessionWindowInTimezone(session.start_utc, null, timezone);
  return `${win.dayLabel} • ${win.timeRange}`;
}

function formatWeekendSpan(startDate, endDate) {
  if (!startDate) return '';
  try {
    const start = new Date(`${startDate}T12:00:00Z`);
    const end = endDate ? new Date(`${endDate}T12:00:00Z`) : start;
    const sMonth = start.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    const sDay = start.toLocaleDateString('en-US', { day: 'numeric', timeZone: 'UTC' });
    const eMonth = end.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    const eDay = end.toLocaleDateString('en-US', { day: 'numeric', timeZone: 'UTC' });
    return sMonth === eMonth ? `${sMonth} ${sDay}–${eDay}` : `${sMonth} ${sDay} – ${eMonth} ${eDay}`;
  } catch {
    return startDate;
  }
}

export default function CalendarView() {
  const { timezone, setTimezone } = usePreferences();
  const [retry, setRetry] = useState(0);
  const [calData, setCalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedRace, setSelectedRace] = useState(null);
  const [testingModalOpen, setTestingModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    calendarApi
      .getSeasonCalendar(2027)
      .then((res) => {
        if (active) setCalData(res);
      })
      .catch(() => {
        if (active) setCalData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  const races = calData?.races || [];
  const testing = calData?.pre_season_testing;
  const sprintCount = races.filter((r) => r.is_sprint || r.sprint_date).length;

  const selectedIndex = selectedRace
    ? races.findIndex((r) => r.round === selectedRace.round)
    : -1;
  const prevRace = selectedIndex > 0 ? races[selectedIndex - 1] : null;
  const nextRace =
    selectedIndex >= 0 && selectedIndex < races.length - 1 ? races[selectedIndex + 1] : null;

  return (
    <div className="space-y-8">
      <SectionHeader
        badge={races.length ? `2027 World Championship • ${races.length} Rounds • ${sprintCount} Sprints` : '2027 World Championship'}
        title="2027 Formula 1 Calendar"
        subtitle="Grand Prix dates and session times for all 24 rounds. Provisional times may change."
        rightContent={
          <div className="flex items-center gap-1.5 border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111520] rounded-lg px-2.5 py-1.5">
            <Globe className="w-3.5 h-3.5 text-cyan-700 dark:text-[#00F0FF]" />
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="bg-transparent text-xs font-mono text-slate-900 dark:text-white focus:outline-none cursor-pointer"
              aria-label="Select Timezone"
            >
              {!COMMON_TIMEZONES.includes(timezone) && (
                <option value={timezone} className="bg-white dark:bg-[#111520]">
                  {timezone} (Auto)
                </option>
              )}
              {COMMON_TIMEZONES.map((tz) => (
                <option
                  key={tz}
                  value={tz}
                  className="bg-white dark:bg-[#111520] text-slate-900 dark:text-white"
                >
                  {tz}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Pre-Season Testing Strip (Clickable) */}
      {testing && (
        <button
          type="button"
          onClick={() => setTestingModalOpen(true)}
          className="w-full text-left rounded-2xl border border-slate-300 dark:border-white/10 hover:border-cyan-500/60 dark:hover:border-[#00F0FF]/50 bg-white dark:bg-[#0D111A] p-5 border-l-4 border-l-cyan-600 dark:border-l-[#00F0FF] shadow-sm dark:shadow-none transition-all group space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-[#00F0FF] font-bold">
                Pre-Season Official Testing • Feb 24–27, 2027
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                {testing.title} — {testing.circuit_name}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {testing.locality}, {testing.country}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-cyan-700 dark:text-[#00F0FF] group-hover:translate-x-0.5 transition-transform shrink-0">
              <span>View Test Days</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
            {testing.sessions?.map((s) => {
              return (
                <div key={s.name}>
                  <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    {s.name}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                    {testDayLabel(s, timezone)}
                  </div>
                </div>
              );
            })}
          </div>
        </button>
      )}

      {/* 2027 24-Round Grid */}
      {loading ? (
        <div className="py-16 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          Loading 2027 calendar...
        </div>
      ) : !races.length ? (
        <div role="status" className="py-12 text-center text-sm">
          Calendar unavailable.
          <button type="button" onClick={() => setRetry(value => value + 1)} className="ml-3 font-bold underline">Retry</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {races.map((r) => {
            const raceSess = r.sessions?.find((s) => s.id === 'race');
            const gpWindow = raceSess
              ? formatSessionWindowInTimezone(raceSess.start_utc, null, timezone)
              : null;

            return (
              <button
                key={r.round}
                type="button"
                onClick={() => setSelectedRace(r)}
                className="group hover-lift text-left rounded-2xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] p-5 shadow-sm hover:shadow-md dark:shadow-none transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold tracking-wider text-slate-500 dark:text-slate-400">
                        ROUND {String(r.round).padStart(2, '0')}
                      </span>
                      {r.start_date && (
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          • {formatWeekendSpan(r.start_date, r.end_date || r.date)}
                        </span>
                      )}
                    </div>
                    {(r.is_sprint || r.sprint_date) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        <Zap className="w-3 h-3" /> Sprint
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <CountryFlag value={r.country} showName={false} />
                    <h3 className="font-black text-base text-slate-900 dark:text-white leading-snug group-hover:text-[#E10600] transition-colors truncate">
                      {r.race_name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
                    <span className="truncate">
                      {r.circuit_name} • {r.country}
                    </span>
                  </div>
                </div>

                <div className="w-full pt-3 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 tabular-nums">
                    <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {gpWindow
                        ? `Race: ${gpWindow.dayLabel}, ${gpWindow.timeRange}`
                        : r.time ? formatSessionInTimezone(r.date, r.time, timezone) : 'Race time TBC'}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#C80500] dark:text-[#FF453A] shrink-0">
                    Timings
                    <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Pre-Season Testing Sessions Modal */}
      <Modal
        isOpen={testingModalOpen && Boolean(testing)}
        onClose={() => setTestingModalOpen(false)}
        title="2027 Pre-Season Testing Timetable"
        icon={Clock}
        maxWidth="max-w-2xl"
      >
        {testing && (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {testing.circuit_name}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {testing.locality}, {testing.country} • Feb 24 – Feb 27, 2027
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-800 dark:text-[#00F0FF] border border-cyan-500/30">
                4 Test Days
              </span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/[0.08] border-y border-slate-200 dark:border-white/[0.08]">
              {testing.sessions?.map((s) => {
                return (
                  <div
                    key={s.day}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-16 text-center px-2 py-1 rounded-md text-[11px] font-mono font-bold bg-cyan-600 text-white shrink-0">
                        DAY {s.day}
                      </span>
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {s.name}
                      </span>
                    </div>
                    <div className="text-left sm:text-right font-mono tabular-nums min-[400px]:pl-[76px] sm:pl-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {s.start_utc && 'Your Time: '}{testDayLabel(s, timezone)}
                      </div>
                      {s.start_utc && <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {testing.locality}: {testDayLabel(s, testing.venue_tz)}
                      </div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>

      {/* Race Weekend Full Sessions Modal (Your Time + Track Local Time) */}
      <Modal
        isOpen={Boolean(selectedRace)}
        onClose={() => setSelectedRace(null)}
        title={
          selectedRace
            ? `Round ${String(selectedRace.round).padStart(2, '0')} — ${selectedRace.race_name}`
            : ''
        }
        icon={Flag}
        maxWidth="max-w-2xl"
      >
        {selectedRace && (
          <div className="space-y-5">
            {/* Event Overview Strip */}
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CountryFlag value={selectedRace.country} showName={false} />
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {selectedRace.circuit_name}
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {selectedRace.locality}, {selectedRace.country}
                  {selectedRace.start_date &&
                    ` • ${formatWeekendSpan(selectedRace.start_date, selectedRace.end_date || selectedRace.date)}, 2027`}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {selectedRace.is_sprint ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                    <Zap className="w-3 h-3" /> Sprint Weekend
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                    Standard Weekend
                  </span>
                )}
              </div>
            </div>

            {/* Session Rows (FP1, FP2, FP3 / SQ, Sprint, Qualifying, Grand Prix) */}
            <div className="divide-y divide-slate-200 dark:divide-white/[0.08] border-y border-slate-200 dark:border-white/[0.08]">
              {(selectedRace.sessions || []).map((sess) => {
                const userWin = formatSessionWindowInTimezone(
                  sess.start_utc,
                  null,
                  timezone
                );
                const trackWin = formatSessionWindowInTimezone(
                  sess.start_utc,
                  null,
                  selectedRace.venue_tz || 'UTC'
                );
                const badgeCls =
                  SESSION_BADGE_STYLES[sess.id] ||
                  'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-slate-200';

                return (
                  <div
                    key={sess.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                      <span
                        className={`w-16 text-center px-2 py-1 rounded-md text-[11px] font-mono shrink-0 ${badgeCls}`}
                      >
                        {sess.short}
                      </span>
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {sess.name}
                      </span>
                      {sess.status === 'provisional' && (
                        <span className="text-[10px] text-amber-800 dark:text-amber-300">Provisional</span>
                      )}
                    </div>

                    <div className="text-left sm:text-right font-mono tabular-nums min-[400px]:pl-[76px] sm:pl-0 shrink-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        Your Time: {userWin.dayLabel} • {userWin.timeRange}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {selectedRace.locality || 'Track'}: {trackWin.dayLabel} • {trackWin.timeRange}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Round Navigation */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={!prevRace}
                onClick={() => prevRace && setSelectedRace(prevRace)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{prevRace ? `R${String(prevRace.round).padStart(2, '0')}` : 'Prev'}</span>
              </button>
              <button
                type="button"
                disabled={!nextRace}
                onClick={() => nextRace && setSelectedRace(nextRace)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <span>{nextRace ? `R${String(nextRace.round).padStart(2, '0')}` : 'Next'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
