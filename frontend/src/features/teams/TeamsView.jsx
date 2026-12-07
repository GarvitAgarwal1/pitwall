import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Calendar, Shield, Trophy, Users, Wrench } from 'lucide-react';
import { teamsApi } from '../../api/domainApis';
import { getTeamColor } from '../../utils/theme';
import {
  CURRENT_DRIVER_SEASONS,
  getCurrentCarImage,
  getDriverProfile,
} from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';
import Modal from '../../components/common/Modal';
import { SectionHeader } from '../../components/ui/Primitives';

/**
 * Fallback Vector Car Silhouette rendered if an external car livery fails to load.
 */
function FallbackCarSilhouette({ color = '#E10600' }) {
  return (
    <svg viewBox="0 0 420 96" className="w-full max-w-[320px] h-auto select-none" aria-hidden="true">
      <ellipse cx="210" cy="84" rx="180" ry="6" fill="rgba(0,0,0,0.3)" />
      <path d="M22 24 L56 24 L62 56 L30 56 Z" fill={color} />
      <path d="M60 56 L72 34 L145 27 L192 38 L250 48 L362 60 L372 68 L62 68 Z" fill={color} />
      <path d="M174 44 C192 26, 224 27, 238 46" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
      <path d="M352 60 L402 64 L402 72 L344 72 Z" fill={color} />
      <circle cx="88" cy="64" r="20" fill="#090B10" stroke={color} strokeWidth="2.5" />
      <circle cx="326" cy="64" r="19" fill="#090B10" stroke={color} strokeWidth="2.5" />
    </svg>
  );
}

/**
 * Current Driver Portrait with clean monogram fallback when image is unavailable (e.g. rookie debutant)
 */
function CurrentDriverPortrait({ code, number, color, name }) {
  const profile = getDriverProfile(code);
  const [imgErr, setImgErr] = useState(false);

  if (!profile?.image || imgErr) {
    return (
      <div
        className="w-14 h-14 rounded-xl flex flex-col items-center justify-center font-mono font-black text-white shrink-0 shadow-sm"
        style={{ backgroundColor: color }}
      >
        <span className="text-sm leading-none">#{number}</span>
        <span className="text-[10px] opacity-90 mt-0.5">{code}</span>
      </div>
    );
  }

  return (
    <div
      className="w-14 h-14 rounded-xl overflow-hidden border shrink-0 bg-slate-900/80"
      style={{ borderColor: `${color}80` }}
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

/**
 * Current Car Livery Renderer
 */
function CarLiveryImage({ constructorId, constructorName, color, large = false }) {
  const carUrl = getCurrentCarImage(constructorId);
  const [failed, setFailed] = useState(false);

  if (!carUrl || failed) {
    return <FallbackCarSilhouette color={color} />;
  }

  return (
    <img
      src={carUrl}
      alt={`${constructorName} Car Livery`}
      className={`${large ? 'max-h-40 sm:max-h-48' : 'max-h-24 sm:max-h-28'} w-auto object-contain select-none transition-transform duration-300 group-hover:scale-[1.03] drop-shadow-xl`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function TeamsView() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState(null);

  useEffect(() => {
    setLoading(true);
    teamsApi
      .get2027Teams()
      .then((res) => setTeams(res?.teams || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <SectionHeader
        badge="Current Grid • 11 Constructors / 22 Drivers"
        subtitle="Current Formula 1 constructors, official car liveries, driver portraits, and career seasons driven."
        title="Current Teams, Liveries & Drivers"
      />

      {loading ? (
        <div className="py-16 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          Loading current constructors & driver grid...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {teams.map((team) => {
            const liveryColor = team.color || getTeamColor(team.constructor_name);
            return (
              <button
                key={team.constructor_id}
                type="button"
                onClick={() => setSelectedTeam(team)}
                className="group relative text-left rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 transition-all hover:-translate-y-0.5 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] p-6 flex flex-col justify-between gap-5"
                style={{
                  backgroundImage: `radial-gradient(circle at 100% 0%, ${liveryColor}28 0%, transparent 56%)`,
                }}
              >
                <div
                  className="absolute top-0 left-0 right-0 h-1"
                  style={{ backgroundColor: liveryColor }}
                />

                {/* Constructor Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      <CountryFlag value={team.nationality} className="text-[11px]" />
                      <span>•</span>
                      <span>{team.chassis}</span>
                      {team.championships > 0 && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                            <Trophy className="w-3 h-3" /> {team.championships} WCC
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
                      {team.constructor_name}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {team.full_name}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-500 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white shrink-0">
                    Details <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>

                {/* Current Drivers: Portrait + Name + Seasons Driven Description */}
                <div className="space-y-3 py-3 border-y border-slate-200/80 dark:border-white/[0.08]">
                  {team.drivers?.map((drv) => {
                    const seasonInfo = CURRENT_DRIVER_SEASONS[drv.driver_code] || {
                      seasons: 'Current F1 Grid',
                      summary: drv.role || 'Active Championship Driver',
                    };
                    const fullName = `${drv.given_name} ${drv.family_name}`.trim();
                    return (
                      <div key={drv.driver_id} className="flex items-start gap-3.5">
                        <CurrentDriverPortrait
                          code={drv.driver_code}
                          number={drv.driver_number}
                          color={liveryColor}
                          name={fullName}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {fullName}
                            </div>
                            <span
                              className="font-mono text-xs font-black shrink-0"
                              style={{ color: liveryColor }}
                            >
                              #{drv.driver_number}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-[#E10600] font-semibold mt-0.5">
                            {seasonInfo.seasons}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5 line-clamp-2">
                            {seasonInfo.summary}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Current Team Car Livery */}
                <div className="flex items-end justify-between gap-4 pt-1">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0 hidden sm:block">
                    <div>
                      PU: <span className="text-slate-800 dark:text-slate-200 font-semibold">{team.power_unit}</span>
                    </div>
                    <div className="mt-0.5">
                      Principal: <span className="text-slate-800 dark:text-slate-200">{team.team_principal}</span>
                    </div>
                  </div>
                  <div className="ml-auto flex justify-end">
                    <CarLiveryImage
                      constructorId={team.constructor_id}
                      constructorName={team.constructor_name}
                      color={liveryColor}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Constructor & Driver Seasons Modal */}
      <Modal
        isOpen={Boolean(selectedTeam)}
        onClose={() => setSelectedTeam(null)}
        title={selectedTeam?.full_name || selectedTeam?.constructor_name || 'Constructor Profile'}
        icon={Shield}
        maxWidth="max-w-3xl"
      >
        {selectedTeam && (
          <div className="space-y-6">
            <div className="flex flex-col items-center py-4 border-b border-slate-200 dark:border-white/[0.08]">
              <CarLiveryImage
                constructorId={selectedTeam.constructor_id}
                constructorName={selectedTeam.constructor_name}
                color={selectedTeam.color}
                large
              />
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-3">
                {selectedTeam.chassis} • {selectedTeam.power_unit}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-mono uppercase text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Wrench className="w-3 h-3" /> Chassis & Power Unit
                </div>
                <div className="font-bold text-slate-900 dark:text-white mt-1">
                  {selectedTeam.chassis} / {selectedTeam.power_unit}
                </div>
              </div>
              <div>
                <div className="font-mono uppercase text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Users className="w-3 h-3" /> Team Principal
                </div>
                <div className="font-bold text-slate-900 dark:text-white mt-1">
                  {selectedTeam.team_principal}
                </div>
              </div>
              <div>
                <div className="font-mono uppercase text-[10px] text-slate-500 dark:text-slate-400">
                  Base & Titles
                </div>
                <div className="font-bold text-slate-900 dark:text-white mt-1">
                  {selectedTeam.base} ({selectedTeam.championships} WCC)
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-200 dark:border-white/[0.08] pt-4">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#E10600]" />
                Current Drivers & F1 Seasons Driven
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {selectedTeam.drivers?.map((drv) => {
                  const fullName = `${drv.given_name} ${drv.family_name}`.trim();
                  const seasonInfo = CURRENT_DRIVER_SEASONS[drv.driver_code] || {
                    seasons: 'Current F1 Grid',
                    summary: drv.role || 'Active Championship Driver',
                  };
                  return (
                    <div
                      key={drv.driver_id}
                      className="flex items-start gap-3.5 border-l-2 pl-3.5 py-1"
                      style={{ borderColor: selectedTeam.color }}
                    >
                      <CurrentDriverPortrait
                        code={drv.driver_code}
                        number={drv.driver_number}
                        color={selectedTeam.color}
                        name={fullName}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">
                            {fullName}
                          </span>
                          <span
                            className="font-mono text-xs font-black shrink-0"
                            style={{ color: selectedTeam.color }}
                          >
                            #{drv.driver_number} {drv.driver_code}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          <CountryFlag value={drv.nationality} className="text-[11px]" />
                          <span>•</span>
                          <span className="text-[#E10600] font-semibold">{seasonInfo.seasons}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                          {seasonInfo.summary}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
