import React, { useState, useEffect, useRef } from 'react';
import { marked } from 'marked';
import { useCapture } from '../hooks/useCapture';
import { useStorage } from '../contexts/StorageContext';
import './AssistantView.css';

const AssistantView = ({ responses, currentResponseIndex, onNavigate }) => {
    const { captureScreenshot } = useCapture();
    const { config } = useStorage();
    const [inputText, setInputText] = useState('');
    const [flashCount, setFlashCount] = useState(0);
    const [flashLiteCount, setFlashLiteCount] = useState(0);
    const responseContainerRef = useRef(null);

    // Configure marked
    useEffect(() => {
        marked.setOptions({
            breaks: true,
            gfm: true,
            sanitize: false,
        });
    }, []);

    // Handle screen analysis trigger from App.jsx shortcut
    useEffect(() => {
        const handleTrigger = () => {
            handleScreenAnswer();
        };
        window.addEventListener('trigger-screen-analysis', handleTrigger);
        return () => window.removeEventListener('trigger-screen-analysis', handleTrigger);
    }, []);

    // Load limits
    useEffect(() => {
        const loadLimits = async () => {
            const limits = await window.electron.storage.getTodayLimits();
            setFlashCount(limits.flash?.count || 0);
            setFlashLiteCount(limits.flashLite?.count || 0);
        };
        loadLimits();
        const interval = setInterval(loadLimits, 60000); // Refresh every minute
        return () => clearInterval(interval);
    }, []);

    // Scroll to bottom on new response
    useEffect(() => {
        if (responseContainerRef.current) {
            responseContainerRef.current.scrollTop = responseContainerRef.current.scrollHeight;
        }
    }, [responses, currentResponseIndex]);

    const handleSendText = async () => {
        if (!inputText.trim()) return;
        await window.electron.gemini.sendText(inputText);
        setInputText('');
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendText();
        }
    };

    const handleScreenAnswer = async () => {
        await captureScreenshot();
        // Refresh limits after a delay
        setTimeout(async () => {
            const limits = await window.electron.storage.getTodayLimits();
            setFlashCount(limits.flash?.count || 0);
            setFlashLiteCount(limits.flashLite?.count || 0);
        }, 2000);
    };

    const renderResponse = () => {
        if (responses.length === 0 || currentResponseIndex < 0) {
            return <div className="placeholder">Hey, I'm listening...</div>;
        }
        const content = responses[currentResponseIndex];
        const html = marked.parse(content);
        return <div dangerouslySetInnerHTML={{ __html: html }} />;
    };

    return (
        <div className="assistant-view">
            <div className="response-container" ref={responseContainerRef}>
                {renderResponse()}
            </div>

            <div className="input-area">
                <div className="nav-controls">
                    <button
                        disabled={currentResponseIndex <= 0}
                        onClick={() => onNavigate(-1)}
                    >
                        &lt;
                    </button>
                    <span className="counter">
                        {responses.length > 0 ? `${currentResponseIndex + 1}/${responses.length}` : ''}
                    </span>
                    <button
                        disabled={currentResponseIndex >= responses.length - 1}
                        onClick={() => onNavigate(1)}
                    >
                        &gt;
                    </button>
                </div>

                <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message..."
                />

                <div className="screen-btn-wrapper">
                    <button className="screen-answer-btn" onClick={handleScreenAnswer}>
                        Analyze Screen ({flashCount + flashLiteCount}/40)
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AssistantView;
