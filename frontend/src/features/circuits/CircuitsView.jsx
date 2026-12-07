import React, { useState, useMemo, useEffect } from 'react';
import {
  MapPin,
  Search,
  Trophy,
  Clock,
  Zap,
  ChevronRight,
  Layers,
  ArrowRight,
  ArrowLeft,
  Maximize2,
  Columns,
  Grid,
} from 'lucide-react';
import Modal from '../../components/common/Modal';
import { OFFICIAL_CIRCUITS } from '../../data/circuitsData';
import { circuitsApi } from '../../api/domainApis';

export { OFFICIAL_CIRCUITS };

function CircuitDiagram({ circuit, large = false }) {
  if (circuit.map_image) {
    return (
      <img
        src={circuit.map_image}
        alt={`${circuit.circuit_name} Track Layout`}
        className={`${large ? 'max-h-full max-w-full' : 'w-full h-full max-h-40'} object-contain filter contrast-105 drop-shadow-md select-none transition-transform duration-300`}
        loading="lazy"
        onError={(e) => {
          if (circuit.cdn_fallback && e.currentTarget.src !== circuit.cdn_fallback) {
            e.currentTarget.src = circuit.cdn_fallback;
          }
        }}
      />
    );
  }

  return (
    <svg
      viewBox={circuit.svg_viewBox || '0 0 420 260'}
      className={`${large ? 'w-full h-full max-h-[340px]' : 'w-full h-full max-h-36'} drop-shadow`}
      aria-label={`${circuit.circuit_name} Vector Layout`}
    >
      <path
        d={circuit.svg_path}
        fill="none"
        stroke="#E10600"
        strokeWidth={large ? 8 : 6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={circuit.svg_path}
        fill="none"
        stroke="#00F0FF"
        strokeWidth={large ? 2.5 : 2}
        strokeDasharray="10 8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function CircuitsView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [viewMode, setViewMode] = useState('blueprint');
  const [activeCircuitId, setActiveCircuitId] = useState('albert_park');
  const [modalCircuit, setModalCircuit] = useState(null);
  const [showAllWinners, setShowAllWinners] = useState(false);
  const [liveHistory, setLiveHistory] = useState(null);

  const filteredCircuits = useMemo(() => {
    return OFFICIAL_CIRCUITS.filter((c) => {
      if (selectedRegion !== 'ALL' && c.region !== selectedRegion) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          c.circuit_name.toLowerCase().includes(q) ||
          c.locality.toLowerCase().includes(q) ||
          c.country.toLowerCase().includes(q) ||
          c.lap_record.driver.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedRegion, searchQuery]);

  const activeCircuit = useMemo(() => {
    return (
      OFFICIAL_CIRCUITS.find((c) => c.circuit_id === activeCircuitId) ||
      filteredCircuits[0] ||
      OFFICIAL_CIRCUITS[0]
    );
  }, [activeCircuitId, filteredCircuits]);

  useEffect(() => {
    if (!activeCircuit?.circuit_id) return;
    let active = true;
    circuitsApi
      .getCircuitHistory(activeCircuit.circuit_id)
      .then((res) => {
        if (active && res?.past_winners?.length) {
          setLiveHistory(res.past_winners);
        } else if (active) {
          setLiveHistory(null);
        }
      })
      .catch(() => {
        if (active) setLiveHistory(null);
      });
    return () => {
      active = false;
    };
  }, [activeCircuit?.circuit_id]);

  const currentIndex = OFFICIAL_CIRCUITS.findIndex((c) => c.circuit_id === activeCircuit.circuit_id);
  const prevCircuit = OFFICIAL_CIRCUITS[(currentIndex - 1 + OFFICIAL_CIRCUITS.length) % OFFICIAL_CIRCUITS.length];
  const nextCircuit = OFFICIAL_CIRCUITS[(currentIndex + 1) % OFFICIAL_CIRCUITS.length];

  const mergedWinners = useMemo(() => {
    if (liveHistory && liveHistory.length >= (activeCircuit.past_winners?.length || 0)) {
      return liveHistory
        .slice()
        .sort((a, b) => b.year - a.year)
        .map((w) => ({
          year: w.year,
          winner: w.driver_name,
          team: w.constructor_name,
          time: w.time,
          laps: w.laps,
        }));
    }
    return activeCircuit.past_winners || [];
  }, [liveHistory, activeCircuit]);

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="pb-5 border-b border-slate-200 dark:border-white/[0.08] transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#E10600]/15 text-[#E10600] border border-[#E10600]/30 uppercase tracking-wider">
                Pitwall Circuit Atlas
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {OFFICIAL_CIRCUITS.length} Championship Venues • Including Portimão, Madring & Istanbul Park
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-display font-black text-slate-900 dark:text-white tracking-wide uppercase">
              Circuit Telemetry & Geometry Archive
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search circuit, country, record..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#E10600]"
              />
            </div>

            <div className="flex items-center rounded-lg border border-slate-300 dark:border-white/15 overflow-hidden shrink-0">
              <button
                onClick={() => setViewMode('blueprint')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono ${
                  viewMode === 'blueprint' ? 'bg-[#E10600] text-white font-bold' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Blueprint</span>
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono ${
                  viewMode === 'grid' ? 'bg-[#E10600] text-white font-bold' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Directory</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-4 mt-4 border-t border-slate-100 dark:border-[#2A3245]">
          {['ALL', 'Europe', 'Americas', 'Middle East', 'Asia & Pacific'].map((reg) => (
            <button
              key={reg}
              onClick={() => setSelectedRegion(reg)}
              className={`px-3 py-1 rounded-lg text-xs font-mono ${
                selectedRegion === reg
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold'
                  : 'text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-white/15 hover:border-slate-500'
              }`}
            >
              {reg.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'blueprint' && (
        <div className="space-y-6">
          {/* Venue Ribbon Selector */}
          <div className="pb-2">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {filteredCircuits.map((c) => {
                const isSelected = activeCircuit?.circuit_id === c.circuit_id;
                return (
                  <button
                    key={c.circuit_id}
                    onClick={() => {
                      setActiveCircuitId(c.circuit_id);
                      setShowAllWinners(false);
                    }}
                    className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-red-50 dark:bg-[#1C2230] border-[#E10600] ring-1 ring-[#E10600]'
                        : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/25'
                    }`}
                  >
                    <span className="text-base">{c.flag}</span>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white block truncate max-w-[110px]">
                        {c.locality}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {c.length_km} km • {c.turns}T
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {activeCircuit && (
            <div className="space-y-6">
              <div className="pt-2 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-[#2A3245]">
                  <div className="flex items-center gap-4">
                    <span className="text-4xl shrink-0">
                      {activeCircuit.flag}
                    </span>
                    <div>
                      <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                        {activeCircuit.country} • {activeCircuit.direction} • First GP {activeCircuit.first_grand_prix}
                      </div>
                      <h2 className="text-2xl font-display font-black text-slate-900 dark:text-white">
                        {activeCircuit.circuit_name}
                      </h2>
                    </div>
                  </div>
                  <button
                    onClick={() => setModalCircuit(activeCircuit)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-white/15 hover:bg-[#E10600] hover:text-white hover:border-[#E10600] text-xs font-mono font-bold flex items-center gap-2 self-start lg:self-auto transition-colors"
                  >
                    <Maximize2 className="w-4 h-4" />
                    <span>Expand Blueprint</span>
                  </button>
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-white/[0.08] p-5 flex items-center justify-center h-80 sm:h-[380px]">
                  <CircuitDiagram circuit={activeCircuit} large />
                </div>

                {/* Telemetry Matrix */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 font-mono text-xs tabular-nums">
                  <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                    <span className="text-[10px] text-slate-500 block">LENGTH</span>
                    <span className="text-base font-black text-slate-900 dark:text-white">{activeCircuit.length_km} km</span>
                  </div>
                  <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                    <span className="text-[10px] text-slate-500 block">RACE DISTANCE</span>
                    <span className="text-base font-black text-emerald-600 dark:text-[#00D26A]">
                      {activeCircuit.laps} Laps ({activeCircuit.race_distance_km} km)
                    </span>
                  </div>
                  <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                    <span className="text-[10px] text-slate-500 block">CORNERS / DRS</span>
                    <span className="text-base font-black text-slate-900 dark:text-white">
                      {activeCircuit.turns} Turns • {activeCircuit.drs_zones} DRS
                    </span>
                  </div>
                  <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                    <span className="text-[10px] text-slate-500 block">LAP RECORD</span>
                    <span className="text-base font-black text-amber-500">
                      {activeCircuit.lap_record.time} ({activeCircuit.lap_record.year})
                    </span>
                  </div>
                </div>
              </div>

              {/* Sectors */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
                {['s1', 's2', 's3'].map((key, idx) => {
                  const sec = activeCircuit.sectors?.[key];
                  const borders = ['border-t-[#E10600]', 'border-t-[#00D2FF]', 'border-t-[#FFD700]'];
                  return (
                    <div
                      key={key}
                      className={`pt-3 border-t-4 ${borders[idx]} space-y-1.5`}
                    >
                      <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                        <span>SECTOR {idx + 1}</span>
                        <span>{sec?.distance_km} km</span>
                      </div>
                      <div className="text-[11px] font-bold text-[#E10600]">{sec?.turns}</div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {sec?.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Historical Winners (1950–2026) */}
              <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <span>Historical Winners Archive ({mergedWinners.length} Records)</span>
                  </h3>
                  <span className="text-xs font-mono text-slate-500">{activeCircuit.most_successful_driver}</span>
                </div>
                <div className="space-y-2">
                  {(showAllWinners ? mergedWinners : mergedWinners.slice(0, 5)).map((w, i) => (
                    <div
                      key={`${w.year}-${i}`}
                      className="py-2.5 border-b border-slate-200 dark:border-white/[0.07] flex items-center justify-between text-xs font-mono"
                    >
                      <div className="flex items-center gap-3">
                        <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-[#1C2230] font-bold text-slate-900 dark:text-[#00F0FF] tabular-nums">
                          {w.year}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">{w.winner}</span>
                      </div>
                      <span className="text-slate-600 dark:text-slate-300">{w.team}</span>
                    </div>
                  ))}
                </div>
                {mergedWinners.length > 5 && (
                  <button
                    onClick={() => setShowAllWinners(!showAllWinners)}
                    className="w-full py-2 rounded-lg border border-slate-300 dark:border-white/15 hover:border-[#E10600] text-xs font-mono font-bold text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    {showAllWinners ? 'Collapse Winners' : `Show All ${mergedWinners.length} Historical Winners`}
                  </button>
                )}
              </div>

              {/* Prev / Next Navigation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setActiveCircuitId(prevCircuit.circuit_id);
                    setShowAllWinners(false);
                  }}
                  className="py-3 border-t border-slate-200 dark:border-white/[0.08] hover:text-[#E10600] flex items-center gap-3 text-left transition-colors"
                >
                  <ArrowLeft className="w-5 h-5 text-slate-500" />
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 block">PREVIOUS TRACK</span>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {prevCircuit.flag} {prevCircuit.circuit_name}
                    </span>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setActiveCircuitId(nextCircuit.circuit_id);
                    setShowAllWinners(false);
                  }}
                  className="py-3 border-t border-slate-200 dark:border-white/[0.08] hover:text-[#E10600] flex items-center justify-end gap-3 text-right transition-colors"
                >
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 block">NEXT TRACK</span>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {nextCircuit.circuit_name} {nextCircuit.flag}
                    </span>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-500" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCircuits.map((circuit) => (
            <div
              key={circuit.circuit_id}
              onClick={() => setModalCircuit(circuit)}
              className="border-t border-slate-200 dark:border-white/[0.1] pt-4 pb-3 hover:border-[#E10600] cursor-pointer transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="h-44 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center p-3 mb-4 relative">
                  <CircuitDiagram circuit={circuit} />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#E10600] text-white">
                    {circuit.round_2027 ? `2027 R${circuit.round_2027}` : `R${circuit.round_2026}`}
                  </span>
                  <span className="absolute top-2 right-2 text-xl">{circuit.flag}</span>
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">{circuit.circuit_name}</h3>
                <p className="text-xs font-mono text-slate-500 mb-3 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#E10600]" />
                  <span>{circuit.locality}, {circuit.country}</span>
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-[#2A3245] text-center font-mono text-xs tabular-nums">
                <div><span className="block text-[10px] text-slate-500">LEN</span><strong>{circuit.length_km} km</strong></div>
                <div><span className="block text-[10px] text-slate-500">TURNS</span><strong>{circuit.turns}</strong></div>
                <div><span className="block text-[10px] text-slate-500">FIRST GP</span><strong>{circuit.first_grand_prix}</strong></div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(modalCircuit)}
        onClose={() => setModalCircuit(null)}
        title={modalCircuit?.circuit_name}
        icon={MapPin}
        maxWidth="max-w-4xl"
      >
        {modalCircuit && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-white/[0.08] p-5 flex items-center justify-center h-80">
              <CircuitDiagram circuit={modalCircuit} large />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500">LENGTH</span>
                <strong>{modalCircuit.length_km} km</strong>
              </div>
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500">TURNS</span>
                <strong>{modalCircuit.turns} Turns</strong>
              </div>
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500">DRS ZONES</span>
                <strong>{modalCircuit.drs_zones} Zones</strong>
              </div>
              <div className="border-t border-slate-200 dark:border-white/10 pt-3">
                <span className="block text-[10px] text-slate-500">LAP RECORD</span>
                <strong>{modalCircuit.lap_record.time}</strong>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
