import React, { useEffect, useState } from 'react';
import { Award, Clock, Flag, MapPin, Shield, Trophy } from 'lucide-react';
import { standingsApi } from '../../api/domainApis';
import { racesApi } from '../../api/telemetryApis';
import { usePreferences } from '../../store/preferences';
import { getTeamColor } from '../../utils/theme';
import { getDriverProfile } from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';
import Modal from '../../components/common/Modal';
import { EraNotice, SeasonSelect, SectionHeader } from '../../components/ui/Primitives';

const PODIUM_LABELS = ['P1 • WINNER', 'P2 • SECOND', 'P3 • THIRD'];
const PODIUM_BADGE_STYLES = [
  'text-amber-600 dark:text-amber-400',
  'text-slate-600 dark:text-slate-300',
  'text-orange-600 dark:text-orange-400',
];

export default function StandingsView() {
  const { selectedSeason, setSelectedSeason, favoriteTeam } = usePreferences();
  const initialYear = selectedSeason && selectedSeason <= 2026 ? selectedSeason : 2026;
  const [season, setSeason] = useState(initialYear);
  const [activeTab, setActiveTab] = useState('drivers'); // 'drivers' | 'constructors' | 'races'
  const [drivers, setDrivers] = useState([]);
  const [constructors, setConstructors] = useState([]);
  const [racePodiums, setRacePodiums] = useState([]);
  const [eraMeta, setEraMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDriver, setSelectedDriver] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.allSettled([
      standingsApi.getDriverStandings(season),
      standingsApi.getConstructorStandings(season),
      standingsApi.getEraMetadata(season),
      racesApi.getSeasonPodiums(season),
    ])
      .then(([dRes, cRes, eRes, pRes]) => {
        if (!active) return;
        setDrivers(dRes.status === 'fulfilled' ? dRes.value?.standings || [] : []);
        setConstructors(cRes.status === 'fulfilled' ? cRes.value?.standings || [] : []);
        setEraMeta(eRes.status === 'fulfilled' ? eRes.value : null);
        setRacePodiums(pRes.status === 'fulfilled' ? pRes.value?.races || [] : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [season]);

  const handleSeasonChange = (yr) => {
    setSeason(yr);
    setSelectedSeason(yr);
  };

  const top3Drivers = drivers.slice(0, 3);
  const top3Constructors = constructors.slice(0, 3);

  return (
    <div className="space-y-8">
      <SectionHeader
        badge={`${season} Championship Archive`}
        subtitle="Driver & Constructor championship standings with podium highlights and race-by-race podium classifications (1950–2026)."
        title={`${season} Championship Standings & Podiums`}
        rightContent={
          <div className="flex items-center gap-3 flex-wrap">
            <SeasonSelect value={season} onChange={handleSeasonChange} maxYear={2026} />
            <div className="flex rounded-lg border border-slate-300 dark:border-white/15 overflow-hidden">
              <button
                type="button"
                onClick={() => setActiveTab('drivers')}
                className={`px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  activeTab === 'drivers'
                    ? 'bg-[#E10600] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                Drivers
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('constructors')}
                className={`px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 border-l border-slate-300 dark:border-white/15 transition-colors ${
                  activeTab === 'constructors'
                    ? 'bg-[#E10600] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Constructors
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('races')}
                className={`px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 border-l border-slate-300 dark:border-white/15 transition-colors ${
                  activeTab === 'races'
                    ? 'bg-[#E10600] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                Races
              </button>
            </div>
          </div>
        }
      />

      {/* Era Context Notice */}
      {activeTab === 'drivers' && eraMeta?.driver_notice && (
        <EraNotice title="Season Context" message={eraMeta.driver_notice} />
      )}
      {activeTab === 'constructors' && eraMeta?.constructor_notice && (
        <EraNotice title="Constructor Era" message={eraMeta.constructor_notice} />
      )}

      {loading ? (
        <div className="py-16 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          Loading {season} standings & race podiums...
        </div>
      ) : activeTab === 'drivers' ? (
        <div className="space-y-8">
          {/* Drivers Championship Real Stepped Podium (2nd - 1st - 3rd) */}
          {top3Drivers.length > 0 && (
            <section className="space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 font-semibold">
                {season} Drivers Championship Podium
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 items-end gap-4 pt-2">
                {top3Drivers.map((d, idx) => {
                  const color = getTeamColor(d.constructor_name);
                  const fullName = `${d.given_name} ${d.family_name}`.trim();
                  const orderClass = idx === 0 ? 'order-1 md:order-2' : idx === 1 ? 'order-2 md:order-1' : 'order-3 md:order-3';
                  const stepHeight = idx === 0 ? 'md:min-h-[196px]' : idx === 1 ? 'md:min-h-[156px]' : 'md:min-h-[128px]';
                  const stepBg =
                    idx === 0
                      ? 'bg-amber-500/[0.06] dark:bg-white/[0.04]'
                      : 'bg-slate-100/70 dark:bg-white/[0.02]';
                  return (
                    <button
                      key={`pod-drv-${d.driver_id}-${idx}`}
                      type="button"
                      onClick={() =>
                        setSelectedDriver({
                          ...d,
                          fullName,
                          profile: getDriverProfile(d.driver_code || fullName),
                        })
                      }
                      className={`${orderClass} ${stepHeight} ${stepBg} text-left flex flex-col justify-between border-t-[4px] rounded-t-xl border-x border-b border-slate-200 dark:border-white/[0.08] p-4 hover:border-slate-400 dark:hover:border-white/25 transition-all`}
                      style={{ borderTopColor: color }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-mono font-bold tracking-wider ${PODIUM_BADGE_STYLES[idx]}`}>
                          {PODIUM_LABELS[idx]}
                        </span>
                        <CountryFlag value={d.nationality} showName={false} />
                      </div>

                      <div className="my-3">
                        <div className={`${idx === 0 ? 'text-xl' : 'text-lg'} font-black text-slate-900 dark:text-white tracking-tight`}>
                          {fullName}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5">
                          {d.constructor_name}
                        </div>
                      </div>

                      <div className="flex items-baseline justify-between pt-2 border-t border-slate-200/80 dark:border-white/[0.08] w-full">
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {d.wins} GP Wins
                        </span>
                        <span className="font-mono text-base font-black text-slate-900 dark:text-[#00F0FF] tabular-nums">
                          {d.points} PTS
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Full Drivers Classification */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 dark:border-white/15 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4 w-14">Pos</th>
                  <th className="py-3 px-3">Driver</th>
                  <th className="py-3 px-3 hidden sm:table-cell">Country</th>
                  <th className="py-3 px-3">Constructor</th>
                  <th className="py-3 px-3 text-center">Wins</th>
                  <th className="py-3 pl-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                {drivers.map((d) => {
                  const teamColor = getTeamColor(d.constructor_name);
                  const isFav = d.constructor_id === favoriteTeam;
                  const fullName = `${d.given_name} ${d.family_name}`.trim();
                  return (
                    <tr
                      key={`${d.driver_id}-${d.position}`}
                      onClick={() =>
                        setSelectedDriver({
                          ...d,
                          fullName,
                          profile: getDriverProfile(d.driver_code || fullName),
                        })
                      }
                      className={`cursor-pointer transition-colors hover:bg-slate-100/80 dark:hover:bg-white/[0.03] ${
                        isFav ? 'bg-[#E10600]/[0.05]' : ''
                      }`}
                    >
                      <td className="py-3.5 pr-4 font-mono font-black text-sm text-slate-900 dark:text-white tabular-nums">
                        {d.position}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: teamColor }} />
                          <div>
                            <div className="font-sans font-bold text-sm text-slate-900 dark:text-white">
                              {fullName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {d.driver_number ? `#${d.driver_number} • ` : ''}
                              {d.driver_code}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 hidden sm:table-cell">
                        <CountryFlag value={d.nationality} />
                      </td>
                      <td className="py-3.5 px-3 font-sans font-semibold text-slate-800 dark:text-slate-200">
                        {d.constructor_name}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {d.wins}
                      </td>
                      <td className="py-3.5 pl-3 text-right font-mono font-black text-sm tabular-nums text-slate-900 dark:text-[#00F0FF]">
                        {d.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'constructors' ? (
        constructors.length === 0 ? (
          <div className="py-16 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
            No Constructors Championship awarded in {season} (introduced in 1958).
          </div>
        ) : (
          <div className="space-y-8">
            {/* Constructors Real Stepped Podium (2nd - 1st - 3rd) */}
            {top3Constructors.length > 0 && (
              <section className="space-y-4">
                <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 font-semibold">
                  {season} Constructors Championship Podium
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 items-end gap-4 pt-2">
                  {top3Constructors.map((c, idx) => {
                    const color = getTeamColor(c.constructor_name);
                    const orderClass = idx === 0 ? 'order-1 md:order-2' : idx === 1 ? 'order-2 md:order-1' : 'order-3 md:order-3';
                    const stepHeight = idx === 0 ? 'md:min-h-[188px]' : idx === 1 ? 'md:min-h-[150px]' : 'md:min-h-[124px]';
                    const stepBg =
                      idx === 0
                        ? 'bg-amber-500/[0.06] dark:bg-white/[0.04]'
                        : 'bg-slate-100/70 dark:bg-white/[0.02]';
                    return (
                      <div
                        key={`pod-team-${c.constructor_id}-${idx}`}
                        className={`${orderClass} ${stepHeight} ${stepBg} flex flex-col justify-between border-t-[4px] rounded-t-xl border-x border-b border-slate-200 dark:border-white/[0.08] p-4`}
                        style={{ borderTopColor: color }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-mono font-bold tracking-wider ${PODIUM_BADGE_STYLES[idx]}`}>
                            {PODIUM_LABELS[idx]}
                          </span>
                          <CountryFlag value={c.nationality} showName={false} />
                        </div>

                        <div className="my-3">
                          <div className={`${idx === 0 ? 'text-xl' : 'text-lg'} font-black text-slate-900 dark:text-white tracking-tight`}>
                            {c.constructor_name}
                          </div>
                          <div className="mt-1">
                            <CountryFlag value={c.nationality} className="text-xs" />
                          </div>
                        </div>

                        <div className="flex items-baseline justify-between pt-2 border-t border-slate-200/80 dark:border-white/[0.08] w-full">
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {c.wins} GP Wins
                          </span>
                          <span className="font-mono text-base font-black text-slate-900 dark:text-[#00F0FF] tabular-nums">
                            {c.points} PTS
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Full Constructors Classification */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-300 dark:border-white/15 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 pr-4 w-14">Pos</th>
                    <th className="py-3 px-3">Constructor</th>
                    <th className="py-3 px-3 hidden sm:table-cell">Country</th>
                    <th className="py-3 px-3 text-center">Wins</th>
                    <th className="py-3 pl-3 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                  {constructors.map((c) => {
                    const color = getTeamColor(c.constructor_name);
                    return (
                      <tr
                        key={`${c.constructor_id}-${c.position}`}
                        className="hover:bg-slate-100/80 dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-4 pr-4 font-mono font-black text-sm text-slate-900 dark:text-white tabular-nums">
                          {c.position}
                        </td>
                        <td className="py-4 px-3">
                          <div className="flex items-center gap-3">
                            <span className="w-1.5 h-6 rounded-full shrink-0" style={{ backgroundColor: color }} />
                            <span className="font-sans font-bold text-sm text-slate-900 dark:text-white">
                              {c.constructor_name}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-3 hidden sm:table-cell">
                          <CountryFlag value={c.nationality} />
                        </td>
                        <td className="py-4 px-3 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {c.wins}
                        </td>
                        <td className="py-4 pl-3 text-right font-mono font-black text-sm tabular-nums text-slate-900 dark:text-[#00F0FF]">
                          {c.points}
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
          {racePodiums.length === 0 ? (
            <div className="py-16 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
              No Grand Prix podium records returned for {season}.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-6">
              {racePodiums.map((race) => (
                <article
                  key={`${season}-podium-${race.round}`}
                  className="border-t border-slate-200 dark:border-white/[0.1] pt-4 pb-2 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <span className="font-bold text-[#E10600]">
                          ROUND {String(race.round).padStart(2, '0')}
                        </span>
                        <span>•</span>
                        <span>{race.date}</span>
                      </div>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white mt-0.5 truncate">
                        {race.race_name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
                        <span className="truncate">{race.circuit_name}</span>
                      </div>
                    </div>
                    <CountryFlag value={race.country} className="text-xs shrink-0 pt-0.5" />
                  </div>

                  {/* Race Podium (P1 / P2 / P3 + Time) */}
                  {race.podium?.length > 0 ? (
                    <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06] border-t border-slate-200/70 dark:border-white/[0.06]">
                      {race.podium.map((p) => {
                        const color = getTeamColor(p.constructor_name);
                        return (
                          <div
                            key={`${race.round}-p${p.position}`}
                            className="py-2 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`font-mono font-black w-6 shrink-0 ${
                                  PODIUM_BADGE_STYLES[p.position - 1] || 'text-slate-400'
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
                              <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                                {p.constructor_name}
                              </span>
                            </div>
                            <span className="font-mono font-semibold text-slate-800 dark:text-[#00F0FF] tabular-nums shrink-0 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400 hidden sm:inline" />
                              {p.time || 'Finished'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400 pt-1">
                      Podium classification pending
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Driver Dossier Modal */}
      <Modal
        isOpen={Boolean(selectedDriver)}
        onClose={() => setSelectedDriver(null)}
        title={selectedDriver?.fullName || 'Driver Profile'}
        icon={Award}
        maxWidth="max-w-lg"
      >
        {selectedDriver && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center font-mono font-black text-lg text-white shrink-0"
                style={{ backgroundColor: getTeamColor(selectedDriver.constructor_name) }}
              >
                #{selectedDriver.driver_number ?? selectedDriver.profile?.number ?? selectedDriver.driver_code}
              </div>
              <div>
                <h4 className="font-bold text-lg text-slate-900 dark:text-white">
                  {selectedDriver.fullName}
                </h4>
                <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-300 mt-0.5">
                  <CountryFlag value={selectedDriver.nationality} />
                  <span>•</span>
                  <span>{selectedDriver.constructor_name}</span>
                </div>
                <p className="text-xs font-mono text-[#E10600] mt-1 font-bold">
                  {season} P{selectedDriver.position} • {selectedDriver.points} pts • {selectedDriver.wins} wins
                </p>
              </div>
            </div>
            {selectedDriver.profile?.biography && (
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-white/[0.08] pt-3">
                {selectedDriver.profile.biography}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
