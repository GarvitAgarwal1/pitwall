import http from './http';

export const calendarApi = {
  getMeta: () => http.get('/calendar/meta'),
  getSeasonCalendar: (season = 2027) => http.get(`/calendar/${season}`),
  get2027IcsUrl: () => `${http.defaults.baseURL}/calendar/2027/ics`,
};

export const standingsApi = {
  getDriverStandings: (season = 2026) => http.get(`/standings/drivers/${season}`),
  getConstructorStandings: (season = 2026) => http.get(`/standings/constructors/${season}`),
  getEraMetadata: (season = 2026) => http.get(`/standings/era-check/${season}`),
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
