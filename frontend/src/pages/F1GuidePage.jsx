import React, { useState } from 'react';
import {
  Activity,
  Award,
  BatteryCharging,
  BookOpen,
  Calendar,
  CircleDot,
  Compass,
  Flag,
  Gauge,
  MessageSquare,
  Radio,
  ShieldAlert,
  Timer,
  Trophy,
  Wind,
  Wrench,
} from 'lucide-react';
import { SectionHeader } from '../components/ui/Primitives';

const GUIDE_TABS = [
  { id: 'weekend', label: 'Weekend & Timing', icon: BookOpen },
  { id: 'points', label: 'Points & Acronyms', icon: Trophy },
  { id: 'tyres', label: 'Tyres & Pit Strategy', icon: CircleDot },
  { id: 'circuits', label: 'Tracks & Corners', icon: Compass },
  { id: 'cars', label: 'Cars, Power & Aero', icon: Wind },
  { id: 'flags', label: 'Flags & Penalties', icon: Flag },
  { id: 'radio', label: 'Radio & Lingo', icon: Radio },
];

const GP_POINTS = [
  { pos: 'P1', pts: 25 },
  { pos: 'P2', pts: 18 },
  { pos: 'P3', pts: 15 },
  { pos: 'P4', pts: 12 },
  { pos: 'P5', pts: 10 },
  { pos: 'P6', pts: 8 },
  { pos: 'P7', pts: 6 },
  { pos: 'P8', pts: 4 },
  { pos: 'P9', pts: 2 },
  { pos: 'P10', pts: 1 },
];

const SPRINT_POINTS = [
  { pos: 'P1', pts: 8 },
  { pos: 'P2', pts: 7 },
  { pos: 'P3', pts: 6 },
  { pos: 'P4', pts: 5 },
  { pos: 'P5', pts: 4 },
  { pos: 'P6', pts: 3 },
  { pos: 'P7', pts: 2 },
  { pos: 'P8', pts: 1 },
];

function FlagSwatch({ type }) {
  switch (type) {
    case 'green':
      return <span className="w-10 h-6 rounded border border-black/15 bg-emerald-500 inline-block shrink-0" />;
    case 'yellow':
      return <span className="w-10 h-6 rounded border border-black/15 bg-amber-400 inline-block shrink-0" />;
    case 'double-yellow':
      return (
        <span className="w-10 h-6 rounded border border-black/15 bg-gradient-to-br from-amber-400 via-yellow-300 to-amber-500 inline-flex items-center justify-center text-[9px] font-black text-slate-900 shrink-0">
          2×
        </span>
      );
    case 'red':
      return <span className="w-10 h-6 rounded border border-black/15 bg-red-600 inline-block shrink-0" />;
    case 'blue':
      return <span className="w-10 h-6 rounded border border-black/15 bg-blue-600 inline-block shrink-0" />;
    case 'white':
      return <span className="w-10 h-6 rounded border border-slate-400 bg-white inline-block shrink-0" />;
    case 'slippery':
      return (
        <span
          className="w-10 h-6 rounded border border-black/15 inline-block shrink-0"
          style={{
            background:
              'repeating-linear-gradient(90deg, #FACC15 0 6px, #DC2626 6px 12px)',
          }}
        />
      );
    case 'bw':
      return (
        <span
          className="w-10 h-6 rounded border border-slate-400 inline-block shrink-0"
          style={{
            background: 'linear-gradient(135deg, #0F172A 50%, #F8FAFC 50%)',
          }}
        />
      );
    case 'meatball':
      return (
        <span className="w-10 h-6 rounded border border-slate-500 bg-slate-950 inline-flex items-center justify-center shrink-0">
          <span className="w-3.5 h-3.5 rounded-full bg-orange-500 inline-block" />
        </span>
      );
    case 'black':
      return <span className="w-10 h-6 rounded border border-slate-600 bg-slate-950 inline-block shrink-0" />;
    case 'checkered':
    default:
      return (
        <span
          className="w-10 h-6 rounded border border-slate-400 inline-block shrink-0"
          style={{
            backgroundColor: '#FFFFFF',
            backgroundImage:
              'linear-gradient(45deg, #0F172A 25%, transparent 25%), linear-gradient(-45deg, #0F172A 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #0F172A 75%), linear-gradient(-45deg, transparent 75%, #0F172A 75%)',
            backgroundSize: '8px 8px',
            backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
          }}
        />
      );
  }
}

export default function F1GuidePage() {
  const [activeTab, setActiveTab] = useState('weekend');

  return (
    <div className="space-y-8">
      <SectionHeader
        badge="Sporting & Technical Handbook"
        title="Formula 1 Guide"
        subtitle="Race weekends, scoring, strategy and technical rules for the 2026–27 era. Historical rules are labelled."
      />

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
        {GUIDE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-[#E10600] text-white shadow-sm'
                  : 'border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/25'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: WEEKEND FORMAT, START PROCEDURE & TIMING */}
      {activeTab === 'weekend' && (
        <div className="space-y-8">
          {/* Core Concept Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600]">
                The Pinnacle
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">What is Formula 1?</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Formula 1 is the highest tier of single-seater motorsport. Every team engineers its own bespoke race car inside a strict FIA technical rulebook ("the Formula") and travels the globe contesting Grands Prix across five continents.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-700 dark:text-[#00F0FF]">
                22 Cars • 11 Teams
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Drivers & Constructors</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Each of the <strong className="text-slate-900 dark:text-white">11 Constructors</strong> runs <strong className="text-slate-900 dark:text-white">2 cars</strong>. Two titles are decided every year: the Drivers' Championship (best individual driver) and the Constructors' Championship (combined points of both drivers, which pays out team prize money).
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Sunday Main Event
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">What is a Grand Prix?</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Cars complete one <strong className="text-slate-900 dark:text-white">Formation Lap</strong> to heat tyres and brakes, then line up in grid boxes. Five red lights illuminate sequentially and extinguish for <strong className="text-slate-900 dark:text-white">Lights Out</strong>. Races cover just over <strong className="text-slate-900 dark:text-white">305 km</strong> (~90 mins; 260 km in Monaco).
              </p>
            </div>
          </div>

          {/* Standard vs Sprint Weekend */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#E10600]" />
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                How a Grand Prix Weekend Runs
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-4 shadow-sm dark:shadow-none">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Traditional Format
                    </span>
                    <h4 className="text-base font-black text-slate-900 dark:text-white">Standard Weekend</h4>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200">
                    FP1 • FP2 • FP3 • Q • Race
                  </span>
                </div>

                <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">FRIDAY — FP1 & FP2 (60m each):</strong> Free Practice allows aerodynamic rakes, tyre wear checks, and heavy-fuel race simulations. Practice positions never award points.
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SATURDAY — FP3 (60m):</strong> Final warm-up and low-fuel qualifying dress rehearsal before cars lock into <strong className="text-slate-900 dark:text-white">Parc Fermé</strong> (major setup changes banned).
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SATURDAY — QUALIFYING (Q1, Q2, Q3):</strong> Three-stage knockout session setting Sunday's starting grid:
                    <ul className="mt-1.5 pl-4 list-disc space-y-1">
                      <li><strong>Q1 (18m):</strong> All 22 cars set times. Slowest 6 drop out → P17–P22.</li>
                      <li><strong>Q2 (15m):</strong> Fastest 16 advance. Slowest 6 drop out → P11–P16.</li>
                      <li><strong>Q3 (12m):</strong> Top 10 battle for <strong>Pole Position (P1)</strong>.</li>
                    </ul>
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SUNDAY — THE GRAND PRIX:</strong> Full 305 km race featuring pit stops, tyre strategy, and full championship points.
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-500/40 dark:border-amber-500/30 bg-white dark:bg-[#0D111A] p-5 space-y-4 shadow-sm dark:shadow-none">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold">
                      Sprint Format Rounds
                    </span>
                    <h4 className="text-base font-black text-slate-900 dark:text-white">Sprint Weekend</h4>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    FP1 • SQ • Sprint • Q • Race
                  </span>
                </div>

                <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">FRIDAY — FP1 (60m) & SPRINT QUALIFYING:</strong> Teams get only <em>one</em> hour to dial in the car before rapid-fire <strong className="text-slate-900 dark:text-white">Sprint Qualifying (SQ1 12m, SQ2 10m, SQ3 8m)</strong> locks in Saturday's Sprint grid.
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SATURDAY — SPRINT RACE (~100 km / ~30m):</strong> Flat-out ~1/3-distance dash with <strong className="text-slate-900 dark:text-white">no mandatory pit stops</strong>. Top 8 earn bonus championship points (8 down to 1).
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SATURDAY AFTERNOON — GP QUALIFYING:</strong> Parc Fermé briefly opens after the Sprint so engineers can tweak setups ahead of standard Q1/Q2/Q3 Qualifying for Sunday.
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SUNDAY — THE GRAND PRIX:</strong> Full championship race as normal.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Reading the Timing Tower + Sectors */}
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-[#E10600]" />
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                How to Read Timing Screens & Sector Colors
              </h3>
            </div>

            {/* Miniature Live Timing Example Bar */}
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090B10] p-4 overflow-x-auto">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Sample Broadcast Timing Row
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono py-2 px-3 rounded-lg bg-white dark:bg-[#111520] border border-slate-200 dark:border-white/10">
                <div className="font-black text-slate-900 dark:text-white">P2</div>
                <div className="font-black text-[#27F4D2] bg-slate-900 px-2 py-0.5 rounded w-fit">ANT</div>
                <div className="text-slate-700 dark:text-slate-300">Gap +1.842s</div>
                <div className="font-bold text-slate-900 dark:text-white">1:28.412</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-purple-600 text-white text-[10px] font-bold">S1 28.1</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">S2 33.4</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-bold">S3 26.9</span>
                </div>
                <div className="text-right font-bold text-amber-600 dark:text-amber-400">M • 14L • 1 PIT</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-purple-500/40 bg-purple-500/[0.06] p-4 space-y-1.5">
                <span className="text-xs font-mono font-black text-purple-700 dark:text-purple-400 uppercase">
                  Purple Sector / Lap
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong>Fastest overall</strong> across all 22 drivers in that session. The quickest benchmark on track.
                </p>
              </div>
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/[0.06] p-4 space-y-1.5">
                <span className="text-xs font-mono font-black text-emerald-700 dark:text-emerald-400 uppercase">
                  Green Sector / Lap
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong>Personal best</strong> for that specific driver in the session, though still behind the overall session purple time.
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.06] p-4 space-y-1.5">
                <span className="text-xs font-mono font-black text-amber-700 dark:text-amber-400 uppercase">
                  Yellow Sector / Lap
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  Slower than that driver's own best sector (commonly due to traffic, tyre wear, battery recharge, or a lock-up).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-200 dark:border-white/[0.08] text-xs">
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">S1 / S2 / S3</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  Every circuit is divided into three sectors. Summing all three gives the full lap time.
                </p>
              </div>
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">Out • Push • In Lap</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  <strong>Out:</strong> exiting pits to warm tyres. <strong>Push:</strong> full-attack timed lap. <strong>In:</strong> cooling down back to the box.
                </p>
              </div>
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">Fastest Lap vs Record</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  The <strong>Circuit Lap Record</strong> is the fastest lap recorded during a Grand Prix on that layout. A weekend’s fastest race lap may be slower than the existing record.
                </p>
              </div>
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">Gap vs. Interval</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  <strong>Gap:</strong> seconds behind the P1 leader. <strong>Interval:</strong> seconds behind the car directly ahead (key for &lt;1.0s overtaking range!).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CHAMPIONSHIP POINTS & ACRONYMS */}
      {activeTab === 'points' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#E10600] font-bold">
                    Sunday Grand Prix
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Championship Points Ladder (Top 10)
                  </h3>
                </div>
                <Trophy className="w-5 h-5 text-amber-500" />
              </div>

              <div className="space-y-2.5">
                {GP_POINTS.map((row, idx) => (
                  <div key={row.pos} className="flex items-center gap-3 text-xs font-mono">
                    <span className={`w-8 font-black ${idx === 0 ? 'text-amber-500' : 'text-slate-700 dark:text-slate-300'}`}>
                      {row.pos}
                    </span>
                    <div className="flex-1 h-6 rounded-lg bg-slate-100 dark:bg-white/[0.04] overflow-hidden flex items-center">
                      <div
                        className={`h-full rounded-lg transition-all ${
                          idx === 0
                            ? 'bg-amber-500'
                            : idx < 3
                            ? 'bg-[#E10600]'
                            : 'bg-sky-600/80 dark:bg-[#00F0FF]/70'
                        }`}
                        style={{ width: `${(row.pts / 25) * 100}%` }}
                      />
                    </div>
                    <span className="w-14 text-right font-black tabular-nums text-slate-950 dark:text-white">
                      {row.pts} PTS
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
                <p>
                  <strong className="text-slate-900 dark:text-white">Constructor Scoring:</strong> Teams add both drivers' points every weekend (up to <strong>43 pts</strong> for a 1–2 finish on Sunday, or <strong>58 pts</strong> with a 1–2 in a Sprint).
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-white">Fastest Lap Rule:</strong> From 2019–2024, finishing Top 10 with the fastest lap added +1 point. From 2025 onward, that bonus point was dropped.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold">
                    Saturday Sprint
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Sprint Points (Top 8)
                  </h3>
                </div>
                <Award className="w-5 h-5 text-[#E10600]" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SPRINT_POINTS.map((row) => (
                  <div
                    key={row.pos}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-2.5 text-center"
                  >
                    <div className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-400">{row.pos}</div>
                    <div className="text-xl font-black font-mono text-slate-950 dark:text-[#00F0FF] tabular-nums">
                      {row.pts}
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
                <p>
                  <strong className="text-slate-900 dark:text-white">Title Tie-Breaker (Countback):</strong> If two rivals finish level on points, whoever has more Grand Prix wins takes the championship (then most 2nds, 3rds, etc.).
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-white">Shortened / Red-Flagged Races:</strong> Reduced points scales apply under 25%, 50%, or 75% race distance brackets if a race cannot resume, provided at least 2 green-flag laps ran.
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-white">90% Classification Rule:</strong> Even if a car retires near the end, if it covered at least 90% of the winner's laps, it still classifies in the results and scores points.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Common Timing & Broadcast Acronyms
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
              {[
                { code: 'DNF', name: 'Did Not Finish', desc: 'Retired mid-race due to mechanical failure or collision.' },
                { code: 'DNS', name: 'Did Not Start', desc: 'Car could not make the starting grid before lights out.' },
                { code: 'DSQ', name: 'Disqualified', desc: 'Excluded post-session for a technical, fuel, or weight breach.' },
                { code: 'NC', name: 'Not Classified', desc: 'Completed under 90% of the leader’s race laps.' },
                { code: 'IN / PIT', name: 'In Pit Lane', desc: 'Currently inside pit lane changing tyres or serving a penalty.' },
                { code: 'OUT', name: 'On Out Lap', desc: 'Leaving the pit lane onto cold tyres before a flying attempt.' },
                { code: 'SC', name: 'Safety Car', desc: 'Field must slow and queue behind the official FIA Safety Car.' },
                { code: 'VSC', name: 'Virtual Safety Car', desc: 'Drivers follow the minimum timing delta set by race control and generally hold position.' },
                { code: 'PU', name: 'Power Unit', desc: 'The 1.6L V6 turbo hybrid engine + electrical motors + battery.' },
                { code: 'TL', name: 'Track Limits', desc: 'All four tyres crossing over the white track edge line.' },
              ].map((item) => (
                <div key={item.code} className="border-t-2 border-slate-300 dark:border-white/15 pt-3 space-y-1">
                  <div className="font-mono font-black text-sm text-[#E10600]">{item.code}</div>
                  <div className="font-bold text-slate-900 dark:text-white">{item.name}</div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TYRES & PIT STRATEGY */}
      {activeTab === 'tyres' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {[
              { code: 'S', name: 'Soft (Red)', color: '#EF4444', grip: 'Maximum', stint: 'Typically shortest', desc: 'Usually warms quickly and suits short runs. Actual stint length depends on conditions and the compound selected for the event.' },
              { code: 'M', name: 'Medium (Yellow)', color: '#F59E0B', grip: 'Balanced', stint: 'Track dependent', desc: 'Balances grip and tyre life. A medium at one Grand Prix may be a different physical compound at another.' },
              { code: 'H', name: 'Hard (White)', color: '#94A3B8', grip: 'Durable', stint: 'Typically longest', desc: 'Often slower to warm up and used for longer stints when the conditions suit it.' },
              { code: 'I', name: 'Intermediate (Green)', color: '#10B981', grip: 'Light Rain', stint: '30 L/sec cleared', desc: 'Shallow-grooved tyre for damp tracks or drying tarmac before switching back to slicks ("crossover").' },
              { code: 'W', name: 'Full Wet (Blue)', color: '#3B82F6', grip: 'Heavy Rain', stint: '85 L/sec cleared', desc: 'Deep channels shift massive standing water at 300 km/h to fight aquaplaning in downpours.' },
            ].map((tyre) => (
              <div
                key={tyre.code}
                className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 shadow-sm dark:shadow-none border-t-4 space-y-3"
                style={{ borderTopColor: tyre.color }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-11 h-11 rounded-full border-[5px] bg-slate-900 flex items-center justify-center font-mono font-black text-sm shadow-inner"
                    style={{ borderColor: tyre.color, color: tyre.color }}
                  >
                    {tyre.code}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                    PIRELLI
                  </span>
                </div>
                <h4 className="font-bold text-base text-slate-900 dark:text-white">{tyre.name}</h4>
                <div className="text-xs font-mono text-slate-700 dark:text-slate-300 space-y-0.5">
                  <div><span className="text-slate-500 dark:text-slate-400">Grip:</span> {tyre.grip}</div>
                <div><span className="text-slate-500 dark:text-slate-400">{tyre.code === 'I' || tyre.code === 'W' ? 'Water clearance:' : 'Stint:'}</span> {tyre.stint}</div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                  {tyre.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-3 shadow-sm dark:shadow-none">
              <div className="text-xs font-mono font-bold uppercase text-[#E10600]">Pit Stop Rules & Choreography</div>
              <h4 className="text-lg font-black text-slate-900 dark:text-white">How a 2.1-Second Pit Stop Works</h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Up to 20 mechanics surround the car: front and rear jack operators lift it, four wheel gunners undo and tighten the single centre-lock nut, and eight tyre carriers swap all four corners simultaneously. Even with a 2.1s stop, driving the 80 km/h pit lane costs roughly <strong className="text-slate-900 dark:text-white">20–24 seconds</strong> of race time.
              </p>
              <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                <div><strong className="text-slate-900 dark:text-white">Two-Compound Rule:</strong> In a dry race, you must use at least two different slick compounds (forcing at least one stop). Wet-tyre usage waives this rule.</div>
                <div><strong className="text-slate-900 dark:text-white">Safety Car Stop:</strong> A stop can cost fewer race seconds during a Safety Car or Virtual Safety Car period. The saving depends on the circuit, pit-lane layout, and where the field is when the stop happens.</div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-3 shadow-sm dark:shadow-none">
              <div className="text-xs font-mono font-bold uppercase text-cyan-700 dark:text-[#00F0FF]">Pit Wall Tactics</div>
              <h4 className="text-lg font-black text-slate-900 dark:text-white">Undercut, Overcut & Double Stack</h4>
              <div className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <div>
                  <strong className="text-slate-900 dark:text-white">The Undercut:</strong> Pit <em>earlier</em> than a rival ahead. Fresh rubber lets you blast a super-fast out-lap so you leapfrog ahead when they pit a lap later. Works best on high-abrasion circuits.
                </div>
                <div>
                  <strong className="text-slate-900 dark:text-white">The Overcut:</strong> Stay out <em>longer</em> on light fuel in clean air while your pitted rival loses time stuck behind slower midfield cars or warming up hard tyres.
                </div>
                <div>
                  <strong className="text-slate-900 dark:text-white">Double Stack:</strong> When a sudden Safety Car hits and a team pits both drivers on the same lap — the trailing teammate waits ~3 seconds in line behind the lead car.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CIRCUITS, CORNERS & TRACK CRAFT (REAL CIRCUIT ARTWORK) */}
      {activeTab === 'circuits' && (
        <div className="space-y-8">
          {/* 4-Step Racing Line Mechanics (Clean Visual Progression) */}
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-5 shadow-sm dark:shadow-none">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600]">
                Cornering Technique
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                Anatomy of the Racing Line
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-3xl leading-relaxed">
                Drivers straighten the curve as much as possible to carry higher speed onto the next straight. Every turn breaks down into four phases:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: '01',
                  title: 'Braking Zone',
                  accent: 'border-t-[#E10600]',
                  desc: 'Approach along the outer edge and slam the brakes in a straight line (experiencing up to 5G) at the 100m or 50m marker board.',
                },
                {
                  step: '02',
                  title: 'Turn-In & Trail Braking',
                  accent: 'border-t-sky-500',
                  desc: 'Ease off the brakes progressively while rotating the steering wheel inward so weight stays on the front tyres for sharp bite.',
                },
                {
                  step: '03',
                  title: 'Clipping the Apex',
                  accent: 'border-t-amber-500',
                  desc: 'The geometric innermost midpoint of the corner right beside the inside painted kerb — kissing it maximizes corner radius.',
                },
                {
                  step: '04',
                  title: 'Track-Out Exit',
                  accent: 'border-t-emerald-500',
                  desc: 'Unwind the steering toward the outside kerb while squeezing full throttle onto the straightaway as early as possible.',
                },
              ].map((phase) => (
                <div
                  key={phase.step}
                  className={`rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-4 border-t-[3px] ${phase.accent} space-y-1.5`}
                >
                  <div className="text-[11px] font-mono font-black text-slate-500 dark:text-slate-400">
                    PHASE {phase.step}
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{phase.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{phase.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Real F1 Circuit Examples of Famous Corner Types */}
          <div className="space-y-4">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Signature Corner Types Around the Calendar
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  img: '/circuits/Italy_Circuit.webp',
                  tag: 'Chicane • Low Downforce',
                  venue: 'Monza — Variante del Rettifilo',
                  desc: 'A tight left-right (or right-left) S-bend built along fast straights to slow cars before heavy corners and create intense slipstream braking battles.',
                },
                {
                  img: '/circuits/Monaco_Circuit.webp',
                  tag: 'Hairpin • Street Circuit',
                  venue: 'Monte Carlo — Fairmont Hairpin',
                  desc: 'An ~180° U-turn taken around 50 km/h on narrow closed city streets, demanding full steering lock, crisp low-speed traction, and zero margin near metal barriers.',
                },
                {
                  img: '/circuits/Great_Britain_Circuit.webp',
                  tag: 'Esses / Sweepers • High Speed',
                  venue: 'Silverstone — Maggotts & Becketts',
                  desc: 'Rapid flat-out directional changes taken at 260+ km/h where downforce glues the car to the asphalt and tiny setup flaws lose huge lap time.',
                },
              ].map((ex) => (
                <div
                  key={ex.venue}
                  className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] overflow-hidden shadow-sm dark:shadow-none flex flex-col"
                >
                  <div className="h-44 bg-slate-100 dark:bg-[#090D16] flex items-center justify-center p-4 border-b border-slate-200 dark:border-white/[0.08]">
                    <img
                      src={ex.img}
                      alt={ex.venue}
                      className="max-h-full max-w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-5 space-y-2 flex-1">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E10600]">
                      {ex.tag}
                    </div>
                    <h4 className="font-black text-base text-slate-900 dark:text-white">{ex.venue}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ex.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Track Craft Glossary */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { term: 'Double-Apex Corner', tag: 'Geometry', desc: 'A long corner with two tight points separated by a brief drift outward, forcing drivers to hold patience until the second apex before hitting full gas.' },
              { term: 'Kerbs & Sausage Kerbs', tag: 'Track Edge', desc: 'Red-and-white painted edge strips marking track bounds. Drivers straddle flat kerbs for extra width, while raised "sausage kerbs" stop corner-cutting.' },
              { term: 'Slipstream (Tow)', tag: 'Racecraft', desc: 'Following close behind another car down a straight uses the low-pressure vacuum it punches in the air, cutting wind drag to boost top speed.' },
              { term: 'Clean Air vs. Dirty Air', tag: 'Aerodynamics', desc: 'Leading in clean air gives predictable grip and cool temperatures. Following in turbulent "dirty air" robs front-wing grip and heats up tyres.' },
              { term: 'Track Evolution', tag: 'Surface Grip', desc: 'As 22 cars lay rubber onto dusty tarmac across Friday–Sunday ("rubbering in"), lap times naturally improve by 1–3 seconds even with unchanged setups.' },
              { term: 'Permanent vs. Street Tracks', tag: 'Venues', desc: 'Purpose-built tracks (Suzuka, Spa) feature wide gravel/tarmac run-offs; temporary street tracks (Baku, Singapore, Vegas) run over bumpy public roads walled by barriers.' },
            ].map((item) => (
              <div key={item.term} className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2 shadow-sm dark:shadow-none">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-black text-base text-slate-900 dark:text-white">{item.term}</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    {item.tag}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: THE CAR, HYBRID POWER UNIT & ACTIVE AERO */}
      {activeTab === 'cars' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-3 shadow-sm dark:shadow-none">
              <div className="flex items-center gap-2 text-[#E10600]">
                <Wrench className="w-4 h-4" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Chassis & Safety</span>
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Survival Cell & Halo</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Drivers sit inside a rigid carbon-fibre <strong className="text-slate-900 dark:text-white">monocoque survival cell</strong> topped by the titanium <strong className="text-slate-900 dark:text-white">Halo</strong> (built to resist 12 tonnes of impact — the weight of a London double-decker bus). Fireproof Nomex suits, HANS neck restraints, and wheel tethers make modern crashes dramatically survivable.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-3 shadow-sm dark:shadow-none">
              <div className="flex items-center gap-2 text-cyan-700 dark:text-[#00F0FF]">
                <BatteryCharging className="w-4 h-4" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider">2026–2027 Hybrid Engine</span>
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">50/50 Electric & V6 Power</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Modern Power Units combine a 1.6L V6 Turbo engine running 100% <strong className="text-slate-900 dark:text-white">advanced sustainable fuel</strong> with a beefed-up <strong className="text-slate-900 dark:text-white">350 kW MGU-K electric motor</strong> — delivering roughly half the car's 1,000+ bhp via rechargeable braking energy, with strict seasonal component limits (exceeding quotas brings grid penalties).
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-3 shadow-sm dark:shadow-none">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <Activity className="w-4 h-4" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Setup Balance</span>
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Downforce vs. Drag</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Wings and the floor generate <strong className="text-slate-900 dark:text-white">downforce</strong>, helping the car grip through corners. The 2026 rules introduced a flatter floor in place of the previous ground-effect tunnels. Teams balance downforce and drag for each circuit.
              </p>
            </div>
          </div>

          {/* DRS History vs Active Aero & Overtake Boost */}
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-3">
              <Gauge className="w-4 h-4 text-[#E10600]" />
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                DRS, Active Aerodynamics & Overtake Boost Explained
              </h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-5 space-y-2">
                <div className="text-[11px] font-mono font-bold uppercase text-slate-500 dark:text-slate-400">
                  2011 – 2025 Era
                </div>
                <h4 className="font-black text-base text-slate-900 dark:text-white">Traditional DRS</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Drag Reduction System:</strong> When chasing within <strong>1.000 second</strong> across a track detection line, a driver could open their rear wing slot through marked straight zones for an instant +10–15 km/h burst.
                </p>
              </div>

              <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/[0.05] p-5 space-y-2">
                <div className="text-[11px] font-mono font-bold uppercase text-cyan-700 dark:text-[#00F0FF]">
                  2026 – 2027 Active Aero
                </div>
                <h4 className="font-black text-base text-slate-900 dark:text-white">Corner & Straight Mode</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Cars run movable elements on both front and rear wings. Every driver keeps wings steep in <strong>Corner Mode</strong> for maximum grip, then flattens them into low-drag <strong>Straight Mode</strong> on designated dry straights regardless of gaps.
                </p>
              </div>

              <div className="rounded-xl border border-[#E10600]/40 bg-[#E10600]/[0.05] p-5 space-y-2">
                <div className="text-[11px] font-mono font-bold uppercase text-[#C80500] dark:text-[#FF453A]">
                  Passing Weapon
                </div>
                <h4 className="font-black text-base text-slate-900 dark:text-white">Overtake Override Mode</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  A driver close enough to the car ahead at the detection point can use extra electrical energy deployment to help attempt a pass. The activation rules and available energy come from the sporting and technical regulations.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: FIA FLAGS, SAFETY CAR & PENALTIES */}
      {activeTab === 'flags' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { swatch: 'green', title: 'Green Flag', desc: 'Track is clear. Full racing speed and overtaking are immediately permitted.' },
              { swatch: 'yellow', title: 'Single Yellow Flag', desc: 'Danger off the racing line (e.g. spun car). Slow down cleanly; no overtaking.' },
              { swatch: 'double-yellow', title: 'Double Waved Yellow', desc: 'Marshals or wreckage partially on track. Slow drastically and be ready to stop.' },
              { swatch: 'red', title: 'Red Flag', desc: 'Session halted for severe crash or weather. Return carefully to pit lane; free tyre swaps allowed.' },
              { swatch: 'blue', title: 'Blue Flag', desc: 'Shown to backmarkers: let a faster lapping car pass within 3 marshal sectors or get penalized.' },
              { swatch: 'white', title: 'White Flag', desc: 'A slow-moving vehicle (e.g. damaged F1 car or medical/service vehicle) is ahead on circuit.' },
              { swatch: 'slippery', title: 'Yellow & Red Striped', desc: 'Sudden grip drop ahead due to oil, coolant spill, debris, or localized rain.' },
              { swatch: 'bw', title: 'Black & White Flag', desc: 'Unsportsmanlike driving or final track-limits warning before a time penalty.' },
              { swatch: 'meatball', title: 'Black w/ Orange Disc', desc: '"Meatball" flag: car has unsafe loose bodywork/damage — must pit immediately for repair.' },
              { swatch: 'black', title: 'Black Flag', desc: 'Disqualification from the race or session. Driver must return to the garage immediately.' },
              { swatch: 'checkered', title: 'Checkered Flag', desc: 'Session ended or Grand Prix finish line reached. First car across wins the race!' },
            ].map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 shadow-sm dark:shadow-none space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <FlagSwatch type={f.swatch} />
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">FIA SIGNAL</span>
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{f.title}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#E10600]" />
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Steward Penalties Explained
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
              {[
                { type: '5s or 10s Time Penalty', how: 'Wait stationary before mechanics touch the car at your next pit stop, or added to finish time afterward.', why: 'Track limits strikes, crowding a rival off track, jump starts, or pit release errors.' },
                { type: 'Drive-Through Penalty', how: 'Cruise straight down the 80 km/h pit lane without stopping (~20 seconds lost).', why: 'Ignoring yellow flags or speeding in the pit lane mid-race.' },
                { type: '10-Second Stop & Go', how: 'Park stationary in your box for 10 seconds with NO tyre change permitted.', why: 'Major safety infringements or ignoring a red pit-exit light.' },
                { type: 'Grid Drop / Pit-Lane Start', how: 'Drop 3, 5, 10+ grid slots (or start from pit lane after parc fermé changes).', why: 'Impeding in Qualifying or exceeding seasonal Power Unit / gearbox quotas.' },
                { type: 'Track Limits Deletion', how: 'Qualifying/practice lap erased instantly if all 4 wheels leave the white track boundary.', why: 'Four track-limit strikes on Sunday triggers an automatic 5-second penalty.' },
                { type: '12 Penalty Points = Ban', how: 'Accumulating 12 Super Licence penalty points inside 12 rolling months earns a 1-race ban.', why: 'Repeated collisions or dangerous driving incidents.' },
              ].map((pen) => (
                <div key={pen.type} className="border-t border-slate-200 dark:border-white/[0.08] pt-3 space-y-1.5">
                  <div className="font-bold text-sm text-[#C80500] dark:text-[#FF453A]">{pen.type}</div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                    <strong>How served:</strong> {pen.how}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong>Typical cause:</strong> {pen.why}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: TEAM RADIO & PADDOCK LINGO */}
      {activeTab === 'radio' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-2 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2 text-[#E10600]">
              <MessageSquare className="w-4 h-4" />
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Pit-to-Car Broadcasts</span>
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">Decoding F1 Radio & Paddock Jargon</h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              Race engineers speak to drivers in concise code words over loud engine noise and rival strategists listening in. Here is what the most common Sunday calls really mean:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { phrase: '"Box, box!"', meaning: 'Pit this lap! Derived from the German "Boxenstopp" (pit box) — short, unmistakable, and impossible to mishear over engine noise.' },
              { phrase: '"Lift and coast" (LiCo)', meaning: 'Lift off the throttle just before braking zones so inertia slows the car briefly — cooling brakes/power unit or conserving fuel and battery energy.' },
              { phrase: '"Plan A / Plan B / Plan C"', meaning: 'Coded pre-race strategy menus discussed every morning (e.g. Plan A = 1-stop Medium→Hard, Plan B = aggressive 2-stop) so rival pit walls cannot eavesdrop.' },
              { phrase: 'Graining vs. Blistering', meaning: 'Opposite tyre issues: Graining happens when a cold tyre tears rubber strips on its surface; Blistering happens when trapped internal heat boils pockets inside the tread.' },
              { phrase: '"Lock-up" & Flat Spot', meaning: 'Front tyre stops rotating under extreme braking, sliding and shaving a flat edge onto the rubber — causing heavy steering vibration until the next pit stop.' },
              { phrase: 'DRS / Overtake Train', meaning: 'Three or more cars nose-to-tail under 1.0 second: because everyone gets the same passing aid from the car ahead, nobody has enough speed differential to pass.' },
              { phrase: 'Porpoising / Bouncing', meaning: 'At high speed on straights, underfloor suction pulls the car onto the tarmac until airflow stalls and the chassis snaps back up — repeating rapidly.' },
              { phrase: '"Multi / Strat Mode / Diff"', meaning: 'Steering wheel dial instructions adjusting engine power delivery, electrical battery harvest, or corner-entry differential locking mid-stint.' },
              { phrase: 'Team Orders ("Swap positions")', meaning: 'Engineers instructing a slower teammate on worn tyres to let their faster teammate through safely so neither loses race time battling.' },
            ].map((item) => (
              <div
                key={item.phrase}
                className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2 shadow-sm dark:shadow-none"
              >
                <div className="font-mono font-black text-sm text-[#C80500] dark:text-[#00F0FF]">
                  {item.phrase}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.meaning}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
      <footer className="flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
        <a className="underline" href="https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-2026-regulations.6j0tS0hrHG2T01tpmK6XYz" target="_blank" rel="noreferrer">Formula 1 regulations guide</a>
        <a className="underline" href="https://www.fia.com/regulation/category/110" target="_blank" rel="noreferrer">FIA rules and updates</a>
      </footer>
    </div>
  );
}
