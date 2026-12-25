/**
 * PitWall Formula 1 Theme & Color Utilities
 * Authentic dark racing aesthetic, constructor livery colors, Pirelli tyre codes, and telemetry trace palettes.
 */

// Pitwall's independent paint colour is also used when no team is selected.
export const PITWALL_COLOR = '#8052FF';

export const TEAM_COLORS = {
  // Livery-inspired accents for the current grid
  redbull: '#2446AC',
  ferrari: '#E8002D',
  mercedes: '#27F4D2',
  mclaren: '#FF8000',
  astonmartin: '#009575',
  alpine: '#FF82C5',
  williams: '#279DFA',
  rb: '#657FFF',
  sauber: '#F54122',
  audi: '#F54122',
  cadillac: '#F2F2F2',
  haas: '#C6CED6',

  // Historical Constructors
  lotus: '#1B4D3E',
  brabham: '#1E3A8A',
  benetton: '#00A8E8',
  tyrrell: '#1D4ED8',
  brawn: '#CEFF00',
  renault: '#FACC15',

  // Fallbacks
  default: '#64748B',
};

// Aliases and slug mappings for team identifiers
const TEAM_ALIASES = {
  'red bull': TEAM_COLORS.redbull,
  'red bull racing': TEAM_COLORS.redbull,
  'red_bull': TEAM_COLORS.redbull,
  'redbull': TEAM_COLORS.redbull,
  'rbr': TEAM_COLORS.redbull,

  'ferrari': TEAM_COLORS.ferrari,
  'scuderia ferrari': TEAM_COLORS.ferrari,
  'scuderia ferrari hp': TEAM_COLORS.ferrari,

  'mercedes': TEAM_COLORS.mercedes,
  'mercedes-amg': TEAM_COLORS.mercedes,
  'mercedes amg': TEAM_COLORS.mercedes,
  'mercedes-amg petronas': TEAM_COLORS.mercedes,

  'mclaren': TEAM_COLORS.mclaren,
  'mclaren f1 team': TEAM_COLORS.mclaren,
  'mclaren mastercard f1 team': TEAM_COLORS.mclaren,

  'aston martin': TEAM_COLORS.astonmartin,
  'aston_martin': TEAM_COLORS.astonmartin,
  'astonmartin': TEAM_COLORS.astonmartin,

  'alpine': TEAM_COLORS.alpine,
  'alpine f1 team': TEAM_COLORS.alpine,
  'bwt alpine formula one team': TEAM_COLORS.alpine,

  'williams': TEAM_COLORS.williams,
  'williams racing': TEAM_COLORS.williams,
  'atlassian williams f1 team': TEAM_COLORS.williams,

  'rb': TEAM_COLORS.rb,
  'rb f1 team': TEAM_COLORS.rb,
  'racing bulls': TEAM_COLORS.rb,
  'rb (racing bulls)': TEAM_COLORS.rb,
  'alphatauri': TEAM_COLORS.rb,
  'visa cash app rb': TEAM_COLORS.rb,
  'visa cash app racing bulls formula one team': TEAM_COLORS.rb,

  'sauber': TEAM_COLORS.audi,
  'kick sauber': TEAM_COLORS.audi,
  'audi': TEAM_COLORS.audi,
  'audi f1 team': TEAM_COLORS.audi,
  'audi revolut f1 team': TEAM_COLORS.audi,

  'cadillac': TEAM_COLORS.cadillac,
  'cadillac f1 team': TEAM_COLORS.cadillac,
  'cadillac formula 1 team': TEAM_COLORS.cadillac,

  'haas': TEAM_COLORS.haas,
  'haas f1 team': TEAM_COLORS.haas,
  'moneygram haas f1 team': TEAM_COLORS.haas,
  'tgr haas f1 team': TEAM_COLORS.haas,

  'team lotus': TEAM_COLORS.lotus,
  'lotus': TEAM_COLORS.lotus,
  'brabham': TEAM_COLORS.brabham,
  'benetton': TEAM_COLORS.benetton,
  'tyrrell': TEAM_COLORS.tyrrell,
  'brawn gp': TEAM_COLORS.brawn,
  'renault': TEAM_COLORS.renault,
};

/**
 * Returns hex color string for a given constructor or team name
 * @param {string} identifier - Team name, slug, or constructor ID
 * @returns {string} Hex color code
 */
export function getTeamColor(identifier) {
  if (!identifier) return TEAM_COLORS.default;
  const key = String(identifier).trim().toLowerCase();
  return TEAM_ALIASES[key] || TEAM_COLORS[key] || TEAM_ALIASES[key.replaceAll('_', ' ')] || TEAM_COLORS.default;
}

// Pair each primary paint with the contrasting trim seen on the car.
const trim = {
  redbull: '#FFCC00', ferrari: '#FFFFFF', mercedes: '#AAB5BF', mclaren: '#151619',
  astonmartin: '#CEFF00', alpine: '#0153CD', williams: '#082556', rb: '#F8FBFF',
  audi: '#BFC3C6', cadillac: '#101114', haas: '#DC1535',
};
export function teamSwatch(id) {
  if (!id) return PITWALL_COLOR;
  const paint = getTeamColor(id);
  const key = Object.keys(trim).find(name => TEAM_COLORS[name] === paint);
  if (!key) return paint;
  const split = key === 'cadillac' ? '50%' : '65%';
  return 'linear-gradient(115deg,' + paint + ' ' + split + ',' + trim[key] + ' ' + split + ')';
}

// Keep raw livery colours for car artwork. Derive text colours against the
// raised surface, which has less contrast than the main page background.
export function getAccessibleAccentColor(color, isLight = false) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return isLight ? '#374151' : '#CBD5E1';
  const original = rgb(color);
  const surface = rgb(isLight ? '#E3E8EF' : '#303542');
  const target = isLight ? 0 : 255;
  for (let i = 0; i <= 40; i++) {
    const adjusted = original.map(c => Math.round(c + (target - c) * i / 40));
    if (contrast(adjusted, surface) >= 4.5) {
      return '#' + adjusted.map(c => c.toString(16).padStart(2, '0')).join('');
    }
  }
  return isLight ? '#000000' : '#ffffff';
}

export function supporterPalette(teamId, theme) {
  const light = theme === 'light';
  const livery = teamId ? getTeamColor(teamId) : PITWALL_COLOR;
  const ink = light && livery === TEAM_COLORS.cadillac ? trim.cadillac : getAccessibleAccentColor(livery, light);
  const fill = teamId || light ? ink : '#B19AFF';
  return { livery, ink, fill, onFill: getContrastTextColor(fill) };
}

function rgb(hexColor) {
  return hexColor.slice(1).match(/../g).map((channel) => parseInt(channel, 16));
}

function luminance(channels) {
  const [red, green, blue] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function getContrastTextColor(hexColor) {
  return luminance(rgb(hexColor)) > 0.179 ? '#000000' : '#FFFFFF';
}

export function getComparisonColors(firstColor, secondColor, isLight) {
  // Both surfaces are slightly more demanding than the actual chart or highlighted cell.
  const surface = rgb(isLight ? '#DCE1E9' : '#384152');
  const target = isLight ? 0 : 255;
  const readable = (color) => {
    const original = rgb(getAccessibleAccentColor(color, isLight));
    for (let step = 0; step <= 20; step += 1) {
      const adjusted = original.map((channel) => Math.round(channel + (target - channel) * (step / 20)));
      if (contrast(adjusted, surface) >= 4.5) {
        return `#${adjusted.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
      }
    }
    return isLight ? '#000000' : '#FFFFFF';
  };

  const first = readable(firstColor);
  const second = readable(secondColor);
  const firstRgb = rgb(first);
  const distance = (color) => Math.hypot(...rgb(color).map((channel, index) => channel - firstRgb[index]));
  if (distance(second) >= 65) return [first, second];
  const alternatives = ['#F59E0B', '#2563EB', '#C026D3'].map(readable);
  return [first, alternatives.sort((a, b) => distance(b) - distance(a))[0]];
}

export const TYRE_COMPOUNDS = {
  SOFT: {
    code: 'S',
    name: 'Soft',
    hex: '#EF4444',
    bgClass: 'bg-red-500/20',
    borderClass: 'border-red-500',
    textClass: 'text-red-400',
  },
  MEDIUM: {
    code: 'M',
    name: 'Medium',
    hex: '#F59E0B',
    bgClass: 'bg-amber-500/20',
    borderClass: 'border-amber-500',
    textClass: 'text-amber-400',
  },
  HARD: {
    code: 'H',
    name: 'Hard',
    hex: '#F8FAFC',
    bgClass: 'bg-slate-200/20',
    borderClass: 'border-slate-200',
    textClass: 'text-slate-100',
  },
  INTERMEDIATE: {
    code: 'I',
    name: 'Intermediate',
    hex: '#10B981',
    bgClass: 'bg-emerald-500/20',
    borderClass: 'border-emerald-500',
    textClass: 'text-emerald-400',
  },
  WET: {
    code: 'W',
    name: 'Wet',
    hex: '#3B82F6',
    bgClass: 'bg-blue-500/20',
    borderClass: 'border-blue-500',
    textClass: 'text-blue-400',
  },
  UNKNOWN: {
    code: '?',
    name: 'Unknown',
    hex: '#64748B',
    bgClass: 'bg-slate-500/20',
    borderClass: 'border-slate-500',
    textClass: 'text-slate-400',
  },
};

/**
 * Returns compound styling metadata
 * @param {string} compoundStr - 'SOFT', 'MEDIUM', 'HARD', 'INTERMEDIATE', 'WET' or shorthand 'S', 'M', 'H', 'I', 'W'
 */
export function getTyreInfo(compoundStr) {
  if (!compoundStr) return TYRE_COMPOUNDS.UNKNOWN;
  const c = String(compoundStr).trim().toUpperCase();

  if (c === 'S' || c.includes('SOFT')) return TYRE_COMPOUNDS.SOFT;
  if (c === 'M' || c.includes('MED')) return TYRE_COMPOUNDS.MEDIUM;
  if (c === 'H' || c.includes('HARD')) return TYRE_COMPOUNDS.HARD;
  if (c === 'I' || c.includes('INTER')) return TYRE_COMPOUNDS.INTERMEDIATE;
  if (c === 'W' || c.includes('WET')) return TYRE_COMPOUNDS.WET;

  return TYRE_COMPOUNDS.UNKNOWN;
}

export const TELEMETRY_COLORS = {
  speed: '#00F0FF',    // Cyan neon
  throttle: '#00E676', // Neon green
  brake: '#FF1744',    // Neon red
  gear: '#FFD600',     // Yellow
  drs: '#7C4DFF',      // Purple
  delta: '#F59E0B',    // Amber
  rpm: '#EC4899',      // Pink
  driver1: '#00F0FF',  // Blue / Cyan
  driver2: '#FF8000',  // Orange Papaya
};

export const FLAG_COLORS = {
  GREEN: {
    label: 'GREEN FLAG',
    hex: '#10B981',
    bgClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500',
  },
  YELLOW: {
    label: 'YELLOW FLAG',
    hex: '#F59E0B',
    bgClass: 'bg-amber-500/20 text-amber-400 border-amber-500',
  },
  SC: {
    label: 'SAFETY CAR',
    hex: '#F59E0B',
    bgClass: 'bg-amber-500 text-black font-bold border-amber-400 animate-pulse',
  },
  VSC: {
    label: 'VIRTUAL SAFETY CAR',
    hex: '#EAB308',
    bgClass: 'bg-yellow-400 text-black font-bold border-yellow-300 animate-pulse',
  },
  RED: {
    label: 'RED FLAG',
    hex: '#EF4444',
    bgClass: 'bg-red-600 text-white font-bold border-red-500 animate-pulse',
  },
  CHEQUERED: {
    label: 'CHEQUERED FLAG',
    hex: '#FFFFFF',
    bgClass: 'bg-neutral-800 text-white border-white',
  },
  BLUE: {
    label: 'BLUE FLAG',
    hex: '#3B82F6',
    bgClass: 'bg-blue-500/20 text-blue-400 border-blue-500',
  },
  PURPLE: {
    label: 'FASTEST LAP',
    hex: '#B537F2',
    bgClass: 'bg-purple-500/20 text-purple-300 border-purple-500',
  },
};

/**
 * Returns flag styling metadata
 * @param {string} flag - Flag type
 */
export function getFlagInfo(flag) {
  if (!flag) return FLAG_COLORS.GREEN;
  const f = String(flag).trim().toUpperCase();

  if (f.includes('SC') && !f.includes('VSC')) return FLAG_COLORS.SC;
  if (f.includes('VSC') || f.includes('VIRTUAL')) return FLAG_COLORS.VSC;
  if (f.includes('RED')) return FLAG_COLORS.RED;
  if (f.includes('YELLOW')) return FLAG_COLORS.YELLOW;
  if (f.includes('CHEQUER')) return FLAG_COLORS.CHEQUERED;
  if (f.includes('BLUE')) return FLAG_COLORS.BLUE;
  if (f.includes('PURPLE') || f.includes('FASTEST')) return FLAG_COLORS.PURPLE;
  return FLAG_COLORS.GREEN;
}
