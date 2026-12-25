import DriverProfile from '../features/teams/DriverProfile';
import React from 'react';
import TeamsView from '../features/teams/TeamsView';
import TeamDetailView from '../features/teams/TeamDetailView';

export default function TeamsPage({ teamId, onNavigate, ...rest }) {
  if (teamId?.startsWith('drivers/')) {
    return <DriverProfile key={teamId} driverId={teamId.slice(8)} onNavigate={onNavigate} />;
  }
  if (teamId && teamId !== 'drivers') {
    return (
      <TeamDetailView
        teamId={teamId}
        onBack={() => onNavigate && onNavigate('teams')}
        onSelectTeam={(nextId) => onNavigate && onNavigate('teams', nextId)}
        {...rest}
      />
    );
  }
  return (
    <TeamsView showDrivers={teamId === 'drivers'}
      onSelectTeam={(nextId) => onNavigate && onNavigate('teams', nextId)}
      {...rest}
    />
  );
}
