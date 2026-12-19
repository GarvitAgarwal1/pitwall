import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Flag, MapPin, Trophy } from 'lucide-react';
import Modal from '../../components/common/Modal';
import CountryFlag from '../../components/common/CountryFlag';
import { SectionHeader } from '../../components/ui/Primitives';
import { OFFICIAL_CIRCUITS } from '../../data/circuitsData';
import { circuitsApi } from '../../api/domainApis';

export { OFFICIAL_CIRCUITS };

const LOCAL_CIRCUIT_BY_ID = Object.fromEntries(OFFICIAL_CIRCUITS.map((c) => [c.circuit_id, c]));

function normalizeApiCircuit(item) {
  const local = LOCAL_CIRCUIT_BY_ID[item.circuit_id] || {};
  const localWinnersByYear = Object.fromEntries(
    (local.past_winners || []).map((w) => [w.year, w]),
  );
  const mergedWinners = item.past_winners?.length
    ? item.past_winners.map((w) => {
        const lw = localWinnersByYear[w.year] || {};
        return {
          year: w.year,
          winner: w.driver_name || w.winner || lw.winner,
          team: w.constructor_name || w.team || lw.team,
          time: w.time || lw.time,
          laps: w.laps || lw.laps,
          fastest_lap: w.fastest_lap || lw.fastest_lap || null,
          fastest_lap_driver: w.fastest_lap_driver || lw.fastest_lap_driver || null,
        };
      })
    : local.past_winners || [];

  return {
    ...local,
    circuit_id: item.circuit_id,
    circuit_name: item.circuit_name || local.circuit_name || item.circuit_id,
    locality: item.locality || local.locality || '',
    country: item.country || local.country || '',
    length_km: item.length_km ?? local.length_km,
    turns: item.turns ?? local.turns,
    laps: item.laps ?? local.laps,
    race_distance_km: item.race_distance_km ?? local.race_distance_km,
    first_grand_prix: item.first_grand_prix ?? local.first_grand_prix,
    lap_record: item.lap_record_time
      ? {
          time: item.lap_record_time,
          driver: item.lap_record_driver || local.lap_record?.driver || '',
          year: item.lap_record_year || local.lap_record?.year || '',
        }
      : local.lap_record || null,
    map_image: item.map_image || local.map_image || null,
    years_hosted: item.years_hosted?.length ? item.years_hosted : local.years_hosted || [],
    is_current_season:
      typeof item.is_current_season === 'boolean'
        ? item.is_current_season
        : Boolean(local.is_current_season),
    round_current: item.round_current ?? local.round_current ?? null,
    past_winners: mergedWinners,
  };
}

function CircuitDiagram({ circuit, large = false }) {
  const [failed, setFailed] = useState(false);

  if (circuit?.map_image && !failed) {
    return (
      <img
        src={circuit.map_image}
        alt={`${circuit.circuit_name} Track Layout`}
        className={`${
          large
            ? 'max-h-full max-w-full'
            : 'w-full h-full max-h-40 transition-transform duration-300 ease-out group-hover:scale-110'
        } object-contain select-none mix-blend-multiply`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div className="text-xs font-mono text-slate-600 uppercase tracking-wider">
      {circuit?.circuit_name}
    </div>
  );
}

export default function CircuitsView() {
  const [activeTab, setActiveTab] = useState('current');
  const [sortBy, setSortBy] = useState('latest');
  const [circuits, setCircuits] = useState(OFFICIAL_CIRCUITS);
  const [currentSeason, setCurrentSeason] = useState(2027);
  const [selectedCircuit, setSelectedCircuit] = useState(null);
  const [liveWinners, setLiveWinners] = useState(null);
  const [loadingWinners, setLoadingWinners] = useState(false);

  useEffect(() => {
    let mounted = true;
    circuitsApi
      .listCircuits(200, 0)
      .then((res) => {
        if (!mounted || !res?.circuits?.length) return;
        const mergedById = new Map(OFFICIAL_CIRCUITS.map((c) => [c.circuit_id, c]));
        for (const item of res.circuits) {
          mergedById.set(item.circuit_id, normalizeApiCircuit(item));
        }
        setCircuits(Array.from(mergedById.values()));
        if (res.current_season) {
          setCurrentSeason(res.current_season);
        }
      })
      .catch(() => {
        // Resilient fallback to bundled OFFICIAL_CIRCUITS
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCircuit?.circuit_id) {
      setLiveWinners(null);
      return;
    }
    let mounted = true;
    setLoadingWinners(true);
    setLiveWinners(null);
    const localWinnersByYear = Object.fromEntries(
      (selectedCircuit.past_winners || []).map((w) => [w.year, w]),
    );
    circuitsApi
      .getCircuitHistory(selectedCircuit.circuit_id)
      .then((res) => {
        if (!mounted || !res?.past_winners?.length) return;
        const sortedTop5 = res.past_winners
          .slice()
          .sort((a, b) => b.year - a.year)
          .slice(0, 5)
          .map((w) => {
            const lw = localWinnersByYear[w.year] || {};
            return {
              year: w.year,
              winner: w.driver_name || lw.winner,
              team: w.constructor_name || lw.team,
              time: w.time || lw.time,
              laps: w.laps || lw.laps,
              fastest_lap: w.fastest_lap || lw.fastest_lap || null,
              fastest_lap_driver: w.fastest_lap_driver || lw.fastest_lap_driver || null,
            };
          });
        setLiveWinners(sortedTop5);
      })
      .catch(() => {
        if (mounted) setLiveWinners(null);
      })
      .finally(() => {
        if (mounted) setLoadingWinners(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedCircuit?.circuit_id]);

  const visibleTracks = useMemo(() => {
    if (activeTab === 'current') {
      return circuits
        .filter((c) => c.is_current_season)
        .slice()
        .sort((a, b) => (a.round_current ?? 999) - (b.round_current ?? 999));
    }

    const base = circuits.slice();
    return base.sort((a, b) => {
      if (sortBy === 'current') {
        const roundOrder = (a.round_current ?? Infinity) - (b.round_current ?? Infinity);
        if (roundOrder) return roundOrder;
      }
      if (sortBy === 'az') {
        return a.circuit_name.localeCompare(b.circuit_name);
      }
      if (sortBy === 'za') {
        return b.circuit_name.localeCompare(a.circuit_name);
      }
      if (sortBy === 'oldest') {
        const aFirst = a.first_grand_prix ?? 9999;
        const bFirst = b.first_grand_prix ?? 9999;
        if (aFirst !== bFirst) return aFirst - bFirst;
        return a.circuit_name.localeCompare(b.circuit_name);
      }
      const aMax = Math.max(...(a.years_hosted || [0]));
      const bMax = Math.max(...(b.years_hosted || [0]));
      if (bMax !== aMax) return bMax - aMax;
      const aFirst = a.first_grand_prix ?? 0;
      const bFirst = b.first_grand_prix ?? 0;
      if (bFirst !== aFirst) return bFirst - aFirst;
      return a.circuit_name.localeCompare(b.circuit_name);
    });
  }, [circuits, activeTab, sortBy]);

  const modalWinners = useMemo(() => {
    const source = liveWinners?.length ? liveWinners : selectedCircuit?.past_winners || [];
    return source
      .slice()
      .sort((a, b) => b.year - a.year)
      .slice(0, 5);
  }, [liveWinners, selectedCircuit]);

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Circuit Directory"
        title="Formula 1 Circuits"
        subtitle={`Official ${currentSeason} Grand Prix venues and historical Formula 1 circuits. Select any venue for track specifications and recent race winners.`}
        rightContent={
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeTab === 'all' && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D111A] px-3 py-2 shadow-sm dark:shadow-none">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort Circuits"
                  className="bg-transparent text-xs font-mono font-bold text-slate-800 dark:text-white focus:outline-none cursor-pointer"
                >
                  <option value="current" className="bg-white dark:bg-[#0D111A] text-slate-900 dark:text-white">
                    Sort: Current first
                  </option>
                  <option value="latest" className="bg-white dark:bg-[#0D111A] text-slate-900 dark:text-white">
                    Sort: Latest
                  </option>
                  <option value="oldest" className="bg-white dark:bg-[#0D111A] text-slate-900 dark:text-white">
                    Sort: Oldest
                  </option>
                  <option value="az" className="bg-white dark:bg-[#0D111A] text-slate-900 dark:text-white">
                    Sort: A–Z
                  </option>
                  <option value="za" className="bg-white dark:bg-[#0D111A] text-slate-900 dark:text-white">
                    Sort: Z–A
                  </option>
                </select>
              </div>
            )}
            <div className="inline-flex rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D111A] p-1 gap-1 shadow-sm dark:shadow-none shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('current')}
                className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition-colors ${
                  activeTab === 'current'
                    ? 'bg-[#E10600] text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                {currentSeason} Tracks
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  setSortBy((prev) => (prev === 'current' ? 'latest' : prev));
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition-colors ${
                  activeTab === 'all'
                    ? 'bg-[#E10600] text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                All Tracks
              </button>
            </div>
          </div>
        }
      />

      {/* Clean Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleTracks.map((circuit) => (
          <button
            key={circuit.circuit_id}
            type="button"
            onClick={() => setSelectedCircuit(circuit)}
            className="group hover-lift text-left rounded-2xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] p-4 shadow-sm hover:shadow-md dark:shadow-none flex flex-col justify-between gap-4"
          >
            <div>
              <div className="h-48 rounded-xl bg-slate-100 dark:bg-[#EAEFF5] border border-slate-200 dark:border-white/15 flex items-center justify-center p-4 mb-4 relative overflow-hidden">
                <CircuitDiagram circuit={circuit} />
                <span className="absolute top-2.5 right-2.5 bg-white/90 backdrop-blur-sm px-1.5 py-1 rounded-md border border-slate-200 shadow-xs">
                  <CountryFlag value={circuit.country} showName={false} />
                </span>
              </div>

              <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug">
                {circuit.circuit_name}
              </h3>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                <span className="truncate">
                  {circuit.locality}, {circuit.country}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200 dark:border-white/[0.08] text-center font-mono text-xs tabular-nums">
              <div>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">LENGTH</span>
                <strong className="text-slate-900 dark:text-white">{circuit.length_km == null ? '—' : `${circuit.length_km} km`}</strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">TURNS</span>
                <strong className="text-slate-900 dark:text-white">{circuit.turns ?? '—'}</strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">FIRST GP</span>
                <strong className="text-slate-900 dark:text-white">{circuit.first_grand_prix ?? '—'}</strong>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Track Details + Past 5 Winners Modal */}
      <Modal
        isOpen={Boolean(selectedCircuit)}
        onClose={() => setSelectedCircuit(null)}
        title={selectedCircuit?.circuit_name}
        icon={Flag}
        maxWidth="max-w-3xl"
      >
        {selectedCircuit && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-300">
              <CountryFlag value={selectedCircuit.country} />
              <span>•</span>
              <span>{selectedCircuit.locality}</span>
            </div>

            <div className="rounded-xl bg-slate-100 dark:bg-[#EAEFF5] border border-slate-200 dark:border-white/15 p-5 flex items-center justify-center h-64 sm:h-72">
              <CircuitDiagram circuit={selectedCircuit} large />
            </div>
            {selectedCircuit.map_image && (
              <p className="text-xs text-slate-600 dark:text-slate-400">Reference map. DRS markings on older maps describe their original era.</p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">LENGTH</span>
                <strong className="text-slate-900 dark:text-white">{selectedCircuit.length_km == null ? '—' : `${selectedCircuit.length_km} km`}</strong>
              </div>
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">TURNS</span>
                <strong className="text-slate-900 dark:text-white">{selectedCircuit.turns ?? '—'}</strong>
              </div>
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">REFERENCE LAPS / DISTANCE</span>
                <strong className="text-slate-900 dark:text-white">
                  {[selectedCircuit.laps && `${selectedCircuit.laps} laps`, selectedCircuit.race_distance_km && `${selectedCircuit.race_distance_km} km`].filter(Boolean).join(' · ') || '—'}
                </strong>
              </div>
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">LAP RECORD</span>
                <strong className="text-slate-900 dark:text-white">
                  {selectedCircuit.lap_record?.time || '—'}
                </strong>
                {selectedCircuit.lap_record?.driver && (
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {selectedCircuit.lap_record.driver} ({selectedCircuit.lap_record.year})
                  </span>
                )}
              </div>
            </div>

            {/* Past 5 Winners with Verified Fastest Lap & Total Race Time */}
            <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold uppercase text-xs font-mono tracking-wider text-slate-800 dark:text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>Past 5 Race Winners</span>
                </h3>
                {loadingWinners && (
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Syncing archive...
                  </span>
                )}
              </div>

              {modalWinners.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]">
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 px-3">Year</th>
                        <th className="py-2.5 px-3">Winner</th>
                        <th className="py-2.5 px-3 text-right">Team</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/[0.08]">
                      {modalWinners.map((w, idx) => (
                        <tr key={`${w.year}-${idx}`}>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-[#1C2230] font-bold text-slate-900 dark:text-[#00F0FF] tabular-nums">
                              {w.year}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-sans font-bold text-slate-900 dark:text-white">
                            {w.winner}
                          </td>
                          <td className="py-2.5 px-3 font-sans text-slate-600 dark:text-slate-300 text-right">
                            {w.team}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400 py-3">
                  No historical Grand Prix winners recorded yet.
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
