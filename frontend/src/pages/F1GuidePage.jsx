import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CircleDot,
  Compass,
  Flag,
  Gauge,
  ShieldAlert,
  Timer,
  Trophy,
  Wind,
} from 'lucide-react';
import { SectionHeader } from '../components/ui/Primitives';

const GUIDE_TABS = [
  { id: 'basics', label: 'F1 & Race Weekend', icon: BookOpen },
  { id: 'points', label: 'Points & Scoring', icon: Trophy },
  { id: 'tyres', label: 'Tyres & Pit Strategy', icon: CircleDot },
  { id: 'circuits', label: 'Circuits, Turns & Apex', icon: Compass },
  { id: 'drs', label: 'DRS & Active Aero', icon: Wind },
  { id: 'flags', label: 'Flags & Penalties', icon: Flag },
];

const GP_POINTS = [
  { pos: 'P1', pts: 25, label: 'Winner' },
  { pos: 'P2', pts: 18, label: '2nd Place' },
  { pos: 'P3', pts: 15, label: '3rd Place' },
  { pos: 'P4', pts: 12, label: '4th Place' },
  { pos: 'P5', pts: 10, label: '5th Place' },
  { pos: 'P6', pts: 8, label: '6th Place' },
  { pos: 'P7', pts: 6, label: '7th Place' },
  { pos: 'P8', pts: 4, label: '8th Place' },
  { pos: 'P9', pts: 2, label: '9th Place' },
  { pos: 'P10', pts: 1, label: '10th Place' },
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

export default function F1GuidePage() {
  const [activeTab, setActiveTab] = useState('basics');

  return (
    <div className="space-y-8">
      <SectionHeader
        badge="Sporting & Technical Reference"
        title="Formula 1 Guide"
        subtitle="An accessible breakdown of how Formula 1 works — from race weekend schedules and championship scoring to tyre strategy, circuit anatomy, and trackside flags."
      />

      {/* Category Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
        {GUIDE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-colors ${
                activeTab === tab.id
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

      {/* TAB 1: F1 BASICS, WEEKEND FORMAT & LAP TIMES */}
      {activeTab === 'basics' && (
        <div className="space-y-8">
          {/* What is F1 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600]">
                The Sport
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">What is Formula 1?</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Formula 1 (F1) is the highest tier of single-seater, open-wheel racing. Teams design their own cars strictly within the FIA's technical rules ("the Formula") and compete in ~24 races a year called <strong className="text-slate-900 dark:text-white">Grands Prix</strong> across five continents.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-700 dark:text-[#00F0FF]">
                22 Cars • 11 Teams
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Drivers & Constructors</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Each of the <strong className="text-slate-900 dark:text-white">11 Constructors</strong> (teams like Mercedes, Ferrari, Red Bull, McLaren, Aston Martin, Audi, Cadillac) enters <strong className="text-slate-900 dark:text-white">2 cars</strong>. Two titles are awarded every year: the <strong className="text-slate-900 dark:text-white">World Drivers' Championship (WDC)</strong> and the <strong className="text-slate-900 dark:text-white">World Constructors' Championship (WCC)</strong>, which determines team prize money.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Sunday Main Event
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">What is a Grand Prix?</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                After a single formation lap to warm tyres, cars stop on the starting grid. Five red lights illuminate one by one and go out — <strong className="text-slate-900 dark:text-white">Lights Out!</strong> Races cover the fewest laps needed to exceed <strong className="text-slate-900 dark:text-white">305 km</strong> (~190 miles, typically 50–78 laps; Monaco is 260 km) and usually last 85–105 minutes (2-hour max racing clock).
              </p>
            </div>
          </div>

          {/* Standard Weekend vs Sprint Weekend */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#E10600]" />
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                How a Grand Prix Weekend Works
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Standard Weekend */}
              <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-4 shadow-sm dark:shadow-none">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Most Rounds
                    </span>
                    <h4 className="text-base font-black text-slate-900 dark:text-white">Standard Weekend</h4>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200">
                    FP1 • FP2 • FP3 • Q • Race
                  </span>
                </div>

                <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">FRIDAY — FP1 & FP2 (60m each):</strong> Free Practice lets teams test aerodynamic upgrades, ride heights, and heavy-fuel race pace. No points or grid positions are decided here.
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SATURDAY — FP3 (60m):</strong> Final practice hour focusing on low-fuel qualifying simulation runs before cars enter <strong className="text-slate-900 dark:text-white">Parc Fermé</strong> (setup lock).
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SATURDAY — QUALIFYING (Q1, Q2, Q3):</strong> Knockout time trial setting Sunday's starting grid.
                    <ul className="mt-1.5 pl-4 list-disc space-y-1">
                      <li><strong>Q1 (18 mins):</strong> All 22 cars run. Slowest 6 eliminated → start P17–P22.</li>
                      <li><strong>Q2 (15 mins):</strong> Top 16 advance. Slowest 6 eliminated → start P11–P16.</li>
                      <li><strong>Q3 (12 mins):</strong> Top 10 fight for <strong>Pole Position (P1)</strong>.</li>
                    </ul>
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SUNDAY — THE GRAND PRIX:</strong> Full 305 km race with mandatory pit stop strategy and full championship points.
                  </div>
                </div>
              </div>

              {/* Sprint Weekend */}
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
                    <strong className="text-slate-900 dark:text-white font-mono">FRIDAY — FP1 Only (60m) + Sprint Qualifying:</strong> Teams get just <em>one</em> hour of practice before competitive <strong className="text-slate-900 dark:text-white">Sprint Qualifying (SQ1 12m, SQ2 10m, SQ3 8m)</strong> sets the grid for Saturday's Sprint.
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SATURDAY — SPRINT RACE (~100 km / ~30 mins):</strong> Flat-out mini-race with <strong className="text-slate-900 dark:text-white">no mandatory pit stops</strong>. The top 8 finishers earn bonus championship points (8 down to 1).
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SATURDAY AFTERNOON — GP QUALIFYING:</strong> Parc Fermé briefly re-opens after the Sprint so teams can refine car setups before standard Q1/Q2/Q3 Qualifying for Sunday.
                  </div>
                  <div>
                    <strong className="text-slate-900 dark:text-white font-mono">SUNDAY — THE GRAND PRIX:</strong> Full-distance championship race as normal.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Lap Times, Sectors & Fastest Lap */}
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-[#E10600]" />
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Lap Times, Sectors & Fastest Lap Explained
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-purple-500/40 bg-purple-500/[0.06] p-4 space-y-1.5">
                <span className="text-xs font-mono font-black text-purple-700 dark:text-purple-400 uppercase">
                  Purple Sector / Lap
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong>Fastest overall</strong> out of all 22 drivers in that session. Everyone on the live timing tower chases purple!
                </p>
              </div>
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/[0.06] p-4 space-y-1.5">
                <span className="text-xs font-mono font-black text-emerald-700 dark:text-emerald-400 uppercase">
                  Green Sector / Lap
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong>Personal best</strong> for that specific driver in the session, though slower than the quickest car overall.
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.06] p-4 space-y-1.5">
                <span className="text-xs font-mono font-black text-amber-700 dark:text-amber-400 uppercase">
                  Yellow Sector / Lap
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  Slower than that driver's own best sector time (often due to traffic, tyre wear, or a small mistake).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-200 dark:border-white/[0.08] text-xs">
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">What are S1 / S2 / S3?</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  Every track is split into three timing sectors (S1, S2, S3). Adding all three gives a driver's total lap time (e.g. <code className="font-mono">1:28.412</code>).
                </p>
              </div>
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">Out Lap • Push Lap • In Lap</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  <strong>Out Lap:</strong> leaving pits to warm tyres. <strong>Flying/Push Lap:</strong> full-attack timed lap. <strong>In Lap:</strong> cruising back to the garage.
                </p>
              </div>
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">What is Fastest Lap?</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  The single quickest legal lap set during Sunday's Grand Prix. If it beats every past Grand Prix lap on that layout, it becomes the official <strong>Track Lap Record</strong>.
                </p>
              </div>
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">Delta (Gap vs. Interval)</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  <strong>Gap:</strong> time behind the race leader (P1). <strong>Interval:</strong> time gap directly to the car immediately ahead on track.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: POINTS SYSTEM & TIMING ABBREVIATIONS */}
      {activeTab === 'points' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Grand Prix Points */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#E10600] font-bold">
                    Sunday Grand Prix
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Championship Points Distribution (Top 10)
                  </h3>
                </div>
                <Trophy className="w-5 h-5 text-amber-500" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {GP_POINTS.map((row, idx) => (
                  <div
                    key={row.pos}
                    className={`rounded-xl border p-3 text-center ${
                      idx === 0
                        ? 'border-amber-500/50 bg-amber-500/10'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold text-slate-600 dark:text-slate-400">{row.pos}</div>
                    <div className="text-2xl font-black font-mono text-slate-950 dark:text-white tabular-nums mt-0.5">
                      {row.pts}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">PTS</div>
                  </div>
                ))}
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
                <p>
                  <strong className="text-slate-900 dark:text-white">Both Drivers Count for Teams:</strong> A constructor earns the sum of both drivers' points in every race (maximum <strong className="text-slate-900 dark:text-white">43 pts</strong> on a standard weekend: P1 + P2 = 25 + 18).
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-white">Fastest Lap Bonus Rule:</strong> From 2019–2024, finishing Top 10 with the fastest lap awarded +1 point. Since 2025, the bonus point was removed — P1 earns 25 points cleanly.
                </p>
              </div>
            </div>

            {/* Sprint Points */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold">
                    Saturday Sprint
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Sprint Race Points (Top 8)
                  </h3>
                </div>
                <Award className="w-5 h-5 text-[#E10600]" />
              </div>

              <div className="grid grid-cols-4 gap-2.5">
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

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
                <p>
                  <strong className="text-slate-900 dark:text-white">Tie-Breakers (Countback):</strong> If two drivers end the year tied on points, whoever has more <strong className="text-slate-900 dark:text-white">1st-place wins</strong> wins the title (then most 2nds, 3rds, etc.).
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-white">Shortened Races:</strong> If a red flag stops a race permanently before 75% distance, reduced scaled points apply (provided at least 2 racing laps ran without a Safety Car).
                </p>
              </div>
            </div>
          </div>

          {/* Timing Tower Abbreviations */}
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Common Timing Screen Acronyms
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
              {[
                { code: 'DNF', name: 'Did Not Finish', desc: 'Retired early due to crash or mechanical failure.' },
                { code: 'DNS', name: 'Did Not Start', desc: 'Qualified, but failed to start when the lights went out.' },
                { code: 'DSQ', name: 'Disqualified', desc: 'Excluded post-race for a technical/fuel/weight breach.' },
                { code: 'NC', name: 'Not Classified', desc: 'Finished running, but covered less than 90% of race laps.' },
                { code: 'IN / PIT', name: 'In Pit Lane', desc: 'Car is currently in the pit lane serving a stop or penalty.' },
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
              { code: 'S', name: 'Soft (Red)', color: '#EF4444', speed: 'Fastest', life: 'Shortest (~12–22 laps)', desc: 'Softest rubber heats up instantly for qualifying flying laps and aggressive race starts, but wears out quickly.' },
              { code: 'M', name: 'Medium (Yellow)', color: '#F59E0B', speed: 'Balanced', life: 'Medium (~22–35 laps)', desc: 'Versatile all-rounder balancing strong cornering grip with solid stint longevity. Most common starting race tyre.' },
              { code: 'H', name: 'Hard (White)', color: '#94A3B8', speed: 'Steady', life: 'Longest (~32–50+ laps)', desc: 'Durable compound built for long final stints and one-stop strategies, taking a lap or two longer to warm up.' },
              { code: 'I', name: 'Intermediate (Green)', color: '#10B981', speed: 'Light Rain', life: 'Damp track', desc: 'Shallow treaded tyre dispersing ~30 litres/sec of water on a damp or drying track ("crossover" to slicks).' },
              { code: 'W', name: 'Full Wet (Blue)', color: '#3B82F6', speed: 'Heavy Rain', life: 'Standing water', desc: 'Deep grooves clearing ~85 litres/sec at 300 km/h to prevent aquaplaning in heavy downpours.' },
            ].map((tyre) => (
              <div
                key={tyre.code}
                className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 shadow-sm dark:shadow-none border-t-4 space-y-3"
                style={{ borderTopColor: tyre.color }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-9 h-9 rounded-full border-2 flex items-center justify-center font-mono font-black text-sm"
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
                  <div><span className="text-slate-500 dark:text-slate-400">Pace:</span> {tyre.speed}</div>
                  <div><span className="text-slate-500 dark:text-slate-400">Stint:</span> {tyre.life}</div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                  {tyre.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2 shadow-sm dark:shadow-none">
              <div className="text-xs font-mono font-bold uppercase text-[#E10600]">Mandatory Rule</div>
              <h4 className="text-base font-black text-slate-900 dark:text-white">Two-Compound Rule</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                In a dry Grand Prix, every driver <strong>must use at least two different slick compounds</strong> (e.g., Medium → Hard) — forcing at least one pit stop. If it rains and someone uses Intermediates or Wets, this rule no longer applies.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2 shadow-sm dark:shadow-none">
              <div className="text-xs font-mono font-bold uppercase text-cyan-700 dark:text-[#00F0FF]">Strategy Battle</div>
              <h4 className="text-base font-black text-slate-900 dark:text-white">Undercut vs. Overcut</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>Undercut:</strong> Pit <em>earlier</em> than the car ahead so fresh sticky tyres let you set a fast out-lap and jump them when they pit a lap later.<br />
                <strong>Overcut:</strong> Stay out <em>longer</em> on clean air while your rival gets stuck in slow traffic after pitting.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-2 shadow-sm dark:shadow-none">
              <div className="text-xs font-mono font-bold uppercase text-amber-700 dark:text-amber-400">Timing Luck</div>
              <h4 className="text-base font-black text-slate-900 dark:text-white">"Free" Safety Car Pit Stop</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                A normal pit stop costs ~20–24 seconds relative to cars at full racing speed. Under a <strong>Safety Car</strong> or <strong>VSC</strong>, everyone on track drives ~40% slower, cutting your net pit loss roughly in half (~10–12 seconds).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CIRCUITS, TURNS (CHICANE, APEX, HAIRPIN) & DRIVING PHYSICS */}
      {activeTab === 'circuits' && (
        <div className="space-y-8">
          {/* Interactive Corner Geometry Visual */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 shadow-sm dark:shadow-none">
            <div className="lg:col-span-6 space-y-3">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600]">
                Corner Anatomy
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Racing Line, Apex & Braking Zone
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                To carry maximum speed through a corner, drivers use the full width of the circuit: brake straight on the outside edge, turn in smoothly to kiss the <strong className="text-slate-900 dark:text-white">Apex</strong> (inner kerb midpoint), then unwind the steering to accelerate early onto the exit straight.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs font-mono">
                <div className="border-l-2 border-[#E10600] pl-3">
                  <div className="font-bold text-slate-900 dark:text-white">1. Braking Zone</div>
                  <div className="text-slate-600 dark:text-slate-400">Heavy deceleration (up to 5G) in a straight line before turning.</div>
                </div>
                <div className="border-l-2 border-amber-500 pl-3">
                  <div className="font-bold text-slate-900 dark:text-white">2. Clipping the Apex</div>
                  <div className="text-slate-600 dark:text-slate-400">Innermost point of the corner where the car comes closest to the inside kerb.</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl bg-slate-100 dark:bg-[#090D15] border border-slate-200 dark:border-white/[0.08] p-4">
              <svg viewBox="0 0 480 230" className="w-full h-auto" aria-label="Corner Apex and Chicane Diagram">
                {/* Outer corner road */}
                <path d="M 35 190 L 35 90 Q 35 30 95 30 L 245 30" fill="none" stroke="#1E293B" strokeWidth="64" strokeLinecap="round" />
                <path d="M 35 190 L 35 90 Q 35 30 95 30 L 245 30" fill="none" stroke="#334155" strokeWidth="56" strokeLinecap="round" />
                {/* Inside red/white apex kerb */}
                <path d="M 65 95 Q 65 60 100 60" fill="none" stroke="#E10600" strokeWidth="7" strokeDasharray="8 6" />
                {/* Racing line */}
                <path d="M 18 188 L 18 100 Q 25 60 88 58 Q 145 55 245 16" fill="none" stroke="#00F0FF" strokeWidth="3.5" strokeDasharray="6 4" />
                {/* Markers */}
                <circle cx="18" cy="145" r="6" fill="#E10600" />
                <text x="30" y="150" fill="#F8FAFC" fontSize="11" fontFamily="monospace" fontWeight="bold">BRAKING ZONE</text>
                <circle cx="72" cy="60" r="7" fill="#FBBF24" />
                <text x="86" y="88" fill="#FBBF24" fontSize="11" fontFamily="monospace" fontWeight="bold">APEX (Inside Kerb)</text>
                <circle cx="215" cy="18" r="6" fill="#10B981" />
                <text x="155" y="13" fill="#10B981" fontSize="11" fontFamily="monospace" fontWeight="bold">TRACK-OUT EXIT</text>

                {/* Mini Chicane Preview on right */}
                <g transform="translate(275, 25)">
                  <rect x="0" y="0" width="190" height="175" rx="12" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
                  <text x="14" y="24" fill="#94A3B8" fontSize="10" fontFamily="monospace" fontWeight="bold">CHICANE (S-BEND)</text>
                  <path d="M 22 145 L 70 145 Q 92 145 92 110 Q 92 72 120 72 L 168 72" fill="none" stroke="#475569" strokeWidth="22" strokeLinecap="round" />
                  <path d="M 22 145 L 70 145 Q 92 145 92 110 Q 92 72 120 72 L 168 72" fill="none" stroke="#FBBF24" strokeWidth="3" strokeDasharray="5 4" />
                  <text x="14" y="164" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">Left-Right slows high speed</text>
                </g>
              </svg>
            </div>
          </div>

          {/* Complete Glossary of Track & Corner Terms */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { term: 'Apex', tag: 'Corner Geometry', desc: 'The geometric innermost point of a corner. Hitting ("clipping") the apex lets you straighten the car earlier and open throttle sooner. "Double-apex" corners bend tightly twice.' },
              { term: 'Chicane', tag: 'Corner Type', desc: 'A tight sequence of quick alternating corners (e.g., right-left or left-right) added to slow cars before a dangerous bend or create an overtaking braking zone (e.g., Monza Turn 1–2).' },
              { term: 'Hairpin', tag: 'Corner Type', desc: 'A very slow ~180° U-turn corner, usually taken at 60–80 km/h after a long straight — prime overtaking spot where cars dive down the inside (e.g., Monaco Loews, Bahrain T10).' },
              { term: 'Esses / Sweepers', tag: 'Corner Type', desc: 'High-speed, flowing S-shaped curves taken at 230–280+ km/h where aerodynamic downforce and quick steering transitions shine (Suzuka S-Curves, Silverstone Maggotts–Becketts).' },
              { term: 'Kerbs & Sausage Kerbs', tag: 'Track Edge', desc: 'Red-and-white painted edge strips marking track limits. Drivers ride flat kerbs for extra width, while raised "sausage kerbs" deter cutting chicanes.' },
              { term: 'Slipstream (Tow)', tag: 'Racecraft', desc: 'Tucking closely behind the car ahead on a straight uses the hole it punches through the air, cutting wind resistance so your car accelerates faster to pass.' },
              { term: 'Clean Air vs. Dirty Air', tag: 'Aerodynamics', desc: 'Clean air (leading) gives full grip and cooler brakes/tyres. Dirty air (turbulent wake behind another car) reduces front wing downforce and causes tyres to overheat.' },
              { term: 'Downforce vs. Drag', tag: 'Car Setup', desc: 'Downforce is air pushing the car onto the tarmac for faster cornering; Drag is air resistance slowing straight-line top speed. Monza uses low downforce; Monaco uses maximum.' },
              { term: 'Street vs. Permanent Circuit', tag: 'Venues', desc: 'Permanent circuits (Silverstone, Spa, Suzuka) have wide run-off zones. Street circuits (Monaco, Baku, Singapore, Las Vegas) use closed public roads lined by unforgiving barriers.' },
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

      {/* TAB 5: DRS & 2026/2027 ACTIVE AERO */}
      {activeTab === 'drs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
            <div className="border-b border-slate-200 dark:border-white/[0.08] pb-3">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E10600]">
                Aerodynamic Passing Tools
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                DRS & Active Wing Geometry
              </h3>
            </div>

            <div className="bg-slate-100 dark:bg-[#0B0F17] p-6 rounded-xl border border-slate-200 dark:border-white/[0.08] flex flex-col items-center justify-center">
              <svg viewBox="0 0 450 200" className="w-full max-w-md">
                <path d="M 50 150 C 100 150, 350 150, 400 150" stroke="#64748B" strokeWidth="8" strokeLinecap="round" />
                <path d="M 80 150 L 120 70 L 330 70 L 370 150" fill="none" stroke="#475569" strokeWidth="4" />
                <rect x="140" y="70" width="170" height="14" rx="3" fill="#64748B" />
                <g className="animate-pulse">
                  <rect x="140" y="25" width="170" height="14" rx="3" fill="#7C4DFF" />
                  <line x1="225" y1="39" x2="225" y2="70" stroke="#7C4DFF" strokeWidth="3" strokeDasharray="3 3" />
                  <text x="235" y="55" fill="#7C4DFF" fontSize="12" fontFamily="monospace" fontWeight="bold">Wing Flap Open (+12 km/h)</text>
                </g>
                <text x="50" y="180" fill="#94A3B8" fontSize="11" fontFamily="monospace">WING ENDPLATE</text>
                <text x="320" y="180" fill="#94A3B8" fontSize="11" fontFamily="monospace">DIFFUSER EXIT</text>
              </svg>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Wings push a Formula 1 car into the asphalt through corners — but create drag (air resistance) on straights. Flattening the wing angle slashes drag instantly, adding <strong>10–15 km/h</strong> on long straights.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
              <div className="border-b border-slate-200 dark:border-white/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-[#E10600]" />
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    How Overtaking Aids Work
                  </h3>
                </div>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-white/[0.08] text-xs space-y-3">
                <div className="pt-1 space-y-1">
                  <div className="font-mono font-bold text-slate-900 dark:text-white">
                    1. Traditional DRS (2011–2025 Seasons)
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>Drag Reduction System:</strong> If a chasing driver crossed the detection line within <strong>1.000 second</strong> of the car ahead (even a lapped car), a hydraulic flap opened the rear wing through designated DRS Zones.
                  </p>
                </div>

                <div className="pt-3 space-y-1">
                  <div className="font-mono font-bold text-[#C80500] dark:text-[#00F0FF]">
                    2. 2026 / 2027 Active Aero (Corner Mode & Straight Mode)
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    Every car runs movable front and rear wing elements. In <strong>Corner Mode</strong> wings stay steep for grip; on dry designated straights every driver switches to low-drag <strong>Straight Mode</strong> automatically regardless of gap.
                  </p>
                </div>

                <div className="pt-3 space-y-1">
                  <div className="font-mono font-bold text-amber-700 dark:text-amber-400">
                    3. Overtake Mode / Electrical Override Boost
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    Instead of DRS wings alone, chasing within <strong>1.000s</strong> unlocks extra electrical battery energy deployment at higher speeds (up to 337 km/h) so the trailing car gets a genuine power edge for passing. Disabled during rain, Safety Car, or yellow flags.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: FIA RACE FLAGS, SAFETY CAR & PENALTIES */}
      {activeTab === 'flags' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { badge: 'GREEN', title: 'Green Flag', hex: '#10B981', desc: 'Track is clear. Full racing speed and overtaking allowed immediately.' },
              { badge: 'YELLOW', title: 'Single Yellow Flag', hex: '#F59E0B', desc: 'Hazard near or beside track. Slow down, prepare to change direction, no overtaking.' },
              { badge: 'DBL YELLOW', title: 'Double Yellow', hex: '#D97706', desc: 'Marshals or stranded car blocking part of track. Slow drastically and be ready to stop.' },
              { badge: 'SC / VSC', title: 'Safety Car / VSC', hex: '#EAB308', desc: 'SC bunches field behind the Mercedes/Aston Martin Safety Car. VSC enforces a slow speed delta everywhere.' },
              { badge: 'RED', title: 'Red Flag', hex: '#EF4444', desc: 'Session halted immediately due to crash or severe weather. Cars slowly return to the pit lane.' },
              { badge: 'BLUE', title: 'Blue Flag', hex: '#3B82F6', desc: 'Shown to slower/lapped cars: move aside safely to let a lapping frontrunner pass within 3 sectors.' },
              { badge: 'BLK/WHT', title: 'Black & White Flag', hex: '#475569', desc: 'Unsportsmanlike conduct or track-limits final warning — one more infraction brings a time penalty.' },
              { badge: 'BLACK', title: 'Black Flag', hex: '#0F172A', desc: 'Immediate disqualification from the session or race. Driver must return to pits.' },
            ].map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 shadow-sm dark:shadow-none border-t-4 space-y-2"
                style={{ borderTopColor: f.hex }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-mono font-black text-white"
                    style={{ backgroundColor: f.hex }}
                  >
                    {f.badge}
                  </span>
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
                { type: '5s or 10s Time Penalty', how: 'Wait stationary 5/10s before mechanics touch the car at your next pit stop, or added to your total time after the finish.', why: 'Exceeding track limits 4+ times, forcing a rival off track, false start, or leaving track and gaining an advantage.' },
                { type: 'Drive-Through Penalty', how: 'Drive down the pit lane at pit speed limit (usually 80 km/h) without stopping (~20 seconds lost).', why: 'Ignoring yellow flags, pit-lane speeding in race conditions.' },
                { type: '10-Second Stop & Go', how: 'Stop stationary in your pit box for 10 seconds with NO tyre change or work permitted on the car.', why: 'Severe safety breach, ignoring red light at pit exit.' },
                { type: 'Grid Drop Penalty', how: 'Move back 3, 5, or 10 spots (or back of the grid) on the starting grid.', why: 'Impeding a rival on a flying lap in Qualifying, or using more Engine/Gearbox parts than the seasonal limit.' },
                { type: 'Track Limits Deletion', how: 'Single qualifying/practice lap time erased if all 4 tyres cross outside the white track boundary line.', why: '4 track-limit strikes in a race equals an automatic 5-second penalty.' },
                { type: '12 Penalty Points Ban', how: 'Reaching 12 penalty points inside any rolling 12-month period triggers an automatic 1-race ban.', why: 'Cumulative on-track collisions or dangerous driving offences.' },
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
    </div>
  );
}
