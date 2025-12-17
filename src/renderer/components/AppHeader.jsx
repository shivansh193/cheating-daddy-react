import React, { useState, useEffect } from 'react';
import { UpdateIcon, HistoryIcon, SettingsIcon, HelpIcon, CloseIcon } from './Icons';
import './AppHeader.css';

const AppHeader = ({
    currentView,
    statusText,
    startTime,
    isClickThrough,
    onCustomizeClick,
    onHelpClick,
    onHistoryClick,
    onCloseClick,
    onBackClick,
    onHideToggleClick
}) => {
    const [updateAvailable, setUpdateAvailable] = useState(false);
    const [elapsedTime, setElapsedTime] = useState('');

    useEffect(() => {
        const checkForUpdates = async () => {
            try {
                const currentVersion = await window.electron.app.getVersion();
                const response = await fetch('https://raw.githubusercontent.com/sohzm/cheating-daddy/refs/heads/master/package.json');
                if (!response.ok) return;

                const remotePackage = await response.json();
                const remoteVersion = remotePackage.version;

                if (isNewerVersion(remoteVersion, currentVersion)) {
                    setUpdateAvailable(true);
                }
            } catch (err) {
                console.log('Update check failed:', err.message);
            }
        };

        checkForUpdates();
    }, []);

    useEffect(() => {
        let interval;
        if (currentView === 'assistant' && startTime) {
            const updateTimer = () => {
                const elapsed = Math.floor((Date.now() - startTime) / 1000);
                if (elapsed >= 60) {
                    const minutes = Math.floor(elapsed / 60);
                    const seconds = elapsed % 60;
                    setElapsedTime(`${minutes}m ${seconds}s`);
                } else {
                    setElapsedTime(`${elapsed}s`);
                }
            };

            updateTimer();
            interval = setInterval(updateTimer, 1000);
        } else {
            setElapsedTime('');
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [currentView, startTime]);

    const isNewerVersion = (remote, current) => {
        const remoteParts = remote.split('.').map(Number);
        const currentParts = current.split('.').map(Number);

        for (let i = 0; i < Math.max(remoteParts.length, currentParts.length); i++) {
            const r = remoteParts[i] || 0;
            const c = currentParts[i] || 0;
            if (r > c) return true;
            if (r < c) return false;
        }
        return false;
    };

    const openUpdatePage = async () => {
        await window.electron.app.openExternal('https://cheatingdaddy.com');
    };

    const getViewTitle = () => {
        const titles = {
            onboarding: 'Welcome to Cheating Daddy',
            main: 'Cheating Daddy',
            customize: 'Customize',
            help: 'Help & Shortcuts',
            history: 'Conversation History',
            advanced: 'Advanced Tools',
            assistant: 'Cheating Daddy',
        };
        return titles[currentView] || 'Cheating Daddy';
    };

    const isNavigationView = () => {
        const navigationViews = ['customize', 'help', 'history', 'advanced'];
        return navigationViews.includes(currentView);
    };

    const isMac = navigator.userAgent.includes('Mac');

    return (
        <div className="header">
            <div className="header-title">{getViewTitle()}</div>
            <div className="header-actions">
                {currentView === 'assistant' && (
                    <>
                        <span>{elapsedTime}</span>
                        <span>{statusText}</span>
                        {isClickThrough && <span className="click-through-indicator">click-through</span>}
                    </>
                )}

                {currentView === 'main' && (
                    <>
                        {updateAvailable && (
                            <button className="update-button" onClick={openUpdatePage}>
                                <UpdateIcon />
                                Update available
                            </button>
                        )}
                        <button className="icon-button" onClick={onHistoryClick}>
                            <HistoryIcon />
                        </button>
                        <button className="icon-button" onClick={onCustomizeClick}>
                            <SettingsIcon />
                        </button>
                        <button className="icon-button" onClick={onHelpClick}>
                            <HelpIcon />
                        </button>
                    </>
                )}

                {currentView === 'assistant' ? (
                    <>
                        <button onClick={onHideToggleClick} className="button">
                            Hide&nbsp;&nbsp;<span className="key" style={{ pointerEvents: 'none' }}>{isMac ? 'Cmd' : 'Ctrl'}</span>
                            &nbsp;&nbsp;<span className="key">\</span>
                        </button>
                        <button onClick={onCloseClick} className="icon-button window-close">
                            <CloseIcon />
                        </button>
                    </>
                ) : (
                    <button
                        onClick={isNavigationView() ? onBackClick : onCloseClick}
                        className="icon-button window-close"
                    >
                        <CloseIcon />
                    </button>
                )}
            </div>
        </div>
    );
};

export default AppHeader;
