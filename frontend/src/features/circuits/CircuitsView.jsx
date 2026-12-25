import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Flag, MapPin, Trophy } from 'lucide-react';
import Modal from '../../components/common/Modal';
import CountryFlag from '../../components/common/CountryFlag';
import { SectionHeader } from '../../components/ui/Primitives';
import { OFFICIAL_CIRCUITS } from '../../data/circuitsData';
import './circuits.css';

export { OFFICIAL_CIRCUITS };

function CircuitDiagram({ circuit }) {
  return <img src={circuit.map_image} className="circuit-outline" loading="lazy"
    alt={circuit.circuit_name + ' track layout'} />;
}

function Record({ title, record }) {
  return <div className="venue-record">
    <span>{title}</span>
    <strong>{record.names.join(' · ')}</strong>
    <div>{record.wins} {record.wins === 1 ? 'win' : 'wins'}{record.names.length > 1 && ' each'}</div>
  </div>;
}

export default function CircuitsView() {
  const [activeTab, setActiveTab] = useState('current');
  const [sortBy, setSortBy] = useState('latest');
  const [selectedCircuit, setSelectedCircuit] = useState(null);
  const [search,setSearch] = useState('');
  const currentSeason = 2027;

  const visibleTracks = useMemo(() => {
    const query = search.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const circuits = OFFICIAL_CIRCUITS.filter(c =>
      [c.circuit_name,c.locality,c.country,c.circuit_id === 'sochi' ? 'Sochi Autodrom' : '',c.circuit_id.replaceAll('_',' ')].join(' ').toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(query));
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
  }, [activeTab, sortBy, search]);
  const modalWinners = selectedCircuit?.past_winners || [];

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Circuit Directory"
        title="Formula 1 Circuits"
        subtitle={`Explore the ${currentSeason} calendar and past venues. Select a track to see its race history and record holders.`}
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

      <div className="circuit-search">
        <input type="search" aria-label="Find a circuit" placeholder="Find a circuit, city or country"
          value={search} onChange={e=>setSearch(e.target.value)}/>
        <span role="status">{visibleTracks.length} {visibleTracks.length === 1 ? 'circuit' : 'circuits'}</span>
      </div>
      {!visibleTracks.length && <button onClick={()=>setSearch('')}>Clear search</button>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleTracks.map((circuit) => (
          <button
            key={circuit.circuit_id}
            type="button"
            onClick={() => setSelectedCircuit(circuit)}
            className="pw-circuit group hover-lift text-left rounded-2xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] p-4 shadow-sm hover:shadow-md dark:shadow-none flex flex-col justify-between gap-4"
          >
            <div>
              <div className="circuit-paper h-48 rounded-xl border border-slate-200 dark:border-white/15 flex items-center justify-center p-4 mb-4 relative overflow-hidden">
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

      <p className="text-xs text-slate-600 dark:text-slate-400">
        Circuit paths and results adapted from <a className="underline" href="https://github.com/f1db/f1db">F1DB</a> · <a href="https://creativecommons.org/licenses/by/4.0/" className="underline">CC BY 4.0</a> · Through 2026
      </p>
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

            <div className="circuit-paper rounded-xl border border-slate-200 dark:border-white/15 p-5 flex items-center justify-center h-64 sm:h-72">
              <CircuitDiagram circuit={selectedCircuit} />
            </div>
            <div className="venue-stats">
              <div>{selectedCircuit.races_held_count} championship races</div>
              <div>{selectedCircuit.layout_count} {selectedCircuit.layout_count === 1 ? 'layout' : 'layouts'}</div>
              <div>{selectedCircuit.direction === 'CLOCKWISE' ? 'Clockwise' : 'Anti-clockwise'}</div>
            </div>
            <div className="venue-records">
              <Record title="Most driver wins" record={selectedCircuit.driver_record}/>
              <Record title="Most constructor wins" record={selectedCircuit.team_record}/>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">Wins cover every layout. Map, distance and fastest race lap refer to the latest Grand Prix layout used here ({selectedCircuit.years_hosted.at(-1)}).</p>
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
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">LAST RACE</span>
                <strong className="text-slate-900 dark:text-white">
                  {[selectedCircuit.laps && `${selectedCircuit.laps} laps`, selectedCircuit.race_distance_km && `${selectedCircuit.race_distance_km} km`].filter(Boolean).join(' · ') || '—'}
                </strong>
              </div>
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">FASTEST RACE LAP</span>
                <strong className="text-slate-900 dark:text-white">
                  {selectedCircuit.lap_record_time || '—'}
                </strong>
                {selectedCircuit.lap_record_driver && (
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {selectedCircuit.lap_record_driver} ({selectedCircuit.lap_record_year})
                  </span>
                )}
              </div>
            </div>

            {/* Most recent championship races at this venue */}
            <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold uppercase text-xs font-mono tracking-wider text-slate-800 dark:text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>Recent winners</span>
                </h3>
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
                            <span className="block mt-1 text-[10px]">{w.event}</span>
                          </td>
                          <td className="py-2.5 px-3 font-sans font-bold text-slate-900 dark:text-white">
                            {w.driver_name}
                          </td>
                          <td className="py-2.5 px-3 font-sans text-slate-600 dark:text-slate-300 text-right">
                            {w.constructor_name}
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
