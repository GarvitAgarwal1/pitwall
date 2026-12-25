import React, { useEffect, useState } from 'react';
import { Clock, Flag, MapPin, Shield, Trophy } from 'lucide-react';
import { standingsApi } from '../../api/domainApis';
import { racesApi } from '../../api/telemetryApis';
import { usePreferences } from '../../store/preferences';
import { getTeamColor } from '../../utils/theme';
import CountryFlag from '../../components/common/CountryFlag';
import { EraNotice, SeasonSelect, SectionHeader } from '../../components/ui/Primitives';

const score = new Intl.NumberFormat('en', { maximumFractionDigits: 2, useGrouping: false });
const PODIUM_LABELS = ['P1 • WINNER', 'P2 • SECOND', 'P3 • THIRD'];
const PODIUM_BADGE_STYLES = [
  'text-amber-700 dark:text-amber-400',
  'text-slate-700 dark:text-slate-200',
  'text-orange-700 dark:text-orange-400',
];

export default function StandingsView() {
  const { selectedSeason, setSelectedSeason, favoriteTeam } = usePreferences();
  const initialYear = selectedSeason && selectedSeason <= 2026 ? selectedSeason : 2026;
  const [season, setSeason] = useState(initialYear);
  const [activeTab, setActiveTab] = useState('drivers'); // 'drivers' | 'constructors' | 'races'
  const [board, setBoard] = useState(null);
  useEffect(() => {
    let active = true;
    standingsApi.getArchive(season).catch(async () => {
      // Compatibility with a separately deployed pre-archive API.
      const [drivers, constructors, podiums] = await Promise.all([
        standingsApi.getDriverStandings(season).catch(() => null),
        season >= 1958 ? standingsApi.getConstructorStandings(season).catch(() => null) : null,
        racesApi.getSeasonPodiums(season).catch(() => null),
      ]);
      const normalize = (data, counts, field) => (data?.standings || []).map((row,i) => ({
        ...row, position: i && row.position === 1 && !row.points ? null : row.position,
        podiums: counts ? counts[row[field]] ?? 0 : '—',
      }));
      return { season, drivers: normalize(drivers,podiums?.driver_podium_counts,'driver_id'),
        constructors: normalize(constructors,podiums?.constructor_podium_counts,'constructor_id'),
        races: podiums?.races || [] };
    }).then(data => { if (active) setBoard(data); });
    return () => { active = false; };
  }, [season]);

  const handleSeasonChange = (yr) => {
    setSeason(yr);
    setSelectedSeason(yr);
  };

  const loading = Number(board?.season) !== Number(season);
  const drivers = loading ? [] : board.drivers;
  const constructors = loading ? [] : board.constructors;
  const top3Drivers = drivers.filter(d => d.position > 0).slice(0,3);
  const top3Constructors = constructors.filter(c => c.position > 0).slice(0,3);
  const podiumLoading = loading;
  const racePodiums = loading ? [] : board.races;
  const unranked = drivers.filter(d => !d.position && (!d.status || d.status === 'NR')).length;

  return (
    <div className="space-y-8 pw-standings">
      <SectionHeader
        badge={`${season} Season`}
        subtitle="Driver and constructor points, podiums and results by round."
        title="Championship standings"
        rightContent={
          <div className="flex items-center gap-3 flex-wrap">
            <SeasonSelect value={season} onChange={handleSeasonChange} maxYear={2026} />
            <div className="flex rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111520] overflow-hidden shadow-sm dark:shadow-none">
              <button
                type="button"
                onClick={() => setActiveTab('drivers')}
                className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  activeTab === 'drivers'
                    ? 'bg-[#E10600] text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                Drivers
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('constructors')}
                className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs font-semibold flex items-center gap-1.5 border-l border-slate-300 dark:border-white/15 transition-colors ${
                  activeTab === 'constructors'
                    ? 'bg-[#E10600] text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Constructors
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('races')}
                className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs font-semibold flex items-center gap-1.5 border-l border-slate-300 dark:border-white/15 transition-colors ${
                  activeTab === 'races'
                    ? 'bg-[#E10600] text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                Races
              </button>
            </div>
          </div>
        }
      />

      {activeTab === 'drivers' && unranked > 0 && (
        <EraNotice title="Championship classification"
          message={`NR means no championship rank was awarded. The ${unranked} unranked drivers, including shared drives where applicable, are listed after the classified drivers.`} />
      )}

      {loading ? (
        <div className="py-16 text-center text-sm font-mono text-slate-600 dark:text-slate-400">
          Loading {season} standings...
        </div>
      ) : activeTab === 'drivers' ? (
        drivers.length === 0 ? (
          <p role="status" className="py-10 text-center text-sm text-slate-600 dark:text-slate-400">
            Driver standings are unavailable for {season}.
          </p>
        ) : (
        <div className="space-y-8">
          {/* Drivers Championship Real Stepped Podium (2nd - 1st - 3rd) */}
          {top3Drivers.length > 0 && (
            <section className="space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-600 dark:text-slate-400 font-semibold">
                {season} Drivers Championship Podium
              </div>
              <div className="grid grid-cols-3 items-end gap-2 md:gap-4 pt-2">
                {top3Drivers.map((d, idx) => {
                  const color = getTeamColor(d.constructor_name);
                  const fullName = `${d.given_name} ${d.family_name}`.trim();
                  const orderClass = idx === 0 ? 'order-1 md:order-2' : idx === 1 ? 'order-2 md:order-1' : 'order-3 md:order-3';
                  const stepHeight = idx === 0 ? 'md:min-h-[196px]' : idx === 1 ? 'md:min-h-[156px]' : 'md:min-h-[128px]';
                  const stepBg =
                    idx === 0
                      ? 'bg-white shadow-md ring-1 ring-amber-400/50 dark:ring-0 dark:shadow-none dark:bg-white/[0.04]'
                      : 'bg-white shadow-sm dark:shadow-none dark:bg-white/[0.02]';
                  return (
                    <div
                      key={`pod-drv-${d.driver_id}-${idx}`}
                      className={`${orderClass} ${stepHeight} ${stepBg} pw-podium hover-lift min-w-0 text-left flex flex-col justify-between border-t-[4px] rounded-t-xl border-x border-b border-slate-300 dark:border-white/[0.08] p-2 sm:p-4`}
                      style={{ borderTopColor: color, '--podium': color }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-mono font-bold tracking-wider ${PODIUM_BADGE_STYLES[idx]}`}>
                          <span className="sm:hidden">P{idx + 1}</span>
                          <span className="hidden sm:inline">{PODIUM_LABELS[idx]}</span>
                        </span>
                        <CountryFlag value={d.nationality} showName={false} />
                      </div>

                      <div className="my-3">
                        <div className={`text-xs break-words ${idx === 0 ? 'sm:text-xl' : 'sm:text-lg'} font-black text-slate-900 dark:text-white tracking-tight`}>
                          {fullName}
                        </div>
                        <div className="text-xs text-slate-700 dark:text-slate-300 font-semibold mt-0.5">
                          {d.constructor_name}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-2 border-t border-slate-200 dark:border-white/[0.08] w-full">
                        <div className="flex flex-wrap gap-x-3 font-mono text-xs text-slate-600 dark:text-slate-400 font-medium tabular-nums">
                          <span>{d.wins} GP Wins</span>
                          <span>{d.podiums} Podiums</span>
                        </div>
                        <span className="font-mono text-base font-black text-slate-950 dark:text-white tabular-nums">
                          {score.format(d.points)} PTS
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Full Drivers Classification */}
          <div className="overflow-x-auto bg-white dark:bg-transparent rounded-xl border border-slate-200 dark:border-0 px-2 sm:px-4 dark:px-0 shadow-sm dark:shadow-none">
            <table aria-busy={podiumLoading} className="pw-standing-table w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 dark:border-white/15 text-[10px] sm:text-[11px] font-mono uppercase tracking-wide sm:tracking-wider text-slate-600 dark:text-slate-400">
                  <th className="py-3 pr-1 sm:pr-4 sm:w-14">Pos</th>
                  <th className="py-3 px-1 sm:px-3">Driver</th>
                  <th className="py-3 px-3 hidden sm:table-cell">Country</th>
                  <th className="py-3 px-1 sm:px-3">Constructor</th>
                  <th className="py-3 px-1 sm:px-3 text-center">Wins</th>
                  <th className="py-3 px-1 sm:px-3 text-center" title="Grand Prix podiums">Podiums</th>
                  <th className="py-3 pl-1 sm:pl-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {drivers.map((d) => {
                  const teamColor = getTeamColor(d.constructor_name);
                  const isFav = d.constructor_id === favoriteTeam;
                  const fullName = `${d.given_name} ${d.family_name}`.trim();
                  return (
                    <tr
                      key={`${d.driver_id}-${d.position}`}
                      className={`transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03] ${
                        isFav ? 'pw-following' : ''
                      }`}
                    >
                      <td className="py-3.5 pr-1 sm:pr-4 font-mono font-black text-sm text-slate-900 dark:text-white tabular-nums">
                        {d.position ?? d.status ?? 'NR'}
                      </td>
                      <td className="py-3.5 px-1 sm:px-3">
                        <div className="flex items-center gap-1.5 sm:gap-3">
                          <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: teamColor }} />
                          <div>
                            <div className="font-sans font-bold text-sm text-slate-900 dark:text-white">
                              {fullName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                              {d.driver_number ? `#${d.driver_number} • ` : ''}
                              {d.driver_code}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 hidden sm:table-cell">
                        <CountryFlag value={d.nationality} />
                      </td>
                      <td className="py-3.5 px-1 sm:px-3 font-sans font-semibold text-slate-800 dark:text-slate-200">
                        {d.constructor_name}
                      </td>
                      <td className="py-3.5 px-1 sm:px-3 text-center font-mono tabular-nums text-slate-800 dark:text-slate-300">
                        {d.wins}
                      </td>
                      <td className="py-3.5 px-1 sm:px-3 text-center font-mono tabular-nums text-slate-800 dark:text-slate-300">
                        {d.podiums}
                      </td>
                      <td className="py-3.5 pl-1 sm:pl-3 text-right font-mono font-black text-sm tabular-nums text-slate-950 dark:text-white">
                        {score.format(d.points)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        )
      ) : activeTab === 'constructors' ? (
        constructors.length === 0 ? (
          <div className="py-16 text-center text-sm font-mono text-slate-600 dark:text-slate-400">
            {season < 1958
              ? `No Constructors Championship awarded in ${season} (introduced in 1958).`
              : `Constructor standings are unavailable for ${season}.`}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Constructors Real Stepped Podium (2nd - 1st - 3rd) */}
            {top3Constructors.length > 0 && (
              <section className="space-y-4">
                <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-600 dark:text-slate-400 font-semibold">
                  {season} Constructors Championship Podium
                </div>
                <div className="grid grid-cols-3 items-end gap-2 md:gap-4 pt-2">
                  {top3Constructors.map((c, idx) => {
                    const color = getTeamColor(c.constructor_name);
                    const orderClass = idx === 0 ? 'order-1 md:order-2' : idx === 1 ? 'order-2 md:order-1' : 'order-3 md:order-3';
                    const stepHeight = idx === 0 ? 'md:min-h-[188px]' : idx === 1 ? 'md:min-h-[150px]' : 'md:min-h-[124px]';
                    const stepBg =
                      idx === 0
                        ? 'bg-white shadow-md ring-1 ring-amber-400/50 dark:ring-0 dark:shadow-none dark:bg-white/[0.04]'
                        : 'bg-white shadow-sm dark:shadow-none dark:bg-white/[0.02]';
                    return (
                      <div
                        key={`pod-team-${c.constructor_id}-${idx}`}
                        className={`${orderClass} ${stepHeight} ${stepBg} pw-podium hover-lift min-w-0 flex flex-col justify-between border-t-[4px] rounded-t-xl border-x border-b border-slate-300 dark:border-white/[0.08] p-2 sm:p-4`}
                        style={{ borderTopColor: color, '--podium': color }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-mono font-bold tracking-wider ${PODIUM_BADGE_STYLES[idx]}`}>
                            <span className="sm:hidden">P{idx + 1}</span>
                            <span className="hidden sm:inline">{PODIUM_LABELS[idx]}</span>
                          </span>
                          <CountryFlag value={c.nationality} showName={false} />
                        </div>

                        <div className="my-3">
                          <div className={`text-xs break-words ${idx === 0 ? 'sm:text-xl' : 'sm:text-lg'} font-black text-slate-900 dark:text-white tracking-tight`}>
                            {c.constructor_name}
                          </div>
                          <div className="mt-1 hidden sm:block">
                            <CountryFlag value={c.nationality} className="text-xs" />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-2 border-t border-slate-200 dark:border-white/[0.08] w-full">
                          <div className="flex flex-wrap gap-x-3 font-mono text-xs text-slate-600 dark:text-slate-400 font-medium tabular-nums">
                            <span>{c.wins} GP Wins</span>
                            <span>{c.podiums} Podiums</span>
                          </div>
                          <span className="font-mono text-base font-black text-slate-950 dark:text-white tabular-nums">
                            {score.format(c.points)} PTS
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Full Constructors Classification */}
            <div className="overflow-x-auto bg-white dark:bg-transparent rounded-xl border border-slate-200 dark:border-0 px-4 dark:px-0 shadow-sm dark:shadow-none">
              <table aria-busy={podiumLoading} className="pw-standing-table w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-300 dark:border-white/15 text-[10px] sm:text-[11px] font-mono uppercase sm:tracking-wider text-slate-600 dark:text-slate-400">
                    <th className="py-3 pr-1 sm:pr-4 sm:w-14">Pos</th>
                    <th className="py-3 px-1 sm:px-3">Constructor</th>
                    <th className="py-3 px-1 sm:px-3 hidden sm:table-cell">Country</th>
                    <th className="py-3 px-1 sm:px-3 text-center">Wins</th>
                    <th className="py-3 px-1 sm:px-3 text-center" title="Grand Prix podium finishes">Podiums</th>
                    <th className="py-3 pl-1 sm:pl-3 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                  {constructors.map((c) => {
                    const color = getTeamColor(c.constructor_name);
                    return (
                      <tr
                        key={`${c.constructor_name}-${c.position}`}
                        className={`hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors ${c.constructor_id === favoriteTeam ? 'pw-following' : ''}`}
                      >
                        <td className="py-4 pr-1 sm:pr-4 font-mono font-black text-sm text-slate-900 dark:text-white tabular-nums">
                          {c.position ?? c.status ?? 'NR'}
                        </td>
                        <td className="py-4 px-1 sm:px-3">
                          <div className="flex items-center gap-1 sm:gap-3">
                            <span className="w-1.5 h-6 rounded-full shrink-0" style={{ backgroundColor: color }} />
                            <span className="font-sans font-bold text-sm text-slate-900 dark:text-white">
                              {c.constructor_name}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-1 sm:px-3 hidden sm:table-cell">
                          <CountryFlag value={c.nationality} />
                        </td>
                        <td className="py-4 px-1 sm:px-3 text-center font-mono tabular-nums text-slate-800 dark:text-slate-300">
                          {c.wins}
                        </td>
                        <td className="py-4 px-1 sm:px-3 text-center font-mono tabular-nums text-slate-800 dark:text-slate-300">
                          {c.podiums}
                        </td>
                        <td className="py-4 pl-1 sm:pl-3 text-right font-mono font-black text-sm tabular-nums text-slate-950 dark:text-white">
                          {score.format(c.points)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* RACES TAB: Race Podium (P1, P2, P3) + Race Time for Each Grand Prix */
        <div className="space-y-4">
          {podiumLoading && racePodiums.length === 0 ? (
            <div className="py-16 text-center text-sm font-mono text-slate-600 dark:text-slate-400">
              Loading {season} Grand Prix podiums...
            </div>
          ) : racePodiums.length === 0 ? (
            <div className="py-16 text-center text-sm font-mono text-slate-600 dark:text-slate-400">
              No Grand Prix podium records returned for {season}.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {racePodiums.map((race) => (
                <article
                  key={`${season}-podium-${race.round}`}
                  className="hover-lift bg-white dark:bg-transparent border border-slate-200 dark:border-0 dark:border-t dark:border-white/[0.1] rounded-xl dark:rounded-none p-5 dark:p-0 dark:pt-4 dark:pb-2 shadow-sm dark:shadow-none space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                        <span className="font-bold text-[#C80500] dark:text-[#E10600]">
                          ROUND {String(race.round).padStart(2, '0')}
                        </span>
                        <span>•</span>
                        <span>{race.date}</span>
                      </div>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white mt-0.5 truncate">
                        {race.race_name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-400 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
                        <span className="truncate">{race.circuit_name}</span>
                      </div>
                    </div>
                    <CountryFlag value={race.country} className="text-xs shrink-0 pt-0.5" />
                  </div>

                  {race.podium?.length > 0 ? (
                    <div className="divide-y divide-slate-200 dark:divide-white/[0.06] border-t border-slate-200 dark:border-white/[0.06]">
                      {race.podium.map((p) => {
                        const color = getTeamColor(p.constructor_name);
                        return (
                          <div
                            key={`${race.round}-p${p.position}-${p.driver_id ?? p.driver_name}`}
                            className="py-2 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`font-mono font-black w-6 shrink-0 ${
                                  PODIUM_BADGE_STYLES[p.position - 1] || 'text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                P{p.position}
                              </span>
                              <span
                                className="w-1 h-4 rounded-full shrink-0"
                                style={{ backgroundColor: color }}
                              />
                              <span className="font-bold text-slate-900 dark:text-white truncate">
                                {p.driver_name}
                              </span>
                              <span className="text-slate-600 dark:text-slate-400 truncate hidden sm:inline">
                                {p.constructor_name}
                              </span>
                            </div>
                            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums shrink-0 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-500 dark:text-slate-400 hidden sm:inline" />
                              {p.time || 'Finished'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-slate-600 dark:text-slate-400 pt-1">
                      Podium classification pending
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
      {!loading && board.source && <p className="text-xs text-slate-500 dark:text-slate-400">Championship data adapted from <a className="underline" href="https://github.com/f1db/f1db">F1DB</a> · CC BY 4.0</p>}
    </div>
  );
}
