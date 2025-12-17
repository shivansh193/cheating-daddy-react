import React, { useState, useEffect } from 'react';
import { useStorage } from '../contexts/StorageContext';
import './HistoryView.css';

const HistoryView = () => {
    const [sessions, setSessions] = useState([]);

    useEffect(() => {
        const loadSessions = async () => {
            const allSessions = await window.electron.storage.getAllSessions();
            setSessions(allSessions || []);
        };
        loadSessions();
    }, []);

    const handleDelete = async (id) => {
        await window.electron.storage.deleteSession(id);
        setSessions(prev => prev.filter(s => s.id !== id));
    };

    return (
        <div className="history-view">
            {sessions.length === 0 ? (
                <div className="empty-state">No history found.</div>
            ) : (
                <div className="sessions-list">
                    {sessions.map(session => (
                        <div key={session.id} className="session-item">
                            <div className="session-info">
                                <div className="session-date">{new Date(session.timestamp).toLocaleString()}</div>
                                <div className="session-profile">{session.profile || 'Unknown Profile'}</div>
                            </div>
                            <button
                                className="delete-btn"
                                onClick={() => handleDelete(session.id)}
                            >
                                Delete
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default HistoryView;
