import React, { useEffect, useRef, useState } from 'react';
import { Box, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { carParts } from '../guide/carParts';
import { fitCamera, teamModels } from './teamModels';
import './livery-studio.css';

const clamp = (x, limit) => Math.max(-limit, Math.min(x, limit));

function Profile({ src, name }) {
  const [zoom, setZoom] = useState(1);
  const [focus, setFocus] = useState(0);
  const [part, setPart] = useState(null);
  const [failed, setFailed] = useState(false);
  const drag = useRef();
  function scale(value) {
    setPart(null);
    setZoom(Math.max(1, Math.min(3, value)));
  }
  const limit = (zoom - 1) / 2;
  const shift = clamp(focus * zoom, limit);
  const vertical = part ? clamp((.5 - part.y / 220) * zoom, limit) : 0;
  return <>
    <div className="ls-profile" onPointerDown={event => {
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, start: shift / zoom };
    }} onPointerMove={event => {
      if (!drag.current || zoom === 1) return;
      const delta = (event.clientX - drag.current.x) / (zoom * event.currentTarget.clientWidth);
      setFocus(clamp(drag.current.start + delta, .5));
      if (Math.abs(delta) > .02) setPart(null);
    }} onLostPointerCapture={() => { drag.current = null; }}>
      {failed ? <p>Profile unavailable</p> :
        <img draggable="false" src={src} alt={name + ' side view'} onError={() => setFailed(true)}
          style={{ transform:'translate(' + shift * 100 + '%, ' + vertical * 100 + '%) scale(' + zoom + ')' }}/>}
    </div>
    <div className="ls-caption" aria-live="polite">
      {part ? part.text : zoom > 1 ? 'Drag the car to inspect the paintwork.' : 'Choose a component for a closer look.'}
    </div>
    <div className="ls-parts">
      {carParts.map(p => <button key={p.id} aria-pressed={p === part} onClick={() => {
        setPart(p);
        setFocus(.5 - p.x / 1000);
        setZoom(2.35);
      }}>{p.name}</button>)}
    </div>
    <Zoom onZoom={n => scale(zoom + n * .5)} reset={() => { scale(1); setFocus(0); }}/>
  </>;
}

function Zoom({ onZoom, reset }) {
  return <div className="ls-zoom">
    <button aria-label="Zoom out" onClick={() => onZoom(-1)}><Minus size={18}/></button>
    <button aria-label="Reset view" onClick={reset}><RotateCcw size={17}/></button>
    <button aria-label="Zoom in" onClick={() => onZoom(1)}><Plus size={18}/></button>
  </div>;
}

function Orbit({ model, src, name, onProfile }) {
  const frame = useRef(null);
  const camera = useRef(null);
  function adjust(step) {
    const current = camera.current;
    if (!current) return;
    const { api, initial } = current;
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : .22;
    if (!step) {
      api.setCameraLookAt(initial.position, initial.target, duration);
      return;
    }
    api.getCameraLookAt((err, view) => {
      if (err || current !== camera.current) return;
      const { position, target } = view;
      const scale = step > 0 ? .8 : 1.25;
      api.setCameraLookAt(position.map((x, i) => target[i] + (x - target[i]) * scale), target, duration);
    });
  }
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    const node = frame.current;
    let active = true;
    let client;
    let api;
    let observer;
    const ready = () => {
      clearTimeout(timeout);
      if (!active) return;
      setStatus('ready');
      api.getCameraLookAt((err, initial) => {
        if (err || !active) return;
        let lastAspect = 0;
        const fit = () => {
          if (!active || !node.clientHeight) return;
          const aspect = node.clientWidth / node.clientHeight;
          if (Math.abs(lastAspect - aspect) < .05) return;
          lastAspect = aspect;
          const view = fitCamera(model, initial, aspect);
          camera.current = { api, initial: view };
          api.setCameraLookAt(view.position, view.target, 0);
        };
        fit();
        observer = new ResizeObserver(fit);
        observer.observe(node);
      });
    };
    const fail = () => {
      clearTimeout(timeout);
      if (active) setStatus('failed');
    };
    const timeout = setTimeout(fail, 45000);
    // A short delay prevents rapid team changes from starting multiple large downloads.
    const start = setTimeout(async () => {
      try {
        if (!navigator.onLine) return fail();
        const { default: Sketchfab } = await import('@sketchfab/viewer-api');
        if (!active) return;
        client = new Sketchfab('1.12.1', node);
        client.init(model.uid, {
          autostart: 1, dnt: 1, ui_infos: 0, ui_inspector: 0, ui_hint: 0,
          camera: 0, ui_vr: 0, ui_ar: 0, ui_sound: 0,
          success(viewer) {
            if (!active) return;
            api = viewer;
            api.addEventListener('viewerready', ready);
            api.addEventListener('error', fail);
          },
          error: fail,
        });
      } catch {
        fail();
      }
    }, 200);
    return () => {
      active = false;
      observer?.disconnect();
      camera.current = null;
      clearTimeout(start);
      clearTimeout(timeout);
      api?.removeEventListener('viewerready', ready);
      api?.removeEventListener('error', fail);
      // Viewer API 1.12.1 registers global listeners and has no public destroy method.
      if (client) {
        window.removeEventListener('message', client._initializeAPIEmbedBinded);
        window.removeEventListener('message', client._client?._serverReceiveMessageBinded);
        const instances = window.sketchfabAPIinstances;
        const index = instances?.indexOf(client);
        if (index >= 0) delete instances[index];
      }
    };
  }, [model, attempt]);

  return <>
    <div className="ls-orbit" aria-busy={status === 'loading'}>
      <iframe key={attempt} ref={frame} allow="autoplay; fullscreen" allowFullScreen
        tabIndex={status === 'ready' ? 0 : -1} referrerPolicy="strict-origin-when-cross-origin"
        title={name + ' interactive 3D model'} />
      {status !== 'ready' && <div className="ls-poster">
        <img src={src} alt=""/>
        {status === 'failed' ? <>
          <p role="alert">This model couldn’t load from Sketchfab.</p>
          <div><button onClick={() => { setStatus('loading'); setAttempt(n => n + 1); }}>Try again</button>
            <button onClick={onProfile}>View profile</button></div>
        </> : <p role="status">Loading {model.title} from Sketchfab…</p>}
      </div>}
    </div>
    <div className="ls-model-info">
      {status === 'ready' && <Zoom onZoom={adjust} reset={() => adjust(0)}/>}
      <p>{status === 'ready' ? 'Drag to rotate · Pinch or scroll to zoom' : 'Interactive 3D model'}</p>
      <p><a href={model.url} target="_blank" rel="noopener noreferrer">{model.title} ↗</a>
        {' by '}<a href={'https://sketchfab.com/' + model.artist.handle} target="_blank" rel="noopener noreferrer">{model.artist.name}</a>
        {model.license && <> · <a href={model.license} target="_blank" rel="noopener noreferrer">CC BY 4.0</a></>}
        {' · Sketchfab'}</p>
    </div>
  </>;
}

export default function LiveryStudio({ team, src, onClose, selector, move }) {
  const dialog = useRef(null);
  const [orbit, setOrbit] = useState(false);
  const model = teamModels[team.constructor_id];
  const in3D = orbit && Boolean(model);
  useEffect(() => {
    const node = dialog.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return <dialog className="ls-studio" ref={dialog} aria-label="2026 livery studio" onCancel={onClose}
    onClick={event => { if (event.target === dialog.current) onClose(); }}
    onKeyDown={e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        move(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
    <div className="ls-content">
      <header>
        <h2>2026 <span>/</span> Livery studio</h2>
        <button aria-label="Close livery studio" onClick={onClose}><X size={21}/></button>
      </header>
      <div className="ls-toolbar">{selector}
        <div className="ls-mode">
          <button aria-pressed={!in3D} onClick={() => setOrbit(false)}>Profile</button>
          <button aria-pressed={in3D} disabled={!model} onClick={() => setOrbit(true)}><Box size={16}/>3D view</button>
        </div>
      </div>
      {in3D ? <Orbit key={model.uid} model={model} name={team.constructor_name} src={src}
        onProfile={() => setOrbit(false)}/> :
        <Profile key={src} src={src} name={team.constructor_name}/>}
    </div>
  </dialog>;
}
