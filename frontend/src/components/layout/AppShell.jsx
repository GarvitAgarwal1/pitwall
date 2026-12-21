import React from 'react';
import TopHeader, { Brand, PageLink } from './TopHeader';

export default function AppShell({ activeTab = 'home', onSelectTab, theme, onToggleTheme, children }) {
  return <div className="pw-site" data-page={activeTab}>
    <a className="pw-skip" href="#content">Skip to content</a>
    <TopHeader activeTab={activeTab} theme={theme} onToggleTheme={onToggleTheme} onNavigate={onSelectTab} />
    <main id="content" key={activeTab} className={activeTab === 'home' ? 'pw-home' : 'pw-wrap pw-page'}>
      {children}
    </main>
    <footer className="pw-footer">
      <div className="pw-wrap">
        <Brand onNavigate={onSelectTab} />
        <span>Independent Formula 1 coverage. Unofficial and unaffiliated with Formula 1.</span>
        <nav aria-label="Footer">
          {['calendar', 'teams', 'guide', 'settings'].map(id => <PageLink key={id} id={id} onNavigate={onSelectTab} />)}
        </nav>
      </div>
    </footer>
  </div>;
}

export { AppShell };
