import React from 'react';
import { useStorage } from '../contexts/StorageContext';
import './OnboardingView.css';

const OnboardingView = ({ onComplete }) => {
    const { updateConfig } = useStorage();

    const handleComplete = async () => {
        await updateConfig('onboarded', true);
        onComplete();
    };

    return (
        <div className="onboarding-view">
            <div className="onboarding-content">
                <h2>Welcome to Cheating Daddy</h2>
                <p>Your ultimate AI assistant.</p>

                <div className="steps">
                    <div className="step">
                        <span className="step-number">1</span>
                        <div className="step-text">Enter your Gemini API Key</div>
                    </div>
                    <div className="step">
                        <span className="step-number">2</span>
                        <div className="step-text">Choose your profile</div>
                    </div>
                    <div className="step">
                        <span className="step-number">3</span>
                        <div className="step-text">Start cheating!</div>
                    </div>
                </div>

                <button className="complete-btn" onClick={handleComplete}>
                    Get Started
                </button>
            </div>
        </div>
    );
};

export default OnboardingView;
