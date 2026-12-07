import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Play,
  Pause,
  RotateCcw,
  Radio,
  ShieldAlert,
  Clock,
  Sliders,
} from 'lucide-react';
import TimingTower from '../../components/visualizations/TimingTower';
import TrackMap from '../../components/visualizations/TrackMap';
import { liveApi, replayApi } from '../../api/telemetryApis';
import { usePreferences } from '../../store/preferences';
import { SectionHeader } from '../../components/ui/Primitives';

/**
 * Unified Live Timing & Session Replay Studio Engine
 * Shares TimingTower, TrackMap, Race Control, and Team Radio across both /live and /replay.
 */
export default function LiveReplayStudioView({ mode = 'live' }) {
  const { visibleTimingColumns, favoriteDriver } = usePreferences();

  const [sessions, setSessions] = useState([]);
  const [sessionKey, setSessionKey] = useState(202623);
  const [frame, setFrame] = useState(null);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [sideTab, setSideTab] = useState('rc'); // 'rc' | 'radio'

  // Live mode TV Sync Delay (0s - 120s) buffer queue
  const [tvDelaySec, setTvDelaySec] = useState(0);
  const [bufferedSecondsQueued, setBufferedSecondsQueued] = useState(0);
  const [sseConnected, setSseConnected] = useState(false);
  const eventQueueRef = useRef([]);

  // Replay mode controls
  const [replayLap, setReplayLap] = useState(25);
  const [replayPhase, setReplayPhase] = useState(0.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1 | 2 | 5 | 10

  // Load 2023-2026 replayable sessions
  useEffect(() => {
    replayApi
      .listSessions()
      .then((res) => {
        if (res?.sessions?.length) {
          setSessions(res.sessions);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch immediate initial frame
  useEffect(() => {
    let active = true;
    const loader =
      mode === 'replay'
        ? replayApi.getFrame(sessionKey, replayLap, replayPhase)
        : liveApi.getFrame(sessionKey, replayLap, replayPhase);

    loader
      .then((res) => {
        if (active && res) setFrame(res);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [mode, sessionKey, replayLap, replayPhase]);

  // Live SSE stream + Client-side TV Sync Delay Buffer Queue
  useEffect(() => {
    if (mode !== 'live') return undefined;

    let eventSource;
    try {
      eventSource = new EventSource(liveApi.getSseUrl(sessionKey));
      eventSource.onopen = () => setSseConnected(true);
      eventSource.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data);
          eventQueueRef.current.push({
            receivedAt: Date.now(),
            payload,
          });
          setBufferedSecondsQueued(eventQueueRef.current.length);
        } catch {
          // ignore keepalives
        }
      };
      eventSource.onerror = () => setSseConnected(false);
    } catch {
      setSseConnected(false);
    }

    const flushTimer = setInterval(() => {
      const now = Date.now();
      const delayMs = tvDelaySec * 1000;
      const q = eventQueueRef.current;
      let latestEligible = null;
      while (q.length > 0 && now - q[0].receivedAt >= delayMs) {
        latestEligible = q.shift().payload;
      }
      if (latestEligible) {
        setFrame(latestEligible);
      }
      setBufferedSecondsQueued(q.length);
    }, 400);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(flushTimer);
      eventQueueRef.current = [];
    };
  }, [mode, sessionKey, tvDelaySec]);

  // Replay Playback Timer
  useEffect(() => {
    if (mode !== 'replay' || !isPlaying) return undefined;
    const intervalMs = Math.max(200, Math.round(1000 / playbackSpeed));
    const timer = setInterval(() => {
      setReplayPhase((prevPhase) => {
        const nextPhase = prevPhase + 0.25;
        if (nextPhase >= 1.0) {
          setReplayLap((prevLap) => {
            const maxLaps = frame?.total_laps || 58;
            if (prevLap >= maxLaps) {
              setIsPlaying(false);
              return maxLaps;
            }
            return prevLap + 1;
          });
          return 0.0;
        }
        return Number(nextPhase.toFixed(2));
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [mode, isPlaying, playbackSpeed, frame?.total_laps]);

  const totalLaps = frame?.total_laps || 58;
  const drivers = frame?.drivers || [];
  const trackPositions = frame?.track_positions || [];
  const messages = frame?.messages || [];
  const radioClips = frame?.team_radio || [];

  return (
    <div className="space-y-5">
      <SectionHeader
        badge={mode === 'live' ? (sseConnected ? 'LIVE SSE HUB' : 'LIVE POLLING') : 'REPLAY STUDIO'}
        subtitle={`${frame?.session_name || 'Grand Prix Session'} • Lap ${frame?.current_lap || replayLap} / ${totalLaps}`}
        title={mode === 'live' ? 'Live Timing & TV Sync Studio' : 'Interactive Telemetry Replay Studio'}
        rightContent={
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 font-bold tabular-nums text-slate-900 dark:text-white">
              LAP {frame?.current_lap || replayLap} / {totalLaps}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-[#00D26A] border border-emerald-500/30 font-bold">
              DRS: {frame?.drs_status || 'ENABLED'}
            </span>
          </div>
        }
      />

      {/* Mode Specific Control Bar */}
      {mode === 'live' ? (
        <div className="pb-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 font-mono text-xs">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-4 h-4 text-[#00F0FF]" />
            <div>
              <span className="font-bold text-slate-900 dark:text-white">TV Broadcast Sync Delay Buffer: </span>
              <span className="text-[#E10600] font-black">{tvDelaySec}s</span>
              <span className="text-slate-500 ml-2">
                ({bufferedSecondsQueued} frames buffered)
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full md:w-80">
            <span className="text-[10px] text-slate-500">0s</span>
            <input
              type="range"
              min="0"
              max="120"
              step="2"
              value={tvDelaySec}
              onChange={(e) => setTvDelaySec(Number(e.target.value))}
              className="w-full accent-[#E10600]"
              aria-label="TV Sync Delay Seconds"
            />
            <span className="text-[10px] text-slate-500">120s</span>
          </div>
        </div>
      ) : (
        <div className="pb-4 border-b border-slate-200 dark:border-white/[0.08] space-y-4 font-mono text-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Session Picker (2023-2026) */}
            <div className="flex items-center gap-2 flex-1">
              <Clock className="w-4 h-4 text-[#E10600] shrink-0" />
              <select
                value={sessionKey}
                onChange={(e) => {
                  setSessionKey(Number(e.target.value));
                  setIsPlaying(false);
                  setReplayLap(1);
                }}
                className="w-full max-w-md bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-bold"
                aria-label="Select Replay Session"
              >
                {sessions.map((s) => (
                  <option key={s.session_key} value={s.session_key}>
                    {s.session_name} ({s.date})
                  </option>
                ))}
              </select>
            </div>

            {/* Play/Pause + Speed */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-4 py-2 rounded-xl bg-[#E10600] hover:bg-red-700 text-white font-bold flex items-center gap-1.5"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play Replay'}</span>
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setReplayLap(1);
                  setReplayPhase(0);
                }}
                className="p-2 rounded-lg border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-slate-500"
                title="Reset to Lap 1"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <div className="flex items-center rounded-lg border border-slate-300 dark:border-white/15 overflow-hidden">
                {[1, 2, 5, 10].map((spd) => (
                  <button
                    key={spd}
                    onClick={() => setPlaybackSpeed(spd)}
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      playbackSpeed === spd
                        ? 'bg-slate-900 dark:bg-[#00F0FF] text-white dark:text-black'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Lap Scrubber */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-bold text-slate-500">LAP 1</span>
            <input
              type="range"
              min="1"
              max={totalLaps}
              value={replayLap}
              onChange={(e) => {
                setReplayLap(Number(e.target.value));
                setReplayPhase(0);
              }}
              className="w-full accent-[#E10600]"
              aria-label="Replay Lap Scrubber"
            />
            <span className="text-[11px] font-bold text-slate-500">LAP {totalLaps}</span>
          </div>
        </div>
      )}

      {/* Main Unified Dashboard Grid: TimingTower + TrackMap + Race Control / Radio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7">
          <TimingTower
            timingData={drivers}
            selectedDriverNumber={selectedDriver?.driver_number}
            onSelectDriver={setSelectedDriver}
            visibleColumns={visibleTimingColumns}
            favoriteDriver={favoriteDriver}
          />
        </div>

        <div className="xl:col-span-5 space-y-5">
          <TrackMap
            trackPositions={trackPositions}
            circuitName={frame?.session_name || 'Circuit Live View'}
            safetyCarStatus={frame?.safety_car_status || 'NONE'}
            selectedDriverNumber={selectedDriver?.driver_number}
            onSelectDriver={setSelectedDriver}
          />

          {/* Side Panel Tabs: Race Control vs Team Radio */}
          <div className="border-t border-slate-200 dark:border-white/[0.08] pt-4">
            <div className="flex items-center gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-[#2A3245]">
              <button
                onClick={() => setSideTab('rc')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 ${
                  sideTab === 'rc'
                    ? 'bg-[#E10600] text-white'
                    : 'border border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Race Control ({messages.length})</span>
              </button>
              <button
                onClick={() => setSideTab('radio')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 ${
                  sideTab === 'radio'
                    ? 'bg-[#E10600] text-white'
                    : 'border border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Team Radio ({radioClips.length})</span>
              </button>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2 font-mono text-xs">
              {sideTab === 'rc' ? (
                messages.map((m, idx) => (
                  <div
                    key={idx}
                    className="py-2.5 border-b border-slate-200 dark:border-white/[0.07]"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-0.5">
                      <span className="font-bold text-[#E10600]">{m.category}</span>
                      <span>LAP {m.lap_number ?? '--'}</span>
                    </div>
                    <div className="text-slate-800 dark:text-slate-200">{m.message}</div>
                  </div>
                ))
              ) : (
                radioClips.map((r, idx) => (
                  <div
                    key={idx}
                    className="py-2.5 border-b border-slate-200 dark:border-white/[0.07]"
                  >
                    <div className="flex items-center justify-between text-[10px] text-sky-600 dark:text-[#00F0FF] font-bold mb-0.5">
                      <span>{r.driver_code || `CAR #${r.driver_number}`}</span>
                      <span>LAP {r.lap}</span>
                    </div>
                    <div className="text-slate-700 dark:text-slate-300 italic">"{r.transcript}"</div>
                    {r.recording_url && (
                      <audio controls src={r.recording_url} className="w-full mt-2 h-8" />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
