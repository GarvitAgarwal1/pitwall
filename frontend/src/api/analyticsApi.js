import http from './http';

export const analyticsApi = {
  getAnalysisSessions: (season, signal) =>
    http.get(`/analytics/sessions/${season}`, { signal, timeout: 20000 }),

  getSessionAnalysis: (key, signal) =>
    http.get(`/analytics/session/${key}`, { signal, timeout: 35000 }),

  getRacePace: (season = 2026, round = 23, cleanAirOnly = true) =>
    http.get(`/analytics/pace/${season}/${round}`, { params: { clean_air_only: cleanAirOnly } }),

  getTelemetryCompare: (season = 2026, round = 23, d1 = 12, d2 = 3, lap = 15) =>
    http.get('/analytics/telemetry-compare', { params: { season, round, d1, d2, lap } }),

  getHeadToHead: (season = 2026, d1 = 'antonelli', d2 = 'russell') =>
    http.get('/analytics/h2h', { params: { season, d1, d2 } }),

  getTeammateH2H: (season = 2026) =>
    http.get('/analytics/teammate-h2h', { params: { season } }),

  getSeasonExplorer: (season = 2026, era = 'all') =>
    http.get(`/analytics/season-explorer/${season}`, { params: { era } }),
};
