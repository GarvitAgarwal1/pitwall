import http from './http';

export const analyticsApi = {
  getAnalysisSessions: (season, signal) =>
    http.get(`/analytics/sessions/${season}`, {
      params: { archive: true }, signal, timeout: 20000, cacheResponse: data => !!data?.meetings?.length,
    }),

  getSessionAnalysis: (key, signal) =>
    http.get(`/analytics/archive/${key}`, { signal, cacheResponse: data => !!data?.drivers?.length }),

  getSessionTiming: (key, signal) =>
    http.get(`/analytics/archive/${key}`, {
      params: { timing: true }, signal, timeout: 75000,
      cacheResponse: data => data?.drivers?.some(d => d.laps.length),
    }),

  getRacePace: (season = 2026, round = 23, cleanAirOnly = true) =>
    http.get(`/analytics/pace/${season}/${round}`, { params: { clean_air_only: cleanAirOnly }, timeout: 25000 }),

  getTelemetryCompare: (season = 2026, round = 23, d1 = 12, d2 = 3, lap = null) =>
    http.get('/analytics/telemetry-compare', { params: lap && lap > 0 ? { season, round, d1, d2, lap } : { season, round, d1, d2 }, timeout: 25000 }),

  getHeadToHead: (season = 2026, d1 = 'antonelli', d2 = 'russell') =>
    http.get('/analytics/h2h', {
      params: { season, d1, d2 },
      timeout: 25000,
      cacheResponse: (result) => result?.data_source === 'jolpica' && !result.coverage_note,
    }),

  getTeammateH2H: (season = 2026) =>
    http.get('/analytics/teammate-h2h', { params: { season }, timeout: 25000 }),

  getSeasonExplorer: (season = 2026, era = 'all') =>
    http.get(`/analytics/season-explorer/${season}`, { params: { era }, timeout: 25000 }),
};
