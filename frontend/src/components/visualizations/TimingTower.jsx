import React from 'react';
import { Star } from 'lucide-react';
import { getTeamColor } from '../../utils/theme';
import { TyreBadge } from '../common/Badge';
import { formatLapTime, formatDelta } from '../../utils/formatters';

/**
 * Shared TimingTower Component
 * Supports dual themes, customizable visible columns, and favorite driver pinning.
 */
export default function TimingTower({
  timingData = [],
  selectedDriverNumber = null,
  onSelectDriver,
  sessionBestLap = null,
  visibleColumns = {
    gap: true,
    interval: true,
    tyre: true,
    lastLap: true,
    bestLap: true,
    sectors: true,
    pit: true,
  },
  favoriteDriver = 'ANT',
}) {
  if (!timingData || !timingData.length) {
    return (
      <div className="h-64 flex flex-col items-center justify-center p-6 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl text-center">
        <p className="font-mono text-sm text-slate-500 dark:text-[#64748B]">
          No live timing leaderboard data available.
        </p>
      </div>
    );
  }

  const sortedDrivers = timingData
    .slice()
    .sort((a, b) => (Number(a.position) || 99) - (Number(b.position) || 99));

  const validBestLaps = sortedDrivers
    .map((d) => d.best_lap_time)
    .filter((t) => typeof t === 'number' && t > 0);
  const overallBestLap = sessionBestLap || (validBestLaps.length ? Math.min(...validBestLaps) : null);

  return (
    <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl overflow-hidden shadow-sm dark:shadow-2xl transition-colors">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse font-mono text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-[#151922] text-slate-500 dark:text-[#64748B] border-b border-slate-200 dark:border-[#2A3245] text-[11px] uppercase tracking-wider select-none">
              <th className="py-2.5 px-2.5 w-10 text-center">POS</th>
              <th className="py-2.5 px-1.5 w-8 text-center">NO</th>
              <th className="py-2.5 px-2.5 min-w-[110px]">DRIVER</th>
              {visibleColumns.gap !== false && <th className="py-2.5 px-2.5 text-right">GAP</th>}
              {visibleColumns.interval !== false && <th className="py-2.5 px-2.5 text-right hidden sm:table-cell">INT</th>}
              {visibleColumns.tyre !== false && <th className="py-2.5 px-2 text-center">TYRE</th>}
              {visibleColumns.lastLap !== false && <th className="py-2.5 px-2.5 text-right">LAST LAP</th>}
              {visibleColumns.bestLap !== false && <th className="py-2.5 px-2.5 text-right hidden md:table-cell">BEST LAP</th>}
              {visibleColumns.sectors !== false && <th className="py-2.5 px-2.5 text-center hidden lg:table-cell">SECTORS</th>}
              {visibleColumns.pit !== false && <th className="py-2.5 px-2 text-center w-12 hidden xs:table-cell">PIT</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#2A3245]/50">
            {sortedDrivers.map((driver) => {
              const rawColour = driver.team_colour ? `#${String(driver.team_colour).replace('#', '')}` : null;
              const teamColor = rawColour && rawColour !== '#FFFFFF' ? rawColour : getTeamColor(driver.team_name);
              const isSelected = selectedDriverNumber === driver.driver_number;
              const isPinned = favoriteDriver && driver.driver_code === favoriteDriver;
              const isOverallBest = overallBestLap && driver.best_lap_time === overallBestLap;

              return (
                <tr
                  key={driver.driver_number}
                  onClick={() => onSelectDriver && onSelectDriver(driver)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-red-50/70 dark:bg-[#1E2638]'
                      : isPinned
                      ? 'bg-sky-50/50 dark:bg-[#15202E]'
                      : 'hover:bg-slate-50 dark:hover:bg-[#1C2230]/70'
                  }`}
                >
                  <td className="py-2 px-2.5 text-center font-black tabular-nums text-slate-900 dark:text-white">
                    {driver.position}
                  </td>
                  <td className="py-2 px-1.5 text-center text-slate-500 dark:text-[#94A3B8] tabular-nums">
                    {driver.driver_number}
                  </td>
                  <td className="py-2 px-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-1 h-5 rounded-full shrink-0" style={{ backgroundColor: teamColor }} />
                      <span className="font-bold text-slate-900 dark:text-white">{driver.driver_code}</span>
                      {isPinned && <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />}
                      {driver.in_pit && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black text-[9px] font-black">
                          IN PIT
                        </span>
                      )}
                    </div>
                  </td>

                  {visibleColumns.gap !== false && (
                    <td className="py-2 px-2.5 text-right tabular-nums text-slate-800 dark:text-slate-200 font-semibold">
                      {driver.gap_to_leader === 'LEADER' ? (
                        <span className="text-[#E10600] font-black">LEADER</span>
                      ) : (
                        formatDelta(driver.gap_to_leader)
                      )}
                    </td>
                  )}

                  {visibleColumns.interval !== false && (
                    <td className="py-2 px-2.5 text-right tabular-nums text-slate-500 dark:text-[#94A3B8] hidden sm:table-cell">
                      {formatDelta(driver.interval)}
                    </td>
                  )}

                  {visibleColumns.tyre !== false && (
                    <td className="py-2 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <TyreBadge compound={driver.tyre_compound} age={driver.tyre_age} />
                      </div>
                    </td>
                  )}

                  {visibleColumns.lastLap !== false && (
                    <td className="py-2 px-2.5 text-right tabular-nums text-slate-800 dark:text-slate-200">
                      {formatLapTime(driver.last_lap_time)}
                    </td>
                  )}

                  {visibleColumns.bestLap !== false && (
                    <td
                      className={`py-2 px-2.5 text-right tabular-nums hidden md:table-cell font-bold ${
                        isOverallBest ? 'text-purple-500 dark:text-purple-400' : 'text-slate-500 dark:text-[#94A3B8]'
                      }`}
                    >
                      {formatLapTime(driver.best_lap_time)}
                    </td>
                  )}

                  {visibleColumns.sectors !== false && (
                    <td className="py-2 px-2.5 text-center hidden lg:table-cell">
                      <div className="inline-flex items-center gap-1 text-[10px] tabular-nums">
                        <span className="px-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          {driver.sector_1?.toFixed(1) ?? '--'}
                        </span>
                        <span className="px-1 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400">
                          {driver.sector_2?.toFixed(1) ?? '--'}
                        </span>
                        <span className="px-1 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400">
                          {driver.sector_3?.toFixed(1) ?? '--'}
                        </span>
                      </div>
                    </td>
                  )}

                  {visibleColumns.pit !== false && (
                    <td className="py-2 px-2 text-center tabular-nums text-slate-500 dark:text-[#94A3B8] hidden xs:table-cell">
                      {driver.pit_stop_count ?? 0}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
