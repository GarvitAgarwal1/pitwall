import React from 'react';
import { getTeamColor, PITWALL_COLOR } from '../../utils/theme';

// Only remap the colour carried by the red paint. Neutral light and carbon
// stay neutral, including highlights and the dark body of the car.
export default function Livery({ team }) {
  const [red, green, blue] = (team ? getTeamColor(team) : PITWALL_COLOR).slice(1).match(/../g).map(v => parseInt(v, 16) / 255);
  const matrix = [red, 1-red, 0, 0, 0, green, 1-green, 0, 0, 0, blue, -blue, 1, 0, 0, 0, 0, 0, 1, 0];
  return <svg aria-hidden="true" width="0" height="0" className="absolute">
    <defs><filter id="supporter-paint" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={matrix.join(' ')} />
    </filter></defs>
  </svg>;
}
