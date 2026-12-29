import React from 'react';
import { HelpCircle, Home, Maximize2, Minimize2, Music, Settings } from 'lucide-react';

export default function Navbar({
  activeView,
  onSelectView,
  isFullscreen,
  onToggleFullscreen,
}) {
  return (
    <header className="navbar">
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          <Music size={19} strokeWidth={2.4} />
        </div>
        <h1 className="brand-name">Air Piano AI</h1>
        <span className="brand-tag">Studio</span>
      </div>

      <nav className="nav-links" aria-label="Primary navigation">
        <button
          type="button"
          className={`nav-btn ${activeView === 'home' ? 'active' : ''}`}
          onClick={() => onSelectView('home')}
        >
          <Home size={16} />
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`nav-btn ${activeView === 'guide' ? 'active' : ''}`}
          onClick={() => onSelectView('guide')}
        >
          <HelpCircle size={16} />
          <span>How to Play</span>
        </button>

        <button
          type="button"
          className={`nav-btn ${activeView === 'settings' ? 'active' : ''}`}
          onClick={() => onSelectView('settings')}
        >
          <Settings size={16} />
          <span>Settings</span>
        </button>

        <button
          type="button"
          className="nav-btn"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen Studio'}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
        </button>
      </nav>
    </header>
  );
}
