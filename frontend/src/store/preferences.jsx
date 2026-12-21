import React, { createContext, useContext, useLayoutEffect, useState } from 'react';

import { supporterPalette } from '../utils/theme';

const DEFAULT_COLUMNS = {
  gap: true,
  interval: true,
  tyre: true,
  lastLap: true,
  bestLap: true,
  sectors: true,
  pit: true,
};

function detectBrowserTimezone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    return tz === 'Asia/Calcutta' ? 'Asia/Kolkata' : tz;
  } catch {
    return 'UTC';
  }
}

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('pitwall_theme') || 'dark');
  const [timezone, setTimezone] = useState(
    () => localStorage.getItem('pitwall_timezone') || detectBrowserTimezone()
  );
  const [speedUnit, setSpeedUnit] = useState(() => localStorage.getItem('pitwall_speed_unit') || 'km/h');
  const [tempUnit, setTempUnit] = useState(() => localStorage.getItem('pitwall_temp_unit') || 'C');
  const [spoilerFree, setSpoilerFree] = useState(
    () => localStorage.getItem('pitwall_spoiler_free') === 'true'
  );
  const [favoriteTeam, setFavoriteTeam] = useState(
    () => {
      const saved = localStorage.getItem('pitwall_fav_team') || '';
      return ({ redbull: 'red_bull', astonmartin: 'aston_martin' })[saved] || saved;
    }
  );
  const [favoriteDriver, setFavoriteDriver] = useState(
    () => localStorage.getItem('pitwall_fav_driver') || 'ANT'
  );
  const [selectedSeason, setSelectedSeason] = useState(
    () => Number(localStorage.getItem('pitwall_season')) || 2026
  );
  const [visibleTimingColumns, setVisibleTimingColumns] = useState(() => {
    try {
      const raw = localStorage.getItem('pitwall_timing_cols');
      return raw ? { ...DEFAULT_COLUMNS, ...JSON.parse(raw) } : DEFAULT_COLUMNS;
    } catch {
      return DEFAULT_COLUMNS;
    }
  });

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    const { livery, ink, fill, onFill } = supporterPalette(favoriteTeam, theme);
    root.style.setProperty('--livery', livery);
    root.style.setProperty('--support', ink);
    root.style.setProperty('--action', fill);
    root.style.setProperty('--on-action', onFill);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0c0d10' : '#ffffff');
    localStorage.setItem('pitwall_theme', theme);
  }, [theme, favoriteTeam]);

  const toggleTheme = (next) => {
    const val = ['light', 'dark'].includes(next) ? next : (theme === 'dark' ? 'light' : 'dark');
    setTheme(val);
    localStorage.setItem('pitwall_theme', val);
  };

  const updateTimezone = (tz) => {
    setTimezone(tz);
    localStorage.setItem('pitwall_timezone', tz);
  };

  const updateSpeedUnit = (unit) => {
    setSpeedUnit(unit);
    localStorage.setItem('pitwall_speed_unit', unit);
  };

  const updateTempUnit = (unit) => {
    setTempUnit(unit);
    localStorage.setItem('pitwall_temp_unit', unit);
  };

  const updateSpoilerFree = (val) => {
    setSpoilerFree(Boolean(val));
    localStorage.setItem('pitwall_spoiler_free', String(Boolean(val)));
  };

  const updateFavoriteTeam = (teamId) => {
    setFavoriteTeam(teamId);
    localStorage.setItem('pitwall_fav_team', teamId);
  };

  const updateFavoriteDriver = (code) => {
    setFavoriteDriver(code);
    localStorage.setItem('pitwall_fav_driver', code);
  };

  const updateSelectedSeason = (year) => {
    const num = Number(year) || 2026;
    setSelectedSeason(num);
    localStorage.setItem('pitwall_season', String(num));
  };

  const toggleTimingColumn = (colKey) => {
    setVisibleTimingColumns((prev) => {
      const next = { ...prev, [colKey]: !prev[colKey] };
      localStorage.setItem('pitwall_timing_cols', JSON.stringify(next));
      return next;
    });
  };

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        toggleTheme,
        timezone,
        setTimezone: updateTimezone,
        speedUnit,
        setSpeedUnit: updateSpeedUnit,
        tempUnit,
        setTempUnit: updateTempUnit,
        spoilerFree,
        setSpoilerFree: updateSpoilerFree,
        favoriteTeam,
        setFavoriteTeam: updateFavoriteTeam,
        favoriteDriver,
        setFavoriteDriver: updateFavoriteDriver,
        selectedSeason,
        setSelectedSeason: updateSelectedSeason,
        visibleTimingColumns,
        toggleTimingColumn,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
