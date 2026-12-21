import React from 'react';
import { Globe } from 'lucide-react';
import { sessionTime } from './sessionTimes';

export function TimeSwitch({ trackTime, onChange }) {
  return (
    <div
      role="group"
      aria-label="Schedule time zone"
      className="inline-grid grid-cols-2 rounded-full bg-slate-200 dark:bg-[#30323C] p-1 shrink-0"
    >
      {['My Time', 'Track Time'].map((label, index) => {
        const isTrack = index === 1;
        const active = trackTime === isTrack;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(isTrack)}
            className={`min-h-9 rounded-full px-4 sm:px-5 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              active
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-700 dark:text-slate-100 hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export default function SessionSchedule({ event, timezone, trackTime, onChange }) {
  const zone = trackTime ? event.venue_tz : timezone;
  const sessions = event.sessions || [];
  const hasTimes = sessions.some(session => session.start_utc);
  return (
    <section aria-label="Session schedule" className="space-y-3">
      {hasTimes && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-300">
            <Globe className="w-4 h-4 text-cyan-700 dark:text-[#00F0FF]" />
            {zone?.replaceAll('_', ' ') || 'Time zone unavailable'}
          </div>
          <TimeSwitch trackTime={trackTime} onChange={onChange} />
        </div>
      )}
      <ol aria-live="polite" className="divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10">
        {sessions.map(session => {
          const time = sessionTime(session, zone);
          const race = session.id === 'race';
          return (
            <li
              key={session.id || session.day}
              className="grid grid-cols-[auto_minmax(0,1fr)] min-[360px]:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 sm:gap-x-6 gap-y-1 py-2.5 [@media(min-height:820px)]:py-4"
            >
              <div className="row-span-2 min-[360px]:row-span-1 w-11 sm:w-14 pr-3 sm:pr-5 border-r border-slate-300 dark:border-white/15 text-center tabular-nums">
                <div className="font-display font-black text-xl sm:text-2xl leading-none">{time.day}</div>
                <div className="mt-1 text-[11px] font-mono font-bold uppercase leading-none text-slate-600 dark:text-slate-300">{time.month}</div>
              </div>
              <div>
                <h4 className={`font-display font-black text-sm sm:text-lg leading-tight uppercase ${race ? 'text-[#C80500] dark:text-[#FF5148]' : ''}`}>
                  {session.id === 'sprint' ? 'Sprint' : session.name}
                </h4>
                {session.status === 'provisional' && (
                  <div className="mt-1 text-[10px] font-mono font-semibold text-amber-800 dark:text-amber-300">Provisional</div>
                )}
              </div>
              <div className="min-[360px]:text-right font-mono tabular-nums">
                <div className="text-xs sm:text-base font-bold whitespace-nowrap">{time.range}</div>
                {time.endDate && <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">Ends {time.endDate}</div>}
              </div>
            </li>
          );
        })}
      </ol>
      {!sessions.length && <p role="status" className="text-sm">Session times are not yet available.</p>}
    </section>
  );
}
