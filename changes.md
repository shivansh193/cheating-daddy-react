Migration Changes Log
This document details the step-by-step changes made to migrate the Cheating Daddy application from Lit (Web Components) to React and Vite.

1. Project Initialization & Dependencies
Installed React & Vite: Added react, react-dom, vite, @vitejs/plugin-react to 
package.json
.
Installed Utilities: Added concurrently (to run Electron and Vite together) and wait-on (to wait for Vite server).
Created Vite Config: Created 
vite.config.js
 to configure the React build process and output directory (dist).
Project Structure: Created src/renderer directory to house all React code, separating it from the main process code.
2. Electron Main Process Configuration
Updated src/index.js:
Modified the window creation logic to load http://localhost:3000 in development (Vite server) and the built index.html in production.
Added logic to handle IPC handlers for the new secure architecture.
Updated package.json Scripts:
start: Runs concurrently "npm run dev" "npm run electron".
dev: Runs vite.
electron: Runs wait-on tcp:3000 && electron ..
build: Runs vite build.
3. Security Hardening (IPC Bridge)
Created src/preload.js:
Implemented contextBridge.exposeInMainWorld to create a secure window.electron API.
Exposed specific methods for Gemini, Capture, Storage, and App controls, replacing the insecure direct access to Node.js APIs.
Updated src/utils/window.js:
Changed webPreferences:
Set nodeIntegration: false.
Set contextIsolation: true.
Set preload: Pointed to the new src/preload.js.
4. Renderer Process (React Implementation)
Entry Point:
Created src/renderer/index.html as the mounting point.
Created src/renderer/index.jsx to render the React root.
Created src/renderer/index.css for global styles (ported from src/styles/global.css).
Main App Component (App.jsx):
Implemented the main layout and routing logic (view switching).
Integrated global keyboard shortcuts via IPC listeners.
Managed global state for views and layout modes.
Contexts:
StorageContext.jsx: Created a context to manage user preferences, API keys, and configuration, syncing with the Electron main process.
ThemeContext.jsx: Created a context to handle theme switching and transparency settings.
Custom Hooks:
useCapture.js: Encapsulated logic for screen and audio capture, handling platform-specifics (Windows vs. macOS) and communicating with the main process.
5. Component Migration (Lit to React)
AppHeader.jsx: Ported the header component, including window controls (minimize, close), status display, and navigation.
MainView.jsx: Ported the start screen, handling API key input and the "Start" action.
AssistantView.jsx: Ported the main interaction view:
Implemented chat interface with Markdown rendering (using marked).
Added screen capture triggering via button and shortcuts.
Handled real-time AI response streaming.
CustomizeView.jsx: Ported the settings screen with tabs for Profile, Appearance, Keyboard, etc.
HelpView.jsx: Ported the help screen listing shortcuts and about info.
HistoryView.jsx: Ported the session history view.
OnboardingView.jsx: Ported the initial onboarding flow.
6. Main Process Logic Updates
src/utils/window.js:
Refactored update-sizes to accept arguments via IPC instead of executing JavaScript in the renderer.
Refactored global shortcuts (like Ctrl+Enter) to send IPC messages (shortcut-triggered) to the renderer instead of calling renderer functions directly.
src/utils/gemini.js:
Updated IPC handlers (initialize-gemini, send-text-message, etc.) to match the signatures defined in preload.js.
Ensured secure communication for audio and image data.
src/index.js:
Verified and registered all necessary IPC handlers for Storage, Gemini, and App control.
7. Verification & Fixes
Fixed Startup Error: Resolved a ReferenceError in src/utils/window.js by restoring a missing function definition (setupWindowIpcHandlers).
Verified IPC: Confirmed that all renderer-to-main communication works correctly through the secure bridge.
Verified Shortcuts: Ensured global shortcuts like Ctrl+Enter correctly trigger actions in the React app.
