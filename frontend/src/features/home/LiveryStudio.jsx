import CarCutaway from '../guide/CarCutaway';
import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { carParts, componentZoom } from '../guide/carParts';
import './livery-studio.css';

const clamp = (x, limit) => Math.max(-limit, Math.min(x, limit));

function Profile({ src, name, selector }) {
  const stage = useRef(null);
  const [size, setSize] = useState({});
  const [manualZoom, setManualZoom] = useState(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  const [focus, setFocus] = useState(0);
  const [part, setPart] = useState(null);
  const [revision, replay] = useState(0);
  const [failed, setFailed] = useState(false);
  const drag = useRef();
  const zoom = manualZoom ?? componentZoom(part, size.width, size.height);
  function scale(value) {
    if (value <= 1 && !part) setFocus(0);
    setManualZoom(Math.max(1, Math.min(4, value)));
  }
  // Give the nose and rear wing room at the edge of the frame.
  const limit = Math.min((zoom - 1) * .78, (zoom - 1) / 2 + .29);
  const shift = clamp(focus * zoom, limit);
  const vertical = part ? clamp((.5 - part.y / 220) * zoom, limit) : 0;
  return <>
    <div className="ls-toolbar">
      {selector}
      <Zoom onZoom={n => scale(zoom + n * .35)} reset={() => { setManualZoom(null); setFocus(0); setPart(null); }}/>
    </div>
    <div className="ls-profile" ref={stage} onPointerDown={event => {
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, start: shift / zoom };
    }} onPointerMove={event => {
      if (!drag.current || zoom === 1) return;
      const delta = (event.clientX - drag.current.x) / (zoom * event.currentTarget.clientWidth);
      setFocus(clamp(drag.current.start + delta, .5));
    }} onLostPointerCapture={() => { drag.current = null; }}>
      {failed ? <p>Profile unavailable</p> :
        <div className="ls-car" style={{ transform:'translate(' + shift * 100 + '%, ' + vertical * 100 + '%) scale(' + zoom + ')' }}>
          <img className={part && !part.internal ? 'pw-muted-car' : ''} draggable="false" src={src} alt={name + ' side view'} onError={() => setFailed(true)}/>
          {part && <CarCutaway key={revision} part={part} src={src}/>}
        </div>}
    </div>
    <div className="ls-caption" aria-live="polite">
      {part?.internal && <strong>Illustrative cutaway · </strong>}
      {part ? part.text : zoom > 1 ? 'Drag the car to inspect the paintwork.' : 'Choose a component for a closer look.'}
    </div>
    <div className="ls-parts" role="group" aria-label="Car components">
      {carParts.map(p => <button key={p.id} aria-pressed={p === part} onClick={() => {
        setPart(p);
        setFocus(.5 - p.x / 1000);
        replay(n => n + 1);
        setManualZoom(null);
      }}>{p.name}</button>)}
    </div>
  </>;
}

function Zoom({ onZoom, reset }) {
  return <div className="ls-zoom">
    <button aria-label="Zoom out" onClick={() => onZoom(-1)}><Minus size={18}/></button>
    <button aria-label="Reset view" onClick={reset}><RotateCcw size={17}/></button>
    <button aria-label="Zoom in" onClick={() => onZoom(1)}><Plus size={18}/></button>
  </div>;
}

export default function LiveryStudio({ team, src, onClose, selector, move }) {
  const dialog = useRef(null);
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
      <Profile key={src} src={src} name={team.constructor_name} selector={selector}/>
    </div>
  </dialog>;
}
