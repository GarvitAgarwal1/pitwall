import http from './http';

export const calendarApi = {
  getMeta: () => http.get('/calendar/meta'),
  getSeasonCalendar: (season = 2027) => http.get(`/calendar/${season}`, { cacheResponse: res => res?.races?.length > 0 }),
};

const hasStandings = (response) => Boolean(response?.standings?.length);

export const standingsApi = {
  getArchive: season => http.get(`/standings/archive/${season}`, { cacheResponse: data => !!data?.drivers?.length }),
  getDriverStandings: (season = 2026) =>
    http.get(`/standings/drivers/${season}`, { cacheResponse: hasStandings }),
  getConstructorStandings: (season = 2026) =>
    http.get(`/standings/constructors/${season}`, { cacheResponse: hasStandings }),
};

export const teamsApi = {
  get2027Teams: () => http.get('/teams'),
  getTeamDetail: (teamId) => http.get(`/teams/${teamId}`),
  getTeamCareer: (teamId) => http.get(`/teams/${teamId}/career`),
  getHistoricalTeams: (season = 2026) => http.get(`/teams/history/${season}`),
};

export const circuitsApi = {
  listCircuits: (limit = 100, offset = 0) => http.get('/circuits', { params: { limit, offset } }),
  getCircuitHistory: (circuitId) => http.get(`/circuits/${circuitId}/history`),
};
