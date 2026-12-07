import React, { useState } from 'react';
import { getCountryInfo } from '../../utils/countries';

/**
 * Renders a crisp flag badge + optional normalized Country Name (works reliably on Windows & macOS).
 */
export default function CountryFlag({ value, showName = true, className = '' }) {
  const { name, code } = getCountryInfo(value);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className={`inline-flex items-center gap-2 min-w-0 ${className}`}>
      {code && !imgFailed ? (
        <img
          src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
          alt={`${name} flag`}
          className="w-5 h-3.5 object-cover rounded-[2px] border border-slate-300/60 dark:border-white/15 shrink-0"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="inline-flex items-center justify-center w-5 h-3.5 rounded-[2px] bg-slate-200 dark:bg-white/10 text-[9px] font-mono font-bold text-slate-700 dark:text-slate-200 shrink-0">
          {code || '--'}
        </span>
      )}
      {showName && (
        <span className="truncate text-slate-700 dark:text-slate-200 font-medium">
          {name}
        </span>
      )}
    </span>
  );
}
