import React, { useState, useEffect } from 'react';
import { useStorage } from '../contexts/StorageContext';
import './MainView.css';

const MainView = ({ onStart }) => {
    const { apiKey, saveApiKey } = useStorage();
    const [inputValue, setInputValue] = useState('');
    const [showError, setShowError] = useState(false);
    const [isInitializing, setIsInitializing] = useState(false);

    useEffect(() => {
        setInputValue(apiKey || '');
    }, [apiKey]);

    useEffect(() => {
        const handleSessionInitializing = (initializing) => {
            setIsInitializing(initializing);
        };

        window.electron.events.onSessionInitializing(handleSessionInitializing);

        return () => {
            window.electron.events.removeAllListeners('session-initializing');
        };
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            const isMac = navigator.userAgent.includes('Mac');
            const isStartShortcut = isMac ? e.metaKey && e.key === 'Enter' : e.ctrlKey && e.key === 'Enter';

            if (isStartShortcut) {
                e.preventDefault();
                handleStartClick();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [inputValue, isInitializing]); // Dependencies for handleStartClick context

    const handleInputChange = async (e) => {
        const value = e.target.value;
        setInputValue(value);
        await saveApiKey(value);
        if (showError) {
            setShowError(false);
        }
    };

    const handleStartClick = () => {
        if (isInitializing) return;

        if (!inputValue.trim()) {
            triggerError();
            return;
        }
        onStart();
    };

    const triggerError = () => {
        setShowError(true);
        setTimeout(() => {
            setShowError(false);
        }, 1000);
    };

    const handleAPIKeyHelp = async () => {
        await window.electron.app.openExternal('https://aistudio.google.com/app/apikey');
    };

    const isMac = navigator.userAgent.includes('Mac');
    const shortcutText = isMac ? 'Cmd+Enter' : 'Ctrl+Enter';

    return (
        <div className="main-view-container">
            <div className="welcome">Welcome</div>

            <div className="input-group">
                <input
                    type="password"
                    placeholder="Enter your Gemini API Key"
                    value={inputValue}
                    onChange={handleInputChange}
                    className={showError ? 'api-key-error' : ''}
                />
                <button
                    onClick={handleStartClick}
                    className={`start-button ${isInitializing ? 'initializing' : ''}`}
                    disabled={isInitializing}
                >
                    Start <span className="shortcut-hint">{shortcutText}</span>
                </button>
            </div>
            <p className="description">
                dont have an api key?
                <span onClick={handleAPIKeyHelp} className="link">get one here</span>
            </p>
        </div>
    );
};

export default MainView;
