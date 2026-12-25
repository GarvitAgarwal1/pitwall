import React, { useId } from 'react';
import './cutaway.css';

// Right-facing side view. These streamlines explain the direction of airflow,
// they aren't a computed flow field. Each path runs from the nose to the rear.
const streams = {
  front: ['M1048 159 C992 160 987 153 956 143 S920 135 885 115 Q866 104 835 98',
    'M1050 170 C994 170 990 164 960 155 S911 147 882 130 Q864 119 834 117',
    'M1045 192 Q991 193 975 199 T875 202 L845 202'],
  rear: ['M236 23 Q180 26 141 24 T32 16 Q-1 12 -32 -12',
    'M228 36 Q184 37 147 35 T37 29 Q0 25 -34 0',
    'M206 59 Q162 62 133 59 T41 47 Q4 44 -36 18'],
  floor: ['M746 202 C628 202 604 205 544 205 H380 Q277 204 247 193 T170 166',
    'M753 210 H356 Q264 209 230 198 T164 181'],
};
const body = { width:1000, height:220, preserveAspectRatio:'xMidYMid meet' };

export default function CarCutaway({ part, src, closeup = false }) {
  const id = useId().replaceAll(':','');
  const clip = 'url(#' + id + ')';
  const { internal, path } = part;
  return <svg className={closeup ? 'pw-detail' : 'pw-cutaway'} data-component={part.id}
    viewBox={closeup ? part.detail : '0 0 1000 220'} aria-hidden="true">
    <defs>
      <clipPath id={id}><path d={path}/></clipPath>
      <linearGradient id={id+'rim'} x2=".2" y2="1">
        <stop stopColor="#dae2ed"/><stop offset=".45" stopColor="#424751"/><stop offset="1" stopColor="#9ca7b6"/>
      </linearGradient>
      {!internal && <>
        <linearGradient id={id+'light'} x1="0" y1="0" x2="1" y2=".25">
          <stop stopColor="white" stopOpacity="0"/>
          <stop offset=".5" stopColor="white"/>
          <stop offset="1" stopColor="white" stopOpacity="0"/>
        </linearGradient>
        <mask id={id+'scan'} maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="220">
          <rect className="pw-reflection" x={part.x-55} width="110" height="220" fill={'url(#'+id+'light)'}/>
        </mask>
      </>}
    </defs>
    {closeup && src && <image href={src} {...body} opacity={internal ? .68 : .44}/>}
    {internal ? <>
      <path d={path} fill="#060709" stroke={'url(#'+id+'rim)'} strokeWidth="1.3"/>
      <g clipPath={clip}>
        <image href={'/liveries/'+internal.file+'.webp'} x={internal.x} y={internal.y}
          width={internal.width} height={internal.height} preserveAspectRatio="xMidYMid slice"/>
        <path d={path} fill="none" stroke="#000" strokeOpacity=".52" strokeWidth="6"/>
      </g>
      {src && <g className="pw-panel"><image clipPath={clip} href={src} {...body}/></g>}
    </> : <>
      {src && <image className="pw-component" href={src} clipPath={clip} {...body}/>}
      {streams[part.id]?.map((line,i) =>
        <path key={line} d={line} className="pw-stream" style={{'--delay':(i * .14) + 's'}} pathLength="1"/>)}
      {src && <g clipPath={clip}>
        <image className="pw-sheen" mask={'url(#'+id+'scan)'} href={src} {...body}/>
      </g>}
      {!src && <path d={path} fill="none" stroke="var(--support)" strokeWidth="2"/>}
    </>}
  </svg>;
}

