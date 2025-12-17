import React, { useState, useEffect, useCallback } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { StorageProvider, useStorage } from './contexts/StorageContext';
import { useCapture } from './hooks/useCapture';
import AppHeader from './components/AppHeader';
import MainView from './components/MainView';
import AssistantView from './components/AssistantView';
import CustomizeView from './components/CustomizeView';
import HelpView from './components/HelpView';
import HistoryView from './components/HistoryView';
import OnboardingView from './components/OnboardingView';
import './App.css';

const AppContent = () => {
    const { config, loading: storageLoading } = useStorage();
    const { startCapture, stopCapture } = useCapture();

    const [currentView, setCurrentView] = useState('main');
    const [statusText, setStatusText] = useState('');
    const [startTime, setStartTime] = useState(null);
    const [isClickThrough, setIsClickThrough] = useState(false);
    const [responses, setResponses] = useState([]);
    const [currentResponseIndex, setCurrentResponseIndex] = useState(-1);
    const [layoutMode, setLayoutMode] = useState('normal');

    // Initialize view based on storage
    useEffect(() => {
        if (!storageLoading) {
            if (config.onboarded === false) {
                setCurrentView('onboarding');
            }
            if (config.layout) {
                setLayoutMode(config.layout);
            }
        }
    }, [storageLoading, config]);

    // IPC Listeners
    useEffect(() => {
        const handleNewResponse = (response) => {
            setResponses(prev => [...prev, response]);
            setCurrentResponseIndex(prev => prev + 1);
        };

        const handleUpdateResponse = (response) => {
            setResponses(prev => {
                if (prev.length === 0) return [response];
                const newResponses = [...prev];
                newResponses[newResponses.length - 1] = response;
                return newResponses;
            });
        };

        const handleUpdateStatus = (status) => {
            setStatusText(status);
        };

        const handleClickThroughToggled = (enabled) => {
            setIsClickThrough(enabled);
        };

        const handleReconnectFailed = (data) => {
            setResponses(prev => [...prev, data.message]);
        };

        window.electron.events.onNewResponse(handleNewResponse);
        window.electron.events.onUpdateResponse(handleUpdateResponse);
        window.electron.events.onUpdateStatus(handleUpdateStatus);
        window.electron.events.onClickThroughToggled(handleClickThroughToggled);
        window.electron.events.onReconnectFailed(handleReconnectFailed);

        return () => {
            window.electron.events.removeAllListeners('new-response');
            window.electron.events.removeAllListeners('update-response');
            window.electron.events.removeAllListeners('update-status');
            window.electron.events.removeAllListeners('click-through-toggled');
            window.electron.events.removeAllListeners('reconnect-failed');
        };
    }, []);

    // Notify main process of view changes
    useEffect(() => {
        window.electron.app.viewChanged(currentView);
        window.electron.app.updateSizes(currentView, layoutMode);
    }, [currentView, layoutMode]);

    // Handle shortcuts
    useEffect(() => {
        const handleShortcut = (shortcut) => {
            if (shortcut === 'ctrl+enter' || shortcut === 'cmd+enter') {
                if (currentView === 'main') {
                    handleStart();
                } else if (currentView === 'assistant') {
                    // Trigger capture via useCapture hook
                    // Since we can't easily access the hook method from here without context or ref,
                    // we might need to expose it or use a global event.
                    // A simple way is to dispatch a custom event that AssistantView listens to.
                    window.dispatchEvent(new CustomEvent('trigger-screen-analysis'));
                }
            }
        };

        window.electron.events.onShortcutTriggered(handleShortcut);
        return () => window.electron.events.removeAllListeners('shortcut-triggered');
    }, [currentView]); // Re-bind when view changes to capture correct state if needed

    // Layout mode effect
    useEffect(() => {
        if (layoutMode === 'compact') {
            document.documentElement.classList.add('compact-layout');
        } else {
            document.documentElement.classList.remove('compact-layout');
        }
    }, [layoutMode]);

    const handleStart = async () => {
        setStartTime(Date.now());
        setCurrentView('assistant');
        startCapture();

        const apiKey = await window.electron.storage.getApiKey();
        const prefs = await window.electron.storage.getPreferences();

        await window.electron.gemini.initialize(
            apiKey,
            prefs.customPrompt || '',
            prefs.profile || 'interview',
            'en-US' // TODO: Get language from prefs
        );
    };

    const handleClose = async () => {
        if (['customize', 'help', 'history'].includes(currentView)) {
            setCurrentView('main');
        } else if (currentView === 'assistant') {
            stopCapture();
            await window.electron.gemini.closeSession();
            setCurrentView('main');
        } else {
            await window.electron.app.quit();
        }
    };

    // Navigation logic
    const handleNavigate = useCallback((direction) => {
        setCurrentResponseIndex(prev => {
            const newIndex = prev + direction;
            if (newIndex >= 0 && newIndex < responses.length) {
                return newIndex;
            }
            return prev;
        });
    }, [responses.length]);

    // IPC Listeners for navigation
    useEffect(() => {
        const handlePrev = () => handleNavigate(-1);
        const handleNext = () => handleNavigate(1);

        window.electron.events.onNavigatePreviousResponse(handlePrev);
        window.electron.events.onNavigateNextResponse(handleNext);

        return () => {
            window.electron.events.removeAllListeners('navigate-previous-response');
            window.electron.events.removeAllListeners('navigate-next-response');
        };
    }, [handleNavigate]);

    const renderView = () => {
        switch (currentView) {
            case 'onboarding':
                return <OnboardingView onComplete={() => setCurrentView('main')} />;
            case 'main':
                return <MainView onStart={handleStart} />;
            case 'assistant':
                return (
                    <AssistantView
                        responses={responses}
                        currentResponseIndex={currentResponseIndex}
                        onNavigate={handleNavigate}
                    />
                );
            case 'customize':
                return <CustomizeView />;
            case 'help':
                return <HelpView />;
            case 'history':
                return <HistoryView />;
            default:
                return <div>Unknown View</div>;
        }
    };

    if (storageLoading) return <div>Loading...</div>;

    return (
        <div className="container">
            <AppHeader
                currentView={currentView}
                statusText={statusText}
                startTime={startTime}
                isClickThrough={isClickThrough}
                onCustomizeClick={() => setCurrentView('customize')}
                onHelpClick={() => setCurrentView('help')}
                onHistoryClick={() => setCurrentView('history')}
                onCloseClick={handleClose}
                onBackClick={() => setCurrentView('main')}
                onHideToggleClick={() => window.electron.app.toggleWindowVisibility()}
            />
            <div className={`main-content ${currentView}-view`}>
                <div className="view-container">
                    {renderView()}
                </div>
            </div>
        </div>
    );
};

function App() {
    return (
        <StorageProvider>
            <ThemeProvider>
                <AppContent />
            </ThemeProvider>
        </StorageProvider>
    );
}

export default App;
