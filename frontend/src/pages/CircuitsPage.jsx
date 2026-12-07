import React from 'react';
import CircuitsView, { OFFICIAL_CIRCUITS } from '../features/circuits/CircuitsView';

export { OFFICIAL_CIRCUITS };

export default function CircuitsPage(props) {
  return <CircuitsView {...props} />;
}
