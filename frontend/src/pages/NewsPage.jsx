import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, Clock, ExternalLink, Search } from 'lucide-react';
import apiClient from '../api/client';
import { SectionHeader } from '../components/ui/Primitives';

const FALLBACK_NEWS = [
  {
    title: 'Kimi Antonelli & Mercedes seal 2026 World Championships in Abu Dhabi',
    link: 'https://www.autosport.com/',
    description:
      'Following 23 rounds of the 2026 active-aero regulations, Kimi Antonelli clinched the World Drivers Championship alongside Mercedes-AMG Petronas.',
    pub_date: '2026-12-06T18:15:00Z',
    source: 'Autosport',
    category: 'Race Reports',
    thumbnail_url: null,
  },
  {
    title: '2027 Grid Confirmed: 11 Teams Ready Ahead of Bahrain Testing',
    link: 'https://www.motorsport.com/',
    description:
      'Rookies Arvid Lindblad (Racing Bulls) and Rafael Câmara (Haas) join the 22-car grid alongside Audi and Cadillac works outfits ahead of February testing.',
    pub_date: '2026-12-07T09:30:00Z',
    source: 'Motorsport.com',
    category: 'Technical',
    thumbnail_url: null,
  },
  {
    title: '2027 Calendar Highlights: Portimão, Madring & Istanbul Park',
    link: 'https://www.bbc.co.uk/sport/formula1',
    description:
      'The 24-round 2027 schedule opens in Bahrain on March 14 and includes six Sprint weekends plus European classics.',
    pub_date: '2026-12-07T11:20:00Z',
    source: 'BBC Sport F1',
    category: 'Race Reports',
    thumbnail_url: null,
  },
  {
    title: 'Inside the 2026/2027 Active Aero & Straight Mode Energy Rules',
    link: 'https://www.autosport.com/',
    description:
      'Technical breakdown of active front and rear wing elements, 50/50 hybrid electrical deployment, and manual override overtaking.',
    pub_date: '2026-12-05T14:00:00Z',
    source: 'Autosport',
    category: 'Technical',
    thumbnail_url: null,
  },
  {
    title: 'FIA clarifies aerodynamic deployment corridors for 2027 specification',
    link: 'https://www.autosport.com/f1/news/fia-2026-active-aero-rules/',
    description:
      'The World Motor Sport Council ratifies technical directives defining baseline deployment modes for front and rear active aero wings.',
    pub_date: '2026-11-28T12:00:00Z',
    source: 'Motorsport.com',
    category: 'Regulations',
    thumbnail_url: null,
  },
  {
    title: 'Audi & Cadillac finalize power unit test bench milestones for 2027',
    link: 'https://www.autosport.com/',
    description:
      'Works power unit programmes complete winter dyno sign-offs ahead of February pre-season testing in Sakhir.',
    pub_date: '2026-12-04T09:30:00Z',
    source: 'Autosport',
    category: 'Transfers',
    thumbnail_url: null,
  },
];

export default function NewsPage() {
  const [articles, setArticles] = useState(FALLBACK_NEWS);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkedUrls, setBookmarkedUrls] = useState(() => {
    try {
      const saved = localStorage.getItem('pitwall_bookmarks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let isMounted = true;
    apiClient
      .get('/news?limit=25')
      .then((res) => {
        if (isMounted && res?.articles?.length > 0) {
          setArticles(res.articles);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleBookmark = (url) => {
    setBookmarkedUrls((prev) => {
      const next = prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url];
      try {
        localStorage.setItem('pitwall_bookmarks', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const filteredArticles = useMemo(() => {
    return articles.filter((item) => {
      if (selectedCategory === 'BOOKMARKS') {
        return bookmarkedUrls.includes(item.link);
      }
      if (selectedCategory !== 'ALL' && item.category && item.category !== selectedCategory) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          item.title?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q) ||
          item.source?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [articles, selectedCategory, searchQuery, bookmarkedUrls]);

  return (
    <div className="space-y-8">
      <SectionHeader
        badge="Paddock Wire • RSS Feeds"
        subtitle="Aggregated Formula 1 race reports, technical briefings, regulation updates, and driver news."
        title="Paddock News & Technical Feeds"
        rightContent={
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search news & reports..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg pl-9 pr-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#E10600]"
            />
          </div>
        }
      />

      {/* Category Filter Row */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
        {['ALL', 'Race Reports', 'Technical', 'Regulations', 'Transfers', 'BOOKMARKS'].map((cat) => {
          const isBookmarks = cat === 'BOOKMARKS';
          const count = isBookmarks ? bookmarkedUrls.length : null;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#E10600] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isBookmarks && <Bookmark className="w-3.5 h-3.5" />}
              <span>{cat}</span>
              {count !== null && <span className="opacity-80">({count})</span>}
            </button>
          );
        })}
      </div>

      {/* Clean Hairline News Grid */}
      {filteredArticles.length === 0 ? (
        <div className="py-16 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          No articles found matching the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
          {filteredArticles.map((article, idx) => {
            const isBookmarked = bookmarkedUrls.includes(article.link);
            return (
              <article
                key={article.link || idx}
                className="border-t border-slate-200 dark:border-white/[0.1] pt-4 flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600]">
                      {article.source}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(article.link)}
                      className="text-slate-400 hover:text-amber-500 transition-colors"
                      title={isBookmarked ? 'Remove Bookmark' : 'Save Article'}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-[#E10600] transition-colors line-clamp-2 leading-snug">
                    {article.title}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {article.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/60 dark:border-white/[0.06]">
                  <span className="flex items-center gap-1.5 text-[11px]">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(article.pub_date).toLocaleDateString()}</span>
                  </span>

                  <a
                    href={article.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#E10600] hover:underline font-bold flex items-center gap-1 text-xs"
                  >
                    <span>Read Full</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
