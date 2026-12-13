import React from 'react';
import TeamsView from '../features/teams/TeamsView';
import TeamDetailView from '../features/teams/TeamDetailView';

export default function TeamsPage({ teamId, onNavigate, ...rest }) {
  if (teamId) {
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
    <TeamsView
      onSelectTeam={(nextId) => onNavigate && onNavigate('teams', nextId)}
      {...rest}
    />
  );
}
