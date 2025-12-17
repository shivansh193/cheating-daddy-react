import React, { useState, useEffect } from 'react';
import { useStorage } from '../contexts/StorageContext';
import { useTheme } from '../contexts/ThemeContext';
import './CustomizeView.css';

const CustomizeView = () => {
    const { preferences, updatePreference, config, updateConfig, refreshStorage } = useStorage();
    const { themes, changeTheme, applyTheme } = useTheme();

    const [activeSection, setActiveSection] = useState('profile');
    const [keybinds, setKeybinds] = useState({});
    const [recordingKey, setRecordingKey] = useState(null);

    useEffect(() => {
        const loadKeybinds = async () => {
            const binds = await window.electron.storage.getKeybinds();
            if (binds) setKeybinds(binds);
        };
        loadKeybinds();
    }, []);

    const sections = [
        { id: 'profile', name: 'Profile', icon: 'user' },
        { id: 'appearance', name: 'Appearance', icon: 'display' },
        { id: 'audio', name: 'Audio', icon: 'mic' },
        { id: 'language', name: 'Language', icon: 'globe' },
        { id: 'capture', name: 'Capture', icon: 'camera' },
        { id: 'keyboard', name: 'Keyboard', icon: 'keyboard' },
        { id: 'search', name: 'Search', icon: 'search' },
        { id: 'advanced', name: 'Advanced', icon: 'warning', danger: true },
    ];

    const profiles = [
        { value: 'interview', name: 'Job Interview', description: 'Get help with answering interview questions' },
        { value: 'sales', name: 'Sales Call', description: 'Assist with sales conversations and objection handling' },
        { value: 'meeting', name: 'Business Meeting', description: 'Support for professional meetings and discussions' },
        { value: 'presentation', name: 'Presentation', description: 'Help with presentations and public speaking' },
        { value: 'negotiation', name: 'Negotiation', description: 'Guidance for business negotiations and deals' },
        { value: 'exam', name: 'Exam Assistant', description: 'Academic assistance for test-taking and exam questions' },
    ];

    const languages = [
        { value: 'en-US', name: 'English (US)' },
        { value: 'en-GB', name: 'English (UK)' },
        // ... add other languages as needed
    ];

    const handleProfileChange = (e) => {
        updatePreference('profile', e.target.value);
    };

    const handleThemeChange = (e) => {
        changeTheme(e.target.value);
    };

    const handleTransparencyChange = (e) => {
        const val = parseFloat(e.target.value);
        updatePreference('backgroundTransparency', val);
        applyTheme(preferences.theme || 'dark', val);
    };

    const handleKeybindRecord = (action) => {
        setRecordingKey(action);
    };

    const handleKeyDown = async (e) => {
        if (!recordingKey) return;
        e.preventDefault();
        e.stopPropagation();

        const modifiers = [];
        if (e.ctrlKey) modifiers.push('Ctrl');
        if (e.metaKey) modifiers.push('Cmd');
        if (e.altKey) modifiers.push('Alt');
        if (e.shiftKey) modifiers.push('Shift');

        let key = e.key.toUpperCase();
        if (key === 'CONTROL' || key === 'META' || key === 'ALT' || key === 'SHIFT') return;
        if (key === ' ') key = 'Space';

        const shortcut = [...modifiers, key].join('+');

        const newKeybinds = { ...keybinds, [recordingKey]: shortcut };
        setKeybinds(newKeybinds);
        await window.electron.storage.setKeybinds(newKeybinds);
        await window.electron.app.updateKeybinds(newKeybinds);
        setRecordingKey(null);
    };

    useEffect(() => {
        if (recordingKey) {
            window.addEventListener('keydown', handleKeyDown);
            return () => window.removeEventListener('keydown', handleKeyDown);
        }
    }, [recordingKey]);

    const renderSectionContent = () => {
        switch (activeSection) {
            case 'profile':
                return (
                    <div className="settings-section">
                        <div className="form-group">
                            <label className="form-label">Profile</label>
                            <select
                                className="form-control"
                                value={preferences.profile || 'interview'}
                                onChange={handleProfileChange}
                            >
                                {profiles.map(p => (
                                    <option key={p.value} value={p.value}>{p.name}</option>
                                ))}
                            </select>
                            <div className="form-description">
                                {profiles.find(p => p.value === (preferences.profile || 'interview'))?.description}
                            </div>
                        </div>
                        <div className="form-group" style={{ marginTop: '16px' }}>
                            <label className="form-label">Custom Prompt</label>
                            <textarea
                                className="form-control"
                                rows="6"
                                value={preferences.customPrompt || ''}
                                onChange={(e) => updatePreference('customPrompt', e.target.value)}
                                placeholder="Add custom instructions for the AI..."
                            />
                        </div>
                    </div>
                );
            case 'appearance':
                return (
                    <div className="settings-section">
                        <div className="form-group">
                            <label className="form-label">Theme</label>
                            <select
                                className="form-control"
                                value={preferences.theme || 'dark'}
                                onChange={handleThemeChange}
                            >
                                {Object.keys(themes).map(t => (
                                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group" style={{ marginTop: '16px' }}>
                            <label className="form-label">Transparency: {Math.round((preferences.backgroundTransparency || 0.8) * 100)}%</label>
                            <input
                                type="range"
                                min="0.1"
                                max="1"
                                step="0.05"
                                value={preferences.backgroundTransparency || 0.8}
                                onChange={handleTransparencyChange}
                                className="slider-input"
                            />
                        </div>
                    </div>
                );
            case 'keyboard':
                return (
                    <div className="settings-section">
                        <table className="keybinds-table">
                            <thead>
                                <tr>
                                    <th>Action</th>
                                    <th>Shortcut</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(keybinds).map(([action, shortcut]) => (
                                    <tr key={action}>
                                        <td className="action-name">{action}</td>
                                        <td>
                                            <button
                                                className={`keybind-input ${recordingKey === action ? 'recording' : ''}`}
                                                onClick={() => handleKeybindRecord(action)}
                                            >
                                                {recordingKey === action ? 'Press keys...' : shortcut}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                );
            case 'advanced':
                return (
                    <div className="settings-section">
                        <div className="form-group">
                            <label className="form-label">Clear Data</label>
                            <div className="form-description">
                                Remove all stored data including API keys, history, and preferences.
                            </div>
                            <button
                                className="danger-button"
                                onClick={async () => {
                                    if (confirm('Are you sure you want to clear all data?')) {
                                        await window.electron.storage.clearAll();
                                        await refreshStorage();
                                    }
                                }}
                                style={{ marginTop: '8px' }}
                            >
                                Clear All Data
                            </button>
                        </div>
                    </div>
                );
            default:
                return <div className="settings-section">Coming soon...</div>;
        }
    };

    return (
        <div className="customize-view">
            <div className="settings-sidebar">
                {sections.map(section => (
                    <button
                        key={section.id}
                        className={`sidebar-item ${activeSection === section.id ? 'active' : ''} ${section.danger ? 'danger' : ''}`}
                        onClick={() => setActiveSection(section.id)}
                    >
                        {section.name}
                    </button>
                ))}
            </div>
            <div className="settings-content">
                <div className="content-header">
                    {sections.find(s => s.id === activeSection)?.name}
                </div>
                {renderSectionContent()}
            </div>
        </div>
    );
};

export default CustomizeView;
