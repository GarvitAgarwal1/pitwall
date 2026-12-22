import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Clock, Eye, EyeOff, Newspaper } from 'lucide-react';
import { Landing, Weekend } from './StartingGrid';
import apiClient from '../../api/client';
import { calendarApi, standingsApi } from '../../api/domainApis';
import { usePreferences } from '../../store/preferences';
import { getTeamColor } from '../../utils/theme';
import { getCurrentCarImage } from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';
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
  const wccChamp = top3Teams[0];
  const champCarUrl = wccChamp && getCurrentCarImage(wccChamp.constructor_id);
  const wccColor = getTeamColor(wccChamp?.constructor_name);

  return (
    <>
      <Landing onNavigate={onNavigate} />
      <Weekend calendar={calendar} timezone={timezone} onNavigate={onNavigate} />
      <div className="pw-wrap pw-dashboard space-y-10">
      {/* 3. Championship Snapshot & Live Paddock Wire */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="pw-home-title">
              2026 championship
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Final standings and the latest paddock news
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
                src={champCarUrl} loading="lazy" fetchpriority="low"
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

      <section className="pw-destinations" aria-label="Explore Pitwall">
        {[
          ['analytics', 'Race analysis', 'launch'],
          ['circuits', 'Circuit directory', 'apex'],
          ['compare', 'Driver comparison', 'garage'],
        ].map(([id, title, shot]) => <button key={id} className="pw-feature" onClick={() => onNavigate(id)}>
          <img src={'/' + shot + '-sm.webp'} style={shot === 'launch' ? { filter: 'url(#supporter-paint)' } : undefined} loading="lazy" alt="" />
          <span>{title}<ArrowUpRight size={22}/></span>
        </button>)}
      </section>
      </div>
    </>
  );
}
