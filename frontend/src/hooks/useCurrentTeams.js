import { useEffect, useState } from 'react';
import { teamsApi } from '../api/domainApis';
import { CONSTRUCTORS_LIST } from '../data/constructorsCareerFallback';

// Show the bundled grid immediately, then use the same API roster on every page.
export default function useCurrentTeams() {
  const [teams, setTeams] = useState(CONSTRUCTORS_LIST);
  useEffect(() => {
    let active = true;
    teamsApi.get2027Teams().then(response => {
      if (active && response?.teams?.length) setTeams(response.teams);
    }).catch(() => { /* Keep the bundled roster when offline. */ });
    return () => { active = false; };
  }, []);
  return teams;
}
