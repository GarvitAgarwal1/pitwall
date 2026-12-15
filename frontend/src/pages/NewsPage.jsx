import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Newspaper,
  RefreshCw,
} from 'lucide-react';
import apiClient from '../api/client';
import { SectionHeader } from '../components/ui/Primitives';

const SOURCE_STYLES = {
  'Formula 1': 'bg-[#E10600] text-white',
  'The Race': 'bg-slate-900 dark:bg-white text-white dark:text-slate-950',
  Autosport: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30',
  'BBC Sport': 'bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 border border-yellow-500/30',
  'Sky Sports F1': 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30',
  'ESPN F1': 'bg-red-600/15 text-red-700 dark:text-red-300 border border-red-500/30',
  'The Guardian': 'bg-blue-600/15 text-blue-700 dark:text-blue-300 border border-blue-500/30',
  'Motorsport.com': 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30',
  RacingNews365: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
  RaceFans: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30',
  'F1i.com': 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30',
  'Motorsport Week': 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30',
  PlanetF1: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30',
  'Crash.net': 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/30',
  GPFans: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border border-fuchsia-500/30',
  'Total Motorsport': 'bg-lime-500/15 text-lime-700 dark:text-lime-300 border border-lime-500/30',
};

function formatRelativeTime(dateStr) {
  if (!dateStr) return 'Publication time unavailable';
  const ts = Date.parse(dateStr);
  if (Number.isNaN(ts)) return 'Publication time unavailable';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function ArticleThumbnail({ url, source, title, tall = false }) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <div
        className={`${
          tall ? 'h-56 sm:h-72 lg:h-full lg:min-h-[280px]' : 'h-44'
        } w-full bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-[#121826] dark:via-[#0D111A] dark:to-[#181D2B] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden`}
      >
        <Newspaper className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
        <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
          {source || 'Motorsport Wire'}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${
        tall ? 'h-56 sm:h-72 lg:h-full lg:min-h-[280px]' : 'h-44'
      } w-full overflow-hidden bg-slate-100 dark:bg-[#111622]`}
    >
      <img
        src={url}
        alt={title}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

function SourceBadge({ source }) {
  const cls =
    SOURCE_STYLES[source] ||
    'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-slate-200';
  return (
    <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 ${cls}`}>
      {source}
    </span>
  );
}

export default function NewsPage() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [feedUnavailable, setFeedUnavailable] = useState(false);
  const refreshInProgress = useRef(false);
  const requestId = useRef(0);

  const fetchNews = useCallback((forceRefresh = false) => {
    if (refreshInProgress.current) return;
    const id = ++requestId.current;
    if (forceRefresh) {
      refreshInProgress.current = true;
      setRefreshing(true);
    }

    apiClient
      .get('/news', {
        params: { limit: 84, refresh: forceRefresh || undefined },
        cacheTtlMs: 3000,
      })
      .then((res) => {
        if (id !== requestId.current) return;
        const unavailable = !res || res.status === 'unavailable';
        setFeedUnavailable(unavailable);
        if (!unavailable) {
          setArticles(res.articles || []);
          setLastUpdated(res.refreshed_at);
        }
      })
      .catch(() => {
        if (id === requestId.current) setFeedUnavailable(true);
      })
      .finally(() => {
        if (id !== requestId.current) return;
        refreshInProgress.current = false;
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    fetchNews(false);
    const timer = setInterval(() => fetchNews(false), 120000);
    return () => {
      clearInterval(timer);
      requestId.current += 1;
      refreshInProgress.current = false;
    };
  }, [fetchNews]);

  useEffect(() => {
    if (!lastUpdated || Date.now() - Date.parse(lastUpdated) < 300000) return;
    const timer = setTimeout(() => fetchNews(), 6000);
    return () => clearTimeout(timer);
  }, [fetchNews, lastUpdated]);

  const showHero = articles.length >= 4;
  const leadArticle = showHero ? articles[0] : null;
  const sideArticles = showHero ? articles.slice(1, 3) : [];
  const gridArticles = showHero ? articles.slice(3) : articles;

  return (
    <div className="space-y-8">
      <SectionHeader
        badge="Latest Headlines"
        title="Paddock News"
        subtitle="Breaking news, Grand Prix reports, driver market updates, and technical coverage from across the Formula 1 paddock."
        rightContent={
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Feed checked {formatRelativeTime(lastUpdated).toLowerCase()}
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchNews(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D111A] hover:border-slate-400 dark:hover:border-white/30 text-xs font-mono font-bold text-slate-800 dark:text-white transition-colors shrink-0 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#E10600] ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Syncing' : 'Refresh'}</span>
            </button>
          </div>
        }
      />

      {feedUnavailable && articles.length > 0 && (
        <p role="status" className="text-xs text-amber-800 dark:text-amber-300">Feed unavailable. Showing previously loaded stories.</p>
      )}

      {loading && articles.length === 0 ? (
        <div className="py-20 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          Loading latest Formula 1 stories...
        </div>
      ) : articles.length === 0 ? (
        <div role="status" className="py-20 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          {feedUnavailable ? 'News feeds are temporarily unavailable.' : 'No stories are available yet.'}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Lead & Top Stories */}
          {showHero && leadArticle && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <article className="lg:col-span-2 group rounded-2xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] overflow-hidden shadow-sm hover:shadow-md dark:shadow-none transition-all grid grid-cols-1 md:grid-cols-2">
                <a
                  href={leadArticle.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden"
                >
                  <ArticleThumbnail
                    url={leadArticle.thumbnail_url}
                    source={leadArticle.source}
                    title={leadArticle.title}
                    tall
                  />
                </a>
                <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <SourceBadge source={leadArticle.source} />
                      {leadArticle.category && (
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {leadArticle.category}
                        </span>
                      )}
                    </div>

                    <a
                      href={leadArticle.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-snug group-hover:underline">
                        {leadArticle.title}
                      </h2>
                    </a>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-4">
                      {leadArticle.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/[0.08] text-xs font-mono">
                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      {formatRelativeTime(leadArticle.pub_date)}
                    </span>
                    <a
                      href={leadArticle.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#C80500] dark:text-[#FF453A] font-bold hover:underline"
                    >
                      <span>Read Full Story</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>

              {/* Two Secondary Spotlights */}
              <div className="flex flex-col gap-5">
                {sideArticles.map((art, idx) => (
                  <article
                    key={art.link || `side-${idx}`}
                    className="group flex-1 rounded-2xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] p-4 shadow-sm hover:shadow-md dark:shadow-none transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <SourceBadge source={art.source} />
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {formatRelativeTime(art.pub_date)}
                        </span>
                      </div>

                      <a
                        href={art.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:underline">
                          {art.title}
                        </h3>
                      </a>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {art.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                      <span>{art.category || 'Paddock'}</span>
                      <a
                        href={art.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#C80500] dark:text-[#FF453A] font-bold hover:underline"
                      >
                        <span>Read</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Editorial Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {gridArticles.map((article, idx) => (
              <article
                key={article.link || idx}
                className="group hover-lift rounded-2xl border border-slate-300 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 bg-white dark:bg-[#0D111A] overflow-hidden shadow-sm hover:shadow-md dark:shadow-none flex flex-col justify-between"
              >
                <div>
                  <a
                    href={article.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block overflow-hidden"
                  >
                    <ArticleThumbnail
                      url={article.thumbnail_url}
                      source={article.source}
                      title={article.title}
                    />
                  </a>

                  <div className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <SourceBadge source={article.source} />
                      {article.category && (
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {article.category}
                        </span>
                      )}
                    </div>

                    <a
                      href={article.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:underline">
                        {article.title}
                      </h3>
                    </a>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {article.description}
                    </p>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5 text-[11px]">
                    <Clock className="w-3 h-3" />
                    <span>{formatRelativeTime(article.pub_date)}</span>
                  </span>

                  <a
                    href={article.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C80500] dark:text-[#FF453A] hover:underline font-bold flex items-center gap-1 text-xs"
                  >
                    <span>Read Full</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
