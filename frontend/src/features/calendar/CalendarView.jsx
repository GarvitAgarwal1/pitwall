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
import { sessionTime, weekendSpan } from './sessionTimes';
import SessionSchedule, { TimeSwitch } from './SessionSchedule';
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

export default function CalendarView() {
  const { timezone, setTimezone } = usePreferences();
  const [trackTime, setTrackTime] = useState(false);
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

  const zoneFor = (event) => trackTime ? event.venue_tz : timezone;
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
        title="Race calendar"
        subtitle="Grand Prix dates and session times for all 24 rounds. Provisional times may change."
        rightContent={
          <div className="flex flex-col gap-2 items-start lg:items-end">
            <TimeSwitch trackTime={trackTime} onChange={setTrackTime} />
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 dark:text-slate-300">
              <Globe className="w-3.5 h-3.5 text-cyan-700 dark:text-[#00F0FF]" />
              {trackTime ? (
                <span>Local time at each circuit</span>
              ) : (
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="bg-transparent text-xs font-mono text-slate-900 dark:text-white cursor-pointer max-w-[210px]"
                  aria-label="Select Timezone"
                >
                  {[...new Set([timezone, ...COMMON_TIMEZONES])].map(tz => (
                    <option key={tz} value={tz} className="bg-white dark:bg-[#111520]">{tz}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
        }
      />

      {/* Pre-Season Testing Strip (Clickable) */}
      {testing && (
        <button
          type="button"
          onClick={() => setTestingModalOpen(true)}
          className="pw-test-days w-full text-left rounded-2xl border border-slate-300 dark:border-white/10 hover:border-cyan-500/60 dark:hover:border-[#00F0FF]/50 bg-white dark:bg-[#0D111A] p-5 border-l-4 border-l-cyan-600 dark:border-l-[#00F0FF] shadow-sm dark:shadow-none transition-all group space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-[#00F0FF] font-bold">
                Pre-Season Official Testing • {weekendSpan(testing, zoneFor(testing))}, 2027
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                {testing.circuit_name}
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
              const time = sessionTime(s, zoneFor(testing));
              return (
                <div key={s.name}>
                  <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    {s.name}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                    {time.weekday}, {time.day} {time.month} • {time.range}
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
            const zone = zoneFor(r);
            const gpWindow = sessionTime(raceSess || {
              local_date: r.date,
              start_utc: r.time && r.date ? `${r.date}T${r.time}` : null,
            }, zone);

            return (
              <button
                key={r.round}
                type="button"
                onClick={() => setSelectedRace(r)}
                className="pw-round group hover-lift text-left rounded-2xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] p-5 shadow-sm hover:shadow-md dark:shadow-none transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold tracking-wider text-slate-500 dark:text-slate-400">
                        ROUND {String(r.round).padStart(2, '0')}
                      </span>
                      {r.start_date && (
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          • {weekendSpan(r, zone)}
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
                    <h3 className="font-black text-base text-slate-900 dark:text-white leading-snug group-hover:text-[#E10600] transition-colors">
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
                      {gpWindow.time === 'TBC' ? 'Race time TBC' : (
                        <span className="inline-flex flex-wrap items-baseline gap-x-2">
                          <span className="font-sans">Race: {gpWindow.weekday} {gpWindow.day} {gpWindow.month}</span>
                          <strong>{gpWindow.time}</strong>
                        </span>
                      )}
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {testing.circuit_name}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {testing.locality}, {testing.country} • {weekendSpan(testing, zoneFor(testing))}, 2027
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-800 dark:text-[#00F0FF] border border-cyan-500/30">
                {testing.sessions?.length} Test Days
              </span>
            </div>

            <SessionSchedule event={testing} timezone={timezone} trackTime={trackTime} onChange={setTrackTime} />
          </div>
        )}
      </Modal>

      {/* Race weekend schedule */}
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
          <div className="space-y-4">
            {/* Event Overview Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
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
                    ` • ${weekendSpan(selectedRace, zoneFor(selectedRace))}, 2027`}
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

            <SessionSchedule event={selectedRace} timezone={timezone} trackTime={trackTime} onChange={setTrackTime} />

            {/* Footer Round Navigation */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                aria-label={prevRace ? `Previous round: ${prevRace.race_name}` : 'Previous round'}
                disabled={!prevRace}
                onClick={() => prevRace && setSelectedRace(prevRace)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{prevRace ? `R${String(prevRace.round).padStart(2, '0')}` : 'Prev'}</span>
              </button>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{selectedIndex + 1} / {races.length}</span>
              <button
                type="button"
                aria-label={nextRace ? `Next round: ${nextRace.race_name}` : 'Next round'}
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
