import { useState, useCallback, useRef, useEffect } from 'react';
import { useStorage } from '../contexts/StorageContext';

const SAMPLE_RATE = 24000;
const AUDIO_CHUNK_DURATION = 0.1;
const BUFFER_SIZE = 4096;
const MANUAL_SCREENSHOT_PROMPT = `Help me on this page, give me the answer no bs, complete answer.
So if its a code question, give me the approach in few bullet points, then the entire code. Also if theres anything else i need to know, tell me.
If its a question about the website, give me the answer no bs, complete answer.
If its a mcq question, give me the answer no bs, complete answer.`;

export const useCapture = () => {
    const { preferences } = useStorage();
    const [isRecording, setIsRecording] = useState(false);
    const mediaStreamRef = useRef(null);
    const audioContextRef = useRef(null);
    const audioProcessorRef = useRef(null);
    const micAudioProcessorRef = useRef(null);
    const hiddenVideoRef = useRef(null);
    const offscreenCanvasRef = useRef(null);

    const convertFloat32ToInt16 = (float32Array) => {
        const int16Array = new Int16Array(float32Array.length);
        for (let i = 0; i < float32Array.length; i++) {
            const s = Math.max(-1, Math.min(1, float32Array[i]));
            int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        return int16Array;
    };

    const arrayBufferToBase64 = (buffer) => {
        let binary = '';
        const bytes = new Uint8Array(buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    };

    const setupAudioProcessing = async (stream, isMic = false) => {
        const context = new AudioContext({ sampleRate: SAMPLE_RATE });
        const source = context.createMediaStreamSource(stream);
        const processor = context.createScriptProcessor(BUFFER_SIZE, 1, 1);

        let audioBuffer = [];
        const samplesPerChunk = SAMPLE_RATE * AUDIO_CHUNK_DURATION;

        processor.onaudioprocess = async (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            audioBuffer.push(...inputData);

            while (audioBuffer.length >= samplesPerChunk) {
                const chunk = audioBuffer.splice(0, samplesPerChunk);
                const pcmData16 = convertFloat32ToInt16(chunk);
                const base64Data = arrayBufferToBase64(pcmData16.buffer);

                if (isMic) {
                    await window.electron.gemini.sendMicAudio(base64Data, 'audio/pcm;rate=24000');
                } else {
                    await window.electron.gemini.sendAudio(base64Data, 'audio/pcm;rate=24000');
                }
            }
        };

        source.connect(processor);
        processor.connect(context.destination);

        if (isMic) {
            micAudioProcessorRef.current = processor;
        } else {
            audioContextRef.current = context;
            audioProcessorRef.current = processor;
        }
    };

    const startCapture = useCallback(async () => {
        try {
            const isMac = navigator.userAgent.includes('Mac');
            const audioMode = preferences.audioMode || 'speaker_only';
            let stream = null;

            if (isMac) {
                await window.electron.capture.startMacOSAudio();
                stream = await navigator.mediaDevices.getDisplayMedia({
                    video: {
                        frameRate: 1,
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                    },
                    audio: false,
                });
            } else {
                stream = await navigator.mediaDevices.getDisplayMedia({
                    video: {
                        frameRate: 1,
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                    },
                    audio: {
                        sampleRate: SAMPLE_RATE,
                        channelCount: 1,
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                    },
                });
                setupAudioProcessing(stream, false);
            }

            mediaStreamRef.current = stream;

            if (audioMode === 'mic_only' || audioMode === 'both') {
                try {
                    const micStream = await navigator.mediaDevices.getUserMedia({
                        audio: {
                            sampleRate: SAMPLE_RATE,
                            channelCount: 1,
                            echoCancellation: true,
                            noiseSuppression: true,
                            autoGainControl: true,
                        },
                        video: false,
                    });
                    setupAudioProcessing(micStream, true);
                } catch (err) {
                    console.warn('Failed to get microphone access:', err);
                }
            }

            setIsRecording(true);
        } catch (err) {
            console.error('Error starting capture:', err);
            setIsRecording(false);
        }
    }, [preferences]);

    const stopCapture = useCallback(() => {
        setIsRecording(false);

        if (audioProcessorRef.current) {
            audioProcessorRef.current.disconnect();
            audioProcessorRef.current = null;
        }

        if (micAudioProcessorRef.current) {
            micAudioProcessorRef.current.disconnect();
            micAudioProcessorRef.current = null;
        }

        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }

        if (navigator.userAgent.includes('Mac')) {
            window.electron.capture.stopMacOSAudio();
        }

        if (hiddenVideoRef.current) {
            hiddenVideoRef.current.pause();
            hiddenVideoRef.current.srcObject = null;
            hiddenVideoRef.current = null;
        }
        offscreenCanvasRef.current = null;
    }, []);

    const captureScreenshot = useCallback(async (imageQuality = 'medium') => {
        if (!mediaStreamRef.current) return;

        if (!hiddenVideoRef.current) {
            const video = document.createElement('video');
            video.srcObject = mediaStreamRef.current;
            video.muted = true;
            video.playsInline = true;
            await video.play();
            hiddenVideoRef.current = video;

            await new Promise(resolve => {
                if (video.readyState >= 2) return resolve();
                video.onloadedmetadata = () => resolve();
            });

            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            offscreenCanvasRef.current = canvas;
        }

        const video = hiddenVideoRef.current;
        const canvas = offscreenCanvasRef.current;
        const context = canvas.getContext('2d');

        if (video.readyState < 2) return;

        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        let qualityValue = 0.7;
        if (imageQuality === 'high') qualityValue = 0.9;
        if (imageQuality === 'low') qualityValue = 0.5;

        canvas.toBlob(async (blob) => {
            if (!blob) return;
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64data = reader.result.split(',')[1];
                await window.electron.gemini.sendImage(base64data, MANUAL_SCREENSHOT_PROMPT);
            };
            reader.readAsDataURL(blob);
        }, 'image/jpeg', qualityValue);
    }, []);

    return {
        isRecording,
        startCapture,
        stopCapture,
        captureScreenshot
    };
};
