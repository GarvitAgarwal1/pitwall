import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  Eye,
  EyeOff,
  Flag,
  MapPin,
  Newspaper,
  Play,
  Shield,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import apiClient from '../../api/client';
import { calendarApi, standingsApi } from '../../api/domainApis';
import { usePreferences } from '../../store/preferences';
import { formatCountdown, formatSessionInTimezone } from '../../utils/formatters';
import { getTeamColor } from '../../utils/theme';
import { getCurrentCarImage } from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';
import { StatCard } from '../../components/ui/Primitives';

function SeasonDates({ calendar, timezone }) {
  const testing = calendar?.pre_season_testing;
  const opener = calendar?.races?.find(r => r.round === 1);
  const start = opener?.sessions?.find(session => session.id === 'race')?.start_utc;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!start || Date.parse(start) <= Date.now()) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= Date.parse(start)) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [start]);

  const dateLabel = (date) => new Date(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', timeZone: 'UTC',
  });
  const pending = calendar === undefined ? 'Loading schedule…' : 'Schedule unavailable';
  const remaining = Math.ceil((Date.parse(start) - now) / 1000);
  const countdown = formatCountdown(remaining);
  const firstTest = testing?.sessions?.[0]?.start_utc;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-4 xl:w-[325px] min-w-0 shrink-0">
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.03] p-4 border-l-[3px] border-l-cyan-600 dark:border-l-[#00F0FF]">
        <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-[#00F0FF] font-bold">2027 Pre-Season Testing</div>
        <div className="mt-2 font-bold text-slate-900 dark:text-white">
          {testing ? `${testing.country} · ${dateLabel(testing.start_date)} – ${dateLabel(testing.end_date)}` : pending}
        </div>
        {testing && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
          {firstTest ? formatSessionInTimezone(testing.start_date, firstTest, timezone) : 'Session times to be confirmed'}
        </p>}
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.03] p-4 border-l-[3px] border-l-[#E10600]">
        <div className="text-[11px] font-mono uppercase tracking-wider text-[#C80500] dark:text-[#FF453A] font-bold">
          Round 1 · {opener?.race_name || 'Grand Prix'}
        </div>
        {remaining > 0 && <div className="grid grid-cols-4 gap-2 mt-2.5 text-center font-mono">
          {Object.entries(countdown).map(([unit, value]) => (
            <div key={unit} className="rounded-lg bg-white dark:bg-[#090B10] border border-slate-200 dark:border-white/10 py-1.5">
              <div className="text-lg font-black tabular-nums text-slate-900 dark:text-white leading-none">{value}</div>
              <div className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5">{unit[0].toUpperCase()}</div>
            </div>
          ))}
        </div>}
        <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-2">
          {start ? formatSessionInTimezone(opener.date, start, timezone) : pending}
        </div>
      </div>
    </div>
  );
}

function StandingsStatus({ rows }) {
  return <p role="status" className="py-6 text-xs font-mono text-slate-500 dark:text-slate-400">
    {rows === null ? 'Loading standings…' : 'Standings unavailable'}
  </p>;
}

export default function HomeView({ onNavigate }) {
  const { timezone, spoilerFree } = usePreferences();
  const [revealSpoiler, setRevealSpoiler] = useState(false);
  const [calendar, setCalendar] = useState();
  const [drivers2026, setDrivers2026] = useState(null);
  const [constructors2026, setConstructors2026] = useState(null);
  const [latestNews, setLatestNews] = useState(null);
  const [carImgErr, setCarImgErr] = useState(false);
  useEffect(() => {
    let active = true;
    const show = (setter) => (data) => { if (active) setter(data); };
    calendarApi.getSeasonCalendar(2027).catch(() => null).then(show(setCalendar));
    standingsApi.getDriverStandings(2026).then(res => res?.standings || []).catch(() => []).then(show(setDrivers2026));
    standingsApi.getConstructorStandings(2026).then(res => res?.standings || []).catch(() => []).then(show(setConstructors2026));
    apiClient.get('/news', { params: { limit: 4 }, cacheResponse: res => res?.articles?.length })
      .then(res => res?.articles || []).catch(() => []).then(show(setLatestNews));
    return () => { active = false; };
  }, []);

  const hideWinners = spoilerFree && !revealSpoiler;
  const top3Drivers = drivers2026?.slice(0, 3) || [];
  const top3Teams = constructors2026?.slice(0, 3) || [];
  const champ = top3Drivers[0];
  const wccChamp = top3Teams[0];
  const champCarUrl = wccChamp && getCurrentCarImage(wccChamp.constructor_id);
  const wccColor = getTeamColor(wccChamp?.constructor_name);

  return (
    <div className="space-y-8">
      {/* 1. Clean Hero Stage */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 sm:p-8 shadow-sm dark:shadow-none">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#C80500] dark:text-[#FF453A] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#E10600]" />
              Pitwall Command Center • 2027 Season Prep
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-black tracking-tight text-slate-900 dark:text-white leading-[1.1]">
              Formula 1 Intelligence. <span className="text-[#E10600]">1950–2027</span>.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Explore live paddock headlines, 2026 championship standings, the 2027 11-team grid, historical circuits, race replay telemetry, and strategy simulations.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('standings')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#c80500] text-white font-semibold text-xs uppercase tracking-wider transition-colors"
              >
                <Trophy className="w-4 h-4" />
                Standings
              </button>
              <button
                type="button"
                onClick={() => onNavigate('teams')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] hover:border-slate-400 dark:hover:border-white/30 text-slate-800 dark:text-slate-100 font-semibold text-xs uppercase tracking-wider transition-colors"
              >
                <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Teams & Drivers
              </button>
              <button
                type="button"
                onClick={() => onNavigate('circuits')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] hover:border-slate-400 dark:hover:border-white/30 text-slate-800 dark:text-slate-100 font-semibold text-xs uppercase tracking-wider transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#E10600]" />
                Circuits
              </button>
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] hover:border-slate-400 dark:hover:border-white/30 text-slate-800 dark:text-slate-100 font-semibold text-xs uppercase tracking-wider transition-colors"
              >
                <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                F1 Guide
              </button>
            </div>
          </div>

          <SeasonDates calendar={calendar} timezone={timezone} />
        </div>
      </section>

      {/* 2. Key Season Metrics Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          accent="red"
          icon={Trophy}
          label="2026 World Champion"
          value={hideWinners ? 'SPOILER HIDDEN' : champ ? `${champ.given_name} ${champ.family_name}` : drivers2026 ? 'Unavailable' : 'Loading…'}
          subtext={hideWinners ? 'Reveal in snapshot below' : champ && `${champ.constructor_name} • ${champ.points} PTS (${champ.wins} wins)`}
        />
        <StatCard
          accent="cyan"
          icon={Shield}
          label="2026 Constructors"
          value={hideWinners ? 'SPOILER HIDDEN' : wccChamp?.constructor_name || (constructors2026 ? 'Unavailable' : 'Loading…')}
          subtext={hideWinners ? 'Spoiler guard active' : wccChamp && `${wccChamp.points} PTS • ${wccChamp.wins} GP wins`}
        />
        <StatCard
          accent="emerald"
          icon={Flag}
          label="2026 Championship"
          value="23 Rounds"
          subtext="Concluded Dec 6 • Abu Dhabi"
        />
        <StatCard
          accent="amber"
          icon={Zap}
          label="2027 Championship"
          value="24 Rounds"
          subtext="11 Constructors • 22 Race Drivers"
        />
      </section>

      {/* 3. Championship Snapshot & Live Paddock Wire */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              2026 Championship & Paddock Wire
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Final WDC & WCC podium standings alongside the latest Formula 1 headlines
            </p>
          </div>
          <div className="flex items-center gap-3">
            {spoilerFree && (
              <button
                type="button"
                onClick={() => setRevealSpoiler((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 transition-colors"
              >
                {revealSpoiler ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {revealSpoiler ? 'Mask Results' : 'Reveal Spoilers'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('standings')}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#C80500] dark:text-[#FF453A] hover:underline"
            >
              Full Standings <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* Clean Constructors' Champion Banner */}
        {!hideWinners && champCarUrl && !carImgErr && (
          <button
            type="button"
            onClick={() => onNavigate('teams')}
            className="hover-lift w-full text-left rounded-2xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] p-5 sm:p-6 shadow-sm dark:shadow-none flex flex-col md:flex-row items-center justify-between gap-6"
            style={{
              backgroundImage: `radial-gradient(circle at 90% 50%, ${wccColor}1E 0%, transparent 60%)`,
            }}
          >
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C80500] dark:text-[#00F0FF] font-bold">
                2026 Constructors' Champion
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {wccChamp.constructor_name} — {wccChamp.points} PTS
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                View all 11 constructors, team principals, power units & 2027 driver lineups →
              </p>
            </div>
            <div className="rounded-xl px-3 py-1.5 bg-slate-100/80 dark:bg-transparent shrink-0">
              <img
                src={champCarUrl}
                alt={`${wccChamp.constructor_name} Car Livery`}
                className="h-16 sm:h-20 w-auto object-contain drop-shadow-md dark:drop-shadow-xl"
                onError={() => setCarImgErr(true)}
              />
            </div>
          </button>
        )}

        {/* 3-Column Snapshot: Top 3 WDC + Top 3 WCC + Latest Paddock News */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Top 3 Drivers */}
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-white/10 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400 font-semibold">
              <span>2026 Top 3 Drivers</span>
              <span>PTS</span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
              {!top3Drivers.length && <StandingsStatus rows={drivers2026} />}
              {top3Drivers.map((d) => {
                const color = getTeamColor(d.constructor_name);
                return (
                  <div key={d.driver_id} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: hideWinners ? undefined : color }} />
                      <span className="font-mono text-xs font-bold w-6 text-slate-500 dark:text-slate-400">
                        P{d.position}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {hideWinners ? '••••• •••••••' : `${d.given_name} ${d.family_name}`}
                          </span>
                          {!hideWinners && <CountryFlag value={d.nationality} showName={false} />}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {hideWinners ? 'Hidden' : `${d.constructor_name} • ${d.wins} wins`}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono font-black text-base tabular-nums text-slate-950 dark:text-[#00F0FF] shrink-0">
                      {hideWinners ? '---' : d.points}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top 3 Constructors */}
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-white/10 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400 font-semibold">
              <span>2026 Top 3 Constructors</span>
              <span>PTS</span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
              {!top3Teams.length && <StandingsStatus rows={constructors2026} />}
              {top3Teams.map((t) => {
                const color = getTeamColor(t.constructor_name);
                return (
                  <button
                    key={t.constructor_id}
                    type="button"
                    disabled={hideWinners}
                    onClick={() => onNavigate('teams', t.constructor_id)}
                    className="w-full text-left flex items-center justify-between gap-3 py-3.5 hover:opacity-85 transition-opacity"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: hideWinners ? undefined : color }} />
                      <span className="font-mono text-xs font-bold w-6 text-slate-500 dark:text-slate-400">
                        P{t.position}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {hideWinners ? '•••••••' : t.constructor_name}
                          </span>
                          {!hideWinners && <CountryFlag value={t.nationality} showName={false} />}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {hideWinners ? '–' : `${t.wins} Grand Prix wins`}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono font-black text-base tabular-nums text-slate-950 dark:text-[#00F0FF] shrink-0">
                      {hideWinners ? '---' : t.points}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Latest Live Paddock Headlines */}
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 shadow-sm dark:shadow-none flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-white/10 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Newspaper className="w-3.5 h-3.5 text-[#E10600]" />
                  Latest Paddock News
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="text-[#C80500] dark:text-[#FF453A] hover:underline"
                >
                  All →
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {latestNews === null ? (
                  <p role="status" className="py-6 text-xs font-mono text-slate-500 dark:text-slate-400">Loading headlines…</p>
                ) : latestNews.length > 0 ? (
                  latestNews.slice(0, 3).map((item, idx) => (
                    <a
                      key={item.link || idx}
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block py-3 group"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                        <span className="font-bold uppercase text-[#C80500] dark:text-[#FF453A]">
                          {item.source}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {item.pub_date ? new Date(item.pub_date).toLocaleDateString() : 'Live'}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mt-1 line-clamp-2 group-hover:underline">
                        {item.title}
                      </div>
                    </a>
                  ))
                ) : (
                  <div className="py-6 text-xs font-mono text-slate-500 dark:text-slate-400">
                    Open the News tab for live updates across global F1 outlets.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Core Tools Launchpad */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            id: 'analytics',
            icon: Activity,
            accent: 'text-purple-700 dark:text-purple-400 border-t-purple-500',
            tag: 'Analytics',
            title: 'Pace & Telemetry',
            desc: 'Compare tyre degradation, speed traces, and 1950–2026 head-to-head stats.',
          },
          {
            id: 'replay',
            icon: Play,
            accent: 'text-sky-700 dark:text-sky-400 border-t-sky-500',
            tag: 'Replay Studio',
            title: 'Session Playback',
            desc: 'Step through timing towers, track maps, and race control events.',
          },
          {
            id: 'circuits',
            icon: MapPin,
            accent: 'text-[#C80500] dark:text-[#E10600] border-t-[#E10600]',
            tag: 'Circuit Directory',
            title: '2005–2027 Circuits',
            desc: 'Track layouts, lap records, and past 5 Grand Prix winners per venue.',
          },
          {
            id: 'calendar',
            icon: CalendarDays,
            accent: 'text-emerald-700 dark:text-emerald-400 border-t-emerald-500',
            tag: '24 Rounds',
            title: '2027 Race Calendar',
            desc: 'See local start times, Sprint weekends and each session at the track.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className={`hover-lift text-left group rounded-xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 border-t-[3px] ${card.accent} bg-white dark:bg-[#0D111A] p-5 shadow-sm dark:shadow-none space-y-2`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <Icon className="w-4 h-4" />
                  {card.tag}
                </span>
                <ArrowRight className="w-3.5 h-3.5 opacity-60 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{card.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
            </button>
          );
        })}
      </section>
    </div>
  );
}
