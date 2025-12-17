const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
    // Gemini API
    gemini: {
        initialize: (apiKey, customPrompt, profile, language) =>
            ipcRenderer.invoke('initialize-gemini', apiKey, customPrompt, profile, language),
        sendText: (text) => ipcRenderer.invoke('send-text-message', text),
        sendAudio: (data, mimeType) => ipcRenderer.invoke('send-audio-content', { data, mimeType }),
        sendMicAudio: (data, mimeType) => ipcRenderer.invoke('send-mic-audio-content', { data, mimeType }),
        sendImage: (data, prompt) => ipcRenderer.invoke('send-image-content', { data, prompt }),
        closeSession: () => ipcRenderer.invoke('close-session'),
        startNewSession: () => ipcRenderer.invoke('start-new-session'),
        getCurrentSession: () => ipcRenderer.invoke('get-current-session'),
    },

    // Capture API
    capture: {
        startMacOSAudio: () => ipcRenderer.invoke('start-macos-audio'),
        stopMacOSAudio: () => ipcRenderer.invoke('stop-macos-audio'),
    },

    // Storage API
    storage: {
        getConfig: () => ipcRenderer.invoke('storage:get-config'),
        setConfig: (config) => ipcRenderer.invoke('storage:set-config', config),
        updateConfig: (key, value) => ipcRenderer.invoke('storage:update-config', key, value),

        getCredentials: () => ipcRenderer.invoke('storage:get-credentials'),
        setCredentials: (creds) => ipcRenderer.invoke('storage:set-credentials', creds),
        getApiKey: () => ipcRenderer.invoke('storage:get-api-key'),
        setApiKey: (key) => ipcRenderer.invoke('storage:set-api-key', key),

        getPreferences: () => ipcRenderer.invoke('storage:get-preferences'),
        setPreferences: (prefs) => ipcRenderer.invoke('storage:set-preferences', prefs),
        updatePreference: (key, value) => ipcRenderer.invoke('storage:update-preference', key, value),

        getKeybinds: () => ipcRenderer.invoke('storage:get-keybinds'),
        setKeybinds: (binds) => ipcRenderer.invoke('storage:set-keybinds', binds),

        getAllSessions: () => ipcRenderer.invoke('storage:get-all-sessions'),
        getSession: (id) => ipcRenderer.invoke('storage:get-session', id),
        saveSession: (id, data) => ipcRenderer.invoke('storage:save-session', id, data),
        deleteSession: (id) => ipcRenderer.invoke('storage:delete-session', id),
        deleteAllSessions: () => ipcRenderer.invoke('storage:delete-all-sessions'),

        getTodayLimits: () => ipcRenderer.invoke('storage:get-today-limits'),
        clearAll: () => ipcRenderer.invoke('storage:clear-all'),
    },

    // App API
    app: {
        getVersion: () => ipcRenderer.invoke('get-app-version'),
        quit: () => ipcRenderer.invoke('quit-application'),
        openExternal: (url) => ipcRenderer.invoke('open-external', url),
        toggleWindowVisibility: () => ipcRenderer.invoke('toggle-window-visibility'),
        minimize: () => ipcRenderer.invoke('window-minimize'),
        updateSizes: (view, layout) => ipcRenderer.invoke('update-sizes', view, layout),
        updateKeybinds: (keybinds) => ipcRenderer.send('update-keybinds', keybinds),
        viewChanged: (view) => ipcRenderer.send('view-changed', view),
    },

    // Events
    events: {
        onNewResponse: (callback) => ipcRenderer.on('new-response', (_, data) => callback(data)),
        onUpdateResponse: (callback) => ipcRenderer.on('update-response', (_, data) => callback(data)),
        onUpdateStatus: (callback) => ipcRenderer.on('update-status', (_, data) => callback(data)),
        onClickThroughToggled: (callback) => ipcRenderer.on('click-through-toggled', (_, data) => callback(data)),
        onReconnectFailed: (callback) => ipcRenderer.on('reconnect-failed', (_, data) => callback(data)),
        onSessionInitializing: (callback) => ipcRenderer.on('session-initializing', (_, data) => callback(data)),
        onSaveConversationTurn: (callback) => ipcRenderer.on('save-conversation-turn', (_, data) => callback(data)),
        onSaveSessionContext: (callback) => ipcRenderer.on('save-session-context', (_, data) => callback(data)),
        onSaveScreenAnalysis: (callback) => ipcRenderer.on('save-screen-analysis', (_, data) => callback(data)),
        onClearSensitiveData: (callback) => ipcRenderer.on('clear-sensitive-data', (_, data) => callback(data)),
        onNavigatePreviousResponse: (callback) => ipcRenderer.on('navigate-previous-response', (_, data) => callback(data)),
        onNavigateNextResponse: (callback) => ipcRenderer.on('navigate-next-response', (_, data) => callback(data)),
        onScrollResponseUp: (callback) => ipcRenderer.on('scroll-response-up', (_, data) => callback(data)),
        onScrollResponseDown: (callback) => ipcRenderer.on('scroll-response-down', (_, data) => callback(data)),
        onShortcutTriggered: (callback) => ipcRenderer.on('shortcut-triggered', (_, data) => callback(data)),

        // Cleanup listeners
        removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
    }
});
