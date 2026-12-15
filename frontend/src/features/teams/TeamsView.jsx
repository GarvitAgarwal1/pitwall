import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Trophy } from 'lucide-react';
import { teamsApi } from '../../api/domainApis';
import { CONSTRUCTORS_LIST } from '../../data/constructorsCareerFallback';
import { usePreferences } from '../../store/preferences';
import { getAccessibleAccentColor, getTeamColor } from '../../utils/theme';
import {
  CURRENT_DRIVER_SEASONS,
  getCurrentCarImage,
  getDriverProfile,
} from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';
import { SectionHeader } from '../../components/ui/Primitives';

function FallbackCarSilhouette({ color = '#E10600' }) {
  return (
    <svg viewBox="0 0 420 96" className="w-full max-w-[320px] h-auto select-none" aria-hidden="true">
      <ellipse cx="210" cy="84" rx="180" ry="6" fill="rgba(0,0,0,0.22)" />
      <path d="M22 24 L56 24 L62 56 L30 56 Z" fill={color} />
      <path d="M60 56 L72 34 L145 27 L192 38 L250 48 L362 60 L372 68 L62 68 Z" fill={color} />
      <path d="M174 44 C192 26, 224 27, 238 46" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
      <path d="M352 60 L402 64 L402 72 L344 72 Z" fill={color} />
      <circle cx="88" cy="64" r="20" fill="#090B10" stroke={color} strokeWidth="2.5" />
      <circle cx="326" cy="64" r="19" fill="#090B10" stroke={color} strokeWidth="2.5" />
    </svg>
  );
}

function CurrentDriverPortrait({ code, number, color, accessibleColor, name }) {
  const profile = getDriverProfile(code);
  const [imgErr, setImgErr] = useState(false);

  if (!profile?.image || imgErr) {
    return (
      <div
        className="w-14 h-14 rounded-xl flex flex-col items-center justify-center font-mono font-black text-white shrink-0 shadow-sm"
        style={{ backgroundColor: accessibleColor }}
      >
        <span className="text-sm leading-none">#{number}</span>
        <span className="text-[10px] opacity-90 mt-0.5">{code}</span>
      </div>
    );
  }

  return (
    <div
      className="w-14 h-14 rounded-xl overflow-hidden border shrink-0 bg-slate-100 dark:bg-slate-900/80"
      style={{ borderColor: `${color}90` }}
    >
      <img
        src={profile.image}
        alt={name}
        className="w-full h-full object-cover object-top"
        loading="lazy"
        onError={() => setImgErr(true)}
      />
    </div>
  );
}

function CarLiveryImage({ constructorId, constructorName, color, large = false }) {
  const carUrl = getCurrentCarImage(constructorId);
  const [failed, setFailed] = useState(false);

  if (!carUrl || failed) {
    return <FallbackCarSilhouette color={color} />;
  }

  return (
    <img
      src={carUrl}
      alt={`${constructorName} 2026 car livery`}
      className={`${large ? 'h-28 sm:h-36 max-w-full' : 'h-12 sm:h-[52px] max-w-full'} w-auto object-contain select-none drop-shadow-md dark:drop-shadow-xl`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function TeamsView({ onSelectTeam }) {
  const { theme } = usePreferences();
  const isLight = theme === 'light';
  const [teams, setTeams] = useState(CONSTRUCTORS_LIST);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    teamsApi
      .get2027Teams()
      .then((res) => {
        if (active && res?.teams?.length > 0) {
          setTeams(res.teams);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8">
      <SectionHeader
        badge="2027 Formula 1 Entry List"
        subtitle="All 11 constructors and 22 race drivers contesting the 2027 Formula 1 World Championship."
        title="Teams & Drivers"
      />

      {loading ? (
        <div className="py-16 text-center text-sm font-mono text-slate-600 dark:text-slate-400">
          Loading current constructors & driver grid...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {teams.map((team) => {
            const liveryColor = team.color || getTeamColor(team.constructor_name);
            const inkColor = getAccessibleAccentColor(liveryColor, isLight);
            return (
              <button
                key={team.constructor_id}
                type="button"
                onClick={() => onSelectTeam && onSelectTeam(team.constructor_id)}
                className="group relative text-left rounded-2xl overflow-hidden border border-slate-300 dark:border-white/10 shadow-sm hover:shadow-md dark:shadow-none transition-colors hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] p-6 flex flex-col justify-between gap-5"
                style={{
                  backgroundImage: isLight
                    ? `radial-gradient(circle at 100% 0%, ${liveryColor}16 0%, transparent 56%)`
                    : `radial-gradient(circle at 100% 0%, ${liveryColor}26 0%, transparent 56%)`,
                }}
              >
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ backgroundColor: liveryColor }}
                />

                {/* Constructor Header */}
                <div className="flex items-start justify-between gap-4 pt-1">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">
                      <CountryFlag value={team.nationality} className="text-[11px]" />
                      {team.championships > 0 && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-bold">
                            <Trophy className="w-3 h-3" /> {team.championships} WCC
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
                      {team.constructor_name}
                    </h2>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 font-medium">
                      {team.full_name}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-600 dark:text-slate-300 group-hover:text-slate-950 dark:group-hover:text-white shrink-0">
                    Career <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>

                {/* Current Drivers: Portrait + Name + Debuted + Summary */}
                <div className="space-y-3.5 py-3.5 border-y border-slate-200 dark:border-white/[0.08]">
                  {team.drivers?.map((drv) => {
                    const seasonInfo = CURRENT_DRIVER_SEASONS[drv.driver_code] || {
                      debuted: 2026,
                      summary: drv.role || 'Active Championship Driver',
                    };
                    const fullName = `${drv.given_name} ${drv.family_name}`.trim();
                    return (
                      <div key={drv.driver_id} className="flex items-start gap-3.5">
                        <CurrentDriverPortrait
                          code={drv.driver_code}
                          number={drv.driver_number}
                          color={liveryColor}
                          accessibleColor={inkColor}
                          name={fullName}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {fullName}
                            </div>
                            <span
                              className="font-mono text-xs font-black shrink-0"
                              style={{ color: inkColor }}
                            >
                              #{drv.driver_number}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-[#C80500] dark:text-[#FF453A] font-bold mt-0.5">
                            Debuted {seasonInfo.debuted}
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed mt-0.5">
                            {seasonInfo.summary}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Team Metadata & Car Livery */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
                  <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 space-y-0.5 min-w-0 flex-1">
                    <div>
                      {team.leadership_status === 'appointment_pending' ? '2026 team principal: ' : 'Chief: '}
                      <span className="text-slate-900 dark:text-slate-100 font-bold">{team.team_principal}</span>
                      {team.leadership_status === 'appointment_pending' && <span className="block">2027 appointment pending</span>}
                    </div>
                    <div className="truncate">
                      Power Unit: <span className="text-slate-900 dark:text-slate-200 font-semibold">{team.power_unit}</span>
                    </div>
                    <div className="truncate">
                      Base: <span className="text-slate-800 dark:text-slate-300">{team.base}</span>
                    </div>
                  </div>
                  <div className="w-full sm:w-[252px] shrink-0 flex flex-col items-center sm:items-end rounded-xl px-1.5 py-1.5 bg-slate-100/80 dark:bg-transparent">
                    <CarLiveryImage
                      constructorId={team.constructor_id}
                      constructorName={team.constructor_name}
                      color={inkColor}
                    />
                    {getCurrentCarImage(team.constructor_id) && <span className="text-[10px] text-slate-600 dark:text-slate-400">2026 livery reference</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
