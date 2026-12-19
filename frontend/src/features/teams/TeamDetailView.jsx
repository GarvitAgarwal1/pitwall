import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Camera,
  Flag,
  History,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import useCurrentTeams from '../../hooks/useCurrentTeams';
import { teamsApi } from '../../api/domainApis';
import {
  CONSTRUCTORS_CAREER_ARCHIVE,
} from '../../data/constructorsCareerFallback';
import { usePreferences } from '../../store/preferences';

const TEAM_ID_ALIASES = {
  'red-bull': 'red_bull',
  redbull: 'red_bull',
  'aston-martin': 'aston_martin',
  astonmartin: 'aston_martin',
  'racing-bulls': 'rb',
  racing_bulls: 'rb',
  racingbulls: 'rb',
  vcarb: 'rb',
  sauber: 'audi',
  'kick-sauber': 'audi',
  kick_sauber: 'audi',
  'haas-f1': 'haas',
  'mercedes-amg': 'mercedes',
};

function normalizeTeamId(rawId) {
  const cleaned = String(rawId || '')
    .trim()
    .toLowerCase();
  return TEAM_ID_ALIASES[cleaned] || cleaned;
}

function getFallbackCareer(rawId) {
  const canonical = normalizeTeamId(rawId);
  return CONSTRUCTORS_CAREER_ARCHIVE[canonical] || null;
}
import { getAccessibleAccentColor, getContrastTextColor, getTeamColor } from '../../utils/theme';
import {
  CURRENT_DRIVER_SEASONS,
  getCurrentCarImage,
  getDriverProfile,
} from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';

function PhotoCard({ photo }) {
  const [hidden, setHidden] = useState(false);
  if (!photo?.url || hidden) return null;

  return (
    <figure className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] overflow-hidden shadow-sm dark:shadow-none flex flex-col">
      <div className="relative h-48 bg-slate-100 dark:bg-[#090D16] overflow-hidden">
        <img
          src={photo.url}
          alt={photo.caption}
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setHidden(true)}
        />
        {photo.year && (
          <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-mono font-bold backdrop-blur-xs">
            {photo.year}
          </span>
        )}
      </div>
      <figcaption className="p-3.5 text-xs font-medium text-slate-700 dark:text-slate-300 leading-snug">
        {photo.caption}
      </figcaption>
    </figure>
  );
}

function DriverPortrait({ code, number, color, accessibleColor, name }) {
  const profile = getDriverProfile(code);
  const [imgErr, setImgErr] = useState(false);

  if (!profile?.image || imgErr) {
    return (
      <div
        className="w-16 h-16 rounded-xl flex flex-col items-center justify-center font-mono font-black text-white shrink-0"
        style={{ backgroundColor: accessibleColor, color: getContrastTextColor(accessibleColor) }}
      >
        <span className="text-sm leading-none">#{number}</span>
        <span className="text-[10px] opacity-90 mt-0.5">{code}</span>
      </div>
    );
  }

  return (
    <div
      className="w-16 h-16 rounded-xl overflow-hidden border shrink-0 bg-slate-100 dark:bg-slate-900"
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

export default function TeamDetailView({ teamId, onBack, onSelectTeam }) {
  const { theme } = usePreferences();
  const isLight = theme === 'light';
  const canonicalId = normalizeTeamId(teamId);
  const initialFallback = getFallbackCareer(teamId);
  const [career, setCareer] = useState(initialFallback);
  const allTeams = useCurrentTeams();
  const [loading, setLoading] = useState(!initialFallback);
  const [error, setError] = useState(null);
  const [carImgErr, setCarImgErr] = useState(false);

  useEffect(() => {
    let active = true;
    const fallbackCareer = getFallbackCareer(teamId);
    setCareer(fallbackCareer);
    setLoading(!fallbackCareer);
    setError(null);
    setCarImgErr(false);

    teamsApi.getTeamCareer(canonicalId)
      .catch(() => null)
      .then((cRes) => {
        if (!active) return;
        if (cRes && (cRes.constructor_id || cRes.constructor_name)) {
          setCareer(fallbackCareer ? { ...fallbackCareer, ...cRes } : cRes);
        } else if (!fallbackCareer) {
          setError('Constructor profile not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [teamId, canonicalId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-mono font-bold text-slate-600 dark:text-slate-300 hover:text-[#E10600]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Teams & Drivers
        </button>
        <div className="py-20 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          Loading constructor career archive...
        </div>
      </div>
    );
  }

  if (error || !career) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-mono font-bold text-slate-600 dark:text-slate-300 hover:text-[#E10600]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Teams & Drivers
        </button>
        <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-8 text-center text-sm font-mono text-slate-600 dark:text-slate-300">
          {error || 'Unable to load constructor details.'}
        </div>
      </div>
    );
  }

  const liveryColor = career.color || getTeamColor(career.constructor_name);
  const accentInk = getAccessibleAccentColor(liveryColor, isLight);
  const carUrl = getCurrentCarImage(career.constructor_id);
  const stats = career.career_stats || {};

  return (
    <div className="space-y-8">
      {/* Top Bar: Back Button & Quick Constructor Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D111A] text-xs font-mono font-bold text-slate-800 dark:text-white hover:border-[#E10600]/60 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#E10600]" />
          <span>All Teams</span>
        </button>

        {allTeams.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
            {allTeams.map((t) => {
              const isCurr = t.constructor_id === career.constructor_id;
              return (
                <button
                  key={t.constructor_id}
                  type="button"
                  onClick={() => onSelectTeam && onSelectTeam(t.constructor_id)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors ${
                    isCurr
                      ? 'bg-[#E10600] text-white border-[#E10600]'
                      : 'bg-white dark:bg-[#0D111A] text-slate-600 dark:text-slate-300 border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25'
                  }`}
                >
                  {t.constructor_name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Hero Constructor Header + Current Car Livery */}
      <section
        className="relative overflow-hidden rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 sm:p-8 shadow-sm dark:shadow-none"
        style={{
          backgroundImage: isLight
            ? `radial-gradient(circle at 95% 15%, ${liveryColor}18 0%, transparent 55%)`
            : `radial-gradient(circle at 95% 15%, ${liveryColor}26 0%, transparent 55%)`,
        }}
      >
        <div
          className="absolute top-0 left-0 right-0 h-1.5"
          style={{ backgroundColor: liveryColor }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-1">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-slate-600 dark:text-slate-400">
              <CountryFlag value={career.nationality} />
              {career.founded_year && (
                <>
                  <span>•</span>
                  <span>Est. {career.founded_year}</span>
                </>
              )}
              {career.first_entry && (
                <>
                  <span>•</span>
                  <span>First Entry: {career.first_entry}</span>
                </>
              )}
            </div>

            <div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                {career.constructor_name}
              </h1>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mt-1">
                {career.full_name}
              </p>
            </div>

            {career.career_summary && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {career.career_summary}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-white/[0.08] text-xs font-mono">
              <div>
                <span className="text-[10px] uppercase text-slate-500 dark:text-slate-400 block">
                  {career.head_of_f1 ? 'Head of F1' : career.leadership_status === 'appointment_pending' ? '2026 team principal' : 'Team principal'}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{career.head_of_f1 || career.team_principal}</span>
                {career.racing_director && <span className="block">Racing director: {career.racing_director}</span>}
                {career.leadership_status === 'appointment_pending' && <span className="block text-slate-600 dark:text-slate-400">2027 appointment pending</span>}
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-500 dark:text-slate-400 block">
                  Power Unit
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{career.power_unit}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-500 dark:text-slate-400 block">
                  Headquarters
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{career.base}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-xl bg-slate-100/80 dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.08] p-5">
            {carUrl && !carImgErr ? (
              <img
                src={carUrl}
                alt={`${career.constructor_name} 2026 car livery`}
                className="max-h-36 sm:max-h-44 w-auto object-contain drop-shadow-md dark:drop-shadow-xl"
                onError={() => setCarImgErr(true)}
              />
            ) : (
              <Shield className="w-12 h-12 text-slate-400" />
            )}
            {carUrl && !carImgErr && <p className="text-xs text-slate-600 dark:text-slate-400">2026 livery reference</p>}
            {career.lineage && (
              <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 text-center mt-4 leading-relaxed">
                {career.lineage}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* All-Time Career KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Grand Prix Wins', value: stats.wins ?? 'Unavailable' },
          { label: 'Pole Positions', value: stats.poles ?? 'Unavailable' },
          { label: 'Podiums', value: stats.podiums ?? 'Unavailable' },
          { label: 'GP Starts', value: stats.starts ?? 'Unavailable' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-4 shadow-sm dark:shadow-none"
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums mt-1 text-slate-950 dark:text-white">
              {kpi.value}
            </div>
          </div>
        ))}
      </section>

      {/* Current Race Drivers */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#E10600]" />
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Current Driver Lineup
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {career.drivers?.map((drv) => {
            const fullName = `${drv.given_name} ${drv.family_name}`.trim();
            const seasonInfo = CURRENT_DRIVER_SEASONS[drv.driver_code] || {
              debuted: null,
              summary: drv.role || 'Active Championship Driver',
            };
            return (
              <div
                key={drv.driver_id}
                className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 flex items-start gap-4 shadow-sm dark:shadow-none"
              >
                <DriverPortrait
                  code={drv.driver_code}
                  number={drv.driver_number}
                  color={liveryColor}
                  accessibleColor={accentInk}
                  name={fullName}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-black text-base text-slate-900 dark:text-white break-words">
                      {fullName}
                    </h3>
                    <span className="font-mono text-sm font-black shrink-0" style={{ color: accentInk }}>
                      #{drv.driver_number} {drv.driver_code}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    <CountryFlag value={drv.nationality} className="text-[11px]" />
                    <span>•</span>
                    <span className="text-[#C80500] dark:text-[#FF453A] font-bold">
                      {seasonInfo.debuted ? `Debuted ${seasonInfo.debuted}` : 'Debut unavailable'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    {seasonInfo.summary}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* World Championships & Winning Drivers */}
      {(career.wcc_years?.length > 0 || career.wdc_champions?.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Constructors' Championship Years */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Constructors' Titles ({career.wcc_years?.length || 0})
                </h2>
              </div>
            </div>
            {career.wcc_years?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {career.wcc_years.map((yr) => (
                  <span
                    key={yr}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35 font-mono text-xs font-black tabular-nums"
                  >
                    {yr}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                No Constructors' World Championship under this constructor banner yet.
              </p>
            )}
          </div>

          {/* World Drivers' Champions */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-3">
              <Award className="w-4 h-4 text-[#E10600]" />
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                World Drivers' Champions ({career.wdc_champions?.length || 0})
              </h2>
            </div>

            {career.wdc_champions?.length > 0 ? (
              <div className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs">
                {career.wdc_champions.map((c) => (
                  <div
                    key={`${c.year}-${c.driver}`}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono font-black text-amber-700 dark:text-amber-400 w-10 shrink-0 tabular-nums">
                        {c.year}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white truncate">
                        {c.driver}
                      </span>
                    </div>
                    <span className="font-mono text-slate-600 dark:text-slate-400 shrink-0">
                      {c.chassis}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Still chasing a first Drivers' Championship.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Historical Car Photo Gallery */}
      {career.photos?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#E10600]" />
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              Historical Gallery & Iconic Chassis
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {career.photos.map((p, idx) => (
              <PhotoCard key={`${p.year}-${idx}`} photo={p} />
            ))}
          </div>
        </section>
      )}

      {/* Era Timeline */}
      {career.milestones?.length > 0 && (
        <section className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-5 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#E10600]" />
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              F1 Career History & Eras
            </h2>
          </div>

          <div className="space-y-5 border-l-2 border-slate-200 dark:border-white/15 pl-5 ml-2">
            {career.milestones.map((m) => (
              <div key={m.era} className="relative space-y-1">
                <span
                  className="absolute -left-[27px] top-1 w-3 h-3 rounded-full border-2 border-white dark:border-[#0D111A]"
                  style={{ backgroundColor: accentInk }}
                />
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#C80500] dark:text-[#00F0FF]">
                  {m.era}
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {m.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {m.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Notable Drivers */}
      {career.notable_drivers?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-[#E10600]" />
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              Legends & Notable Drivers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {career.notable_drivers.map((d) => (
              <div
                key={`${d.name}-${d.years}`}
                className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-4 space-y-1.5 shadow-sm dark:shadow-none"
              >
                <div className="font-bold text-sm text-slate-900 dark:text-white">{d.name}</div>
                <div className="text-[11px] font-mono font-semibold text-[#C80500] dark:text-[#FF453A]">
                  {d.years}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5">
                  {d.note}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Complete Constructor Driver Roster (from Jolpica-F1) */}
      {career.all_time_drivers?.length > 0 && (
        <section className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-6 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              Historical drivers ({career.all_time_drivers.length} listed)
            </h2>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Source: Jolpica-F1 Archive
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {career.all_time_drivers.map((drv) => (
              <span
                key={drv.driver_id || drv.name}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                <span>{drv.name}</span>
                {drv.code && (
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    {drv.code}
                  </span>
                )}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
