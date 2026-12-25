import React from 'react';

export function gridPath(id) {
  return id.startsWith('drivers/')
    ? '/teams/drivers/' + encodeURIComponent(id.slice(8))
    : '/teams/' + encodeURIComponent(id);
}

export default function GridLink({ id, select, ...props }) {
  return <a {...props} href={gridPath(id)} onClick={event => {
    if (!select || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    select(id);
  }} />;
}
