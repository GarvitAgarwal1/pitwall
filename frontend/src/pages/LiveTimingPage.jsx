import React from 'react';
import LiveReplayStudioView from '../features/live-replay/LiveReplayStudioView';

export default function LiveTimingPage(props) {
  return <LiveReplayStudioView mode="live" {...props} />;
}
