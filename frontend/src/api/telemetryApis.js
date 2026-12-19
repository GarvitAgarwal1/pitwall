import http from './http';

export const racesApi = {
  getSchedule: (season = 2026) => http.get(`/races/${season}`),
  getSeasonPodiums: (season = 2026) => http.get(`/races/${season}/podiums`, {
    cacheResponse: res => res?.driver_podium_counts != null && (season < 1958 || res.constructor_podium_counts != null),
  }),
  getResults: (season = 2026, round = 23) => http.get(`/races/${season}/${round}/results`),
  getQualifying: (season = 2026, round = 23) => http.get(`/qualifying/${season}/${round}`),
  getLaps: (season = 2026, round = 23, params = {}) => http.get(`/races/${season}/${round}/laps`, { params }),
  getStints: (season = 2026, round = 23, params = {}) => http.get(`/races/${season}/${round}/stints`, { params }),
  getPitStops: (season = 2026, round = 23) => http.get(`/races/${season}/${round}/pitstops`),
};

export const liveApi = {
  getTiming: (sessionKey = 202623, simulatedLap = null) =>
    http.get(`/live/timing/${sessionKey}`, { params: simulatedLap ? { simulated_lap: simulatedLap } : {} }),
  getRaceControl: (sessionKey = 202623, simulatedLap = null) =>
    http.get(`/live/race-control/${sessionKey}`, { params: simulatedLap ? { simulated_lap: simulatedLap } : {} }),
  getFrame: (sessionKey = 202623, lap = 25, phase = 0.0) =>
    http.get(`/live/frame/${sessionKey}`, { params: { lap, phase } }),
  getSseUrl: (sessionKey = 202623) => `${http.defaults.baseURL}/live/stream/${sessionKey}`,
};

export const replayApi = {
  listSessions: (season = null) =>
    http.get('/replay/sessions', { params: season ? { season } : {} }),
  getFrame: (sessionKey = 202623, lap = 1, phase = 0.0) =>
    http.get(`/replay/${sessionKey}/frame`, { params: { lap, phase } }),
};

export const strategyApi = {
  getPitWindow: (sessionKey = 202623, driverNumber = 12, params = {}) =>
    http.get(`/strategy/pit-window/${sessionKey}/${driverNumber}`, { params }),
  predictRace: (sessionKey = 202623, fromLap = 20, totalLaps = 58) =>
    http.get(`/strategy/predict/${sessionKey}/${fromLap}`, { params: { total_laps: totalLaps } }),
};
