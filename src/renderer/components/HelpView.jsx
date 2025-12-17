import React from 'react';
import './HelpView.css';

const HelpView = () => {
    const shortcuts = [
        { key: 'Ctrl/Cmd + Enter', desc: 'Start Session / Analyze Screen' },
        { key: 'Ctrl/Cmd + [', desc: 'Previous Response' },
        { key: 'Ctrl/Cmd + ]', desc: 'Next Response' },
        { key: 'Ctrl/Cmd + \\', desc: 'Toggle Visibility' },
        { key: 'Ctrl/Cmd + M', desc: 'Toggle Click-Through Mode' },
        { key: 'Ctrl/Cmd + Shift + E', desc: 'Emergency Erase' },
    ];

    return (
        <div className="help-view">
            <div className="help-section">
                <h3>Keyboard Shortcuts</h3>
                <div className="shortcuts-grid">
                    {shortcuts.map((s, i) => (
                        <div key={i} className="shortcut-item">
                            <span className="shortcut-key">{s.key}</span>
                            <span className="shortcut-desc">{s.desc}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="help-section">
                <h3>About</h3>
                <p>Cheating Daddy is your AI assistant for interviews, meetings, and exams.</p>
                <p>Version: {window.electron.app.getVersion ? '1.0.0' : 'Unknown'}</p>
                <button
                    className="link-button"
                    onClick={() => window.electron.app.openExternal('https://cheatingdaddy.com')}
                >
                    Visit Website
                </button>
            </div>
        </div>
    );
};

export default HelpView;
