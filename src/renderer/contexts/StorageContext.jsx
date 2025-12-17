import React, { createContext, useContext, useState, useEffect } from 'react';

const StorageContext = createContext();

export const useStorage = () => useContext(StorageContext);

export const StorageProvider = ({ children }) => {
    const [config, setConfig] = useState({});
    const [preferences, setPreferences] = useState({});
    const [apiKey, setApiKey] = useState('');
    const [loading, setLoading] = useState(true);

    const refreshStorage = async () => {
        try {
            const [newConfig, newPrefs, newApiKey] = await Promise.all([
                window.electron.storage.getConfig(),
                window.electron.storage.getPreferences(),
                window.electron.storage.getApiKey()
            ]);
            setConfig(newConfig || {});
            setPreferences(newPrefs || {});
            setApiKey(newApiKey || '');
        } catch (error) {
            console.error('Error refreshing storage:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshStorage();
    }, []);

    const updateConfig = async (key, value) => {
        await window.electron.storage.updateConfig(key, value);
        await refreshStorage();
    };

    const updatePreference = async (key, value) => {
        await window.electron.storage.updatePreference(key, value);
        await refreshStorage();
    };

    const saveApiKey = async (key) => {
        await window.electron.storage.setApiKey(key);
        setApiKey(key);
    };

    return (
        <StorageContext.Provider value={{
            config,
            preferences,
            apiKey,
            loading,
            refreshStorage,
            updateConfig,
            updatePreference,
            saveApiKey
        }}>
            {children}
        </StorageContext.Provider>
    );
};
