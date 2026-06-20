import React, { useState, useContext } from 'react';
import { StorageProvider, StorageContext } from './context/StorageContext';

// Import CSS
import './css/Theme.css';
import './css/App.css';
import './css/Scorer.css';
import './css/Components.css';

// Import Screens
import Dashboard from './screens/Dashboard';
import TeamManager from './screens/TeamManager';
import MatchSetup from './screens/MatchSetup';
import ScorerScreen from './screens/ScorerScreen';
import HistoryScreen from './screens/HistoryScreen';
import TournamentScreen from './screens/TournamentScreen';

function AppContent() {
  const [screen, setScreen] = useState('dashboard');
  
  // Navigation parameter states (to pass data across screens)
  const [selectedMatchId, setSelectedMatchId] = useState(null);
  const [selectedTournamentId, setSelectedTournamentId] = useState(null);
  const [tournamentFixture, setTournamentFixture] = useState(null);

  const { ongoingMatch } = useContext(StorageContext);

  const renderActiveScreen = () => {
    switch (screen) {
      case 'dashboard':
        return (
          <Dashboard 
            setScreen={setScreen} 
            setSelectedMatchId={setSelectedMatchId} 
            setSelectedTournamentId={setSelectedTournamentId}
          />
        );
      case 'setup':
        return (
          <MatchSetup 
            setScreen={setScreen} 
            tournamentFixture={tournamentFixture}
          />
        );
      case 'scorer':
        return (
          <ScorerScreen 
            setScreen={setScreen} 
            setSelectedMatchId={setSelectedMatchId}
          />
        );
      case 'teams':
        return <TeamManager />;
      case 'history':
        return (
          <HistoryScreen 
            selectedMatchId={selectedMatchId}
            setSelectedMatchId={setSelectedMatchId}
          />
        );
      case 'tournaments':
        return (
          <TournamentScreen 
            selectedTournamentId={selectedTournamentId}
            setSelectedTournamentId={setSelectedTournamentId}
            setScreen={setScreen}
            setTournamentFixture={setTournamentFixture}
          />
        );
      default:
        return <Dashboard setScreen={setScreen} />;
    }
  };

  const navigateToTab = (tabName) => {
    // Clear setup configurations when switching tabs
    if (tabName !== 'setup') {
      setTournamentFixture(null);
    }
    setScreen(tabName);
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="logo-container" onClick={() => navigateToTab('dashboard')} style={{ cursor: 'pointer' }}>
          <img src="/logo.png" alt="GullyScore Logo" className="logo-header-img" />
          <span className="logo-text">Gully<span className="logo-text-accent">Score</span></span>
        </div>
        
        {ongoingMatch && screen !== 'scorer' && (
          <div className="ongoing-badge" onClick={() => navigateToTab('scorer')}>
            <span className="ongoing-dot" />
            <span>Live Scoring</span>
          </div>
        )}
      </header>

      {/* Screen Body */}
      <main className="main-content">
        {renderActiveScreen()}
      </main>

      {/* Bottom Navigation Menu */}
      <nav className="bottom-nav">
        <button 
          className={`nav-item ${screen === 'dashboard' ? 'active' : ''}`}
          onClick={() => navigateToTab('dashboard')}
        >
          <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span>Dashboard</span>
        </button>

        <button 
          className={`nav-item ${screen === 'teams' ? 'active' : ''}`}
          onClick={() => navigateToTab('teams')}
        >
          <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <span>Teams</span>
        </button>

        <button 
          className={`nav-item ${screen === 'history' ? 'active' : ''}`}
          onClick={() => navigateToTab('history')}
        >
          <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
          </svg>
          <span>History</span>
        </button>

        <button 
          className={`nav-item ${screen === 'tournaments' ? 'active' : ''}`}
          onClick={() => navigateToTab('tournaments')}
        >
          <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5a2 2 0 10-2 2h2zm-2 4h4M6 20h12a2 2 0 002-2V9a2 2 0 00-2-2H6a2 2 0 00-2 2v9a2 2 0 002 2z" />
          </svg>
          <span>Tourneys</span>
        </button>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <StorageProvider>
      <AppContent />
    </StorageProvider>
  );
}
