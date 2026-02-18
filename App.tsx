import React, { useState } from 'react';
import AudioVisualizer from './components/AudioVisualizer';
import JsonEditor from './components/JsonEditor';
import VisualEditor from './components/VisualEditor';
import { TranscriptionData } from './types';
import { SAMPLE_JSON } from './constants';
import { FileCode, LayoutList, Download, Copy, ArrowLeft, CheckCircle2, Wand2 } from 'lucide-react';

const EMPTY_TRANSCRIPTION: TranscriptionData = {
    duration: 0,
    num_speakers: 0,
    transcription_segments: []
};

export default function App() {
    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [transcriptionData, setTranscriptionData] = useState<TranscriptionData | null>(null);
    const [activeTab, setActiveTab] = useState<'visual' | 'json'>('json');
    const [copyFeedback, setCopyFeedback] = useState(false);

    // Audio Playback State
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);

    const handleFileSelect = (file: File) => {
        setAudioFile(file);
        setTranscriptionData(null);
        setIsPlaying(false);
        setCurrentTime(0);
        setActiveTab('json');
    };

    const handleReset = () => {
        setAudioFile(null);
        setTranscriptionData(null);
        setIsPlaying(false);
        setCurrentTime(0);
        setActiveTab('json');
    };

    const handleDownload = () => {
        const dataToDownload = transcriptionData || EMPTY_TRANSCRIPTION;
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dataToDownload, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "transcription.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    };

    const handleCopyJson = () => {
        const dataToCopy = transcriptionData || EMPTY_TRANSCRIPTION;
        navigator.clipboard.writeText(JSON.stringify(dataToCopy, null, 2));
        setCopyFeedback(true);
        setTimeout(() => setCopyFeedback(false), 2000);
    };

    const handleJsonChange = (newData: TranscriptionData) => {
        setTranscriptionData(newData);
        if (newData.transcription_segments && newData.transcription_segments.length > 0) {
            setActiveTab('visual');
        }
    };

    return (
        <div className="flex flex-col h-screen bg-black overflow-hidden">
            {/* ─── Navbar ─── */}
            <header className="h-16 border-b border-zinc-800/60 glass flex items-center justify-between px-6 shrink-0 z-30">
                <div className="flex items-center gap-3">
                    <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 via-orange-600 to-red-600 flex items-center justify-center shadow-lg shadow-orange-900/30">
                        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                        <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 opacity-20 blur-sm -z-10"></div>
                    </div>
                    <div>
                        <h1 className="font-bold text-lg tracking-tight text-zinc-100 leading-none">
                            Audio<span className="bg-gradient-to-r from-orange-400 to-orange-500 bg-clip-text text-transparent">Script</span>
                        </h1>
                        <p className="text-[10px] text-zinc-600 font-medium tracking-widest uppercase leading-none mt-0.5">Transcription Editor</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleCopyJson}
                        className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-zinc-400 hover:text-white hover:bg-zinc-800/80 rounded-lg transition-all duration-200 group"
                    >
                        {copyFeedback ? (
                            <>
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                <span className="text-emerald-400">Copied!</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                <span>Copy</span>
                            </>
                        )}
                    </button>
                    <div className="h-6 w-px bg-zinc-800/60"></div>
                    <button
                        onClick={handleDownload}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 rounded-lg shadow-lg shadow-orange-900/20 transition-all duration-200 hover:shadow-orange-900/30 hover:scale-[1.02] active:scale-[0.98]"
                    >
                        <Download className="w-4 h-4" />
                        Export
                    </button>
                </div>
            </header>

            {/* ─── Main Content ─── */}
            <main className="flex-1 flex overflow-hidden">

                {/* ─── Left Column: Audio Visualizer ─── */}
                <div className="w-5/12 p-6 flex flex-col border-r border-zinc-800/40 bg-zinc-950/80">
                    <div className="mb-4">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="h-1 w-1 rounded-full bg-orange-500"></div>
                            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Audio Source</h2>
                        </div>
                        <div className="h-64">
                            <AudioVisualizer
                                audioFile={audioFile}
                                onFileSelect={handleFileSelect}
                                onReset={handleReset}
                                currentTime={currentTime}
                                isPlaying={isPlaying}
                                onTimeUpdate={setCurrentTime}
                                onTogglePlay={() => setIsPlaying(!isPlaying)}
                                onDurationChange={() => { /* Don't update JSON structure automatically */ }}
                            />
                        </div>
                    </div>

                    {/* Tip / Info Section Below Audio */}
                    {!audioFile && (
                        <div className="mt-auto animate-fade-in">
                            <div className="glass-light rounded-xl p-4 border border-zinc-800/40">
                                <div className="flex items-start gap-3">
                                    <div className="p-2 rounded-lg bg-orange-500/10 text-orange-400 shrink-0 mt-0.5">
                                        <Wand2 className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-semibold text-zinc-300 mb-1">Quick Start</h3>
                                        <p className="text-xs text-zinc-500 leading-relaxed">
                                            Upload an audio file, then paste your transcription JSON in the editor.
                                            The visual editor will let you refine speakers and text with ease.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* ─── Right Column: Editors ─── */}
                <div className="w-7/12 flex flex-col bg-zinc-950">
                    {/* Editor Nav */}
                    <div className="h-14 px-6 border-b border-zinc-800/40 flex items-center justify-between shrink-0 glass">
                        {activeTab === 'json' ? (
                            <>
                                <div className="flex items-center gap-2.5 text-zinc-200 font-medium">
                                    <div className="p-1.5 rounded-md bg-zinc-800/60">
                                        <FileCode className="w-4 h-4 text-zinc-400" />
                                    </div>
                                    <span className="text-sm">JSON Input</span>
                                </div>
                                <button
                                    onClick={() => setActiveTab('visual')}
                                    disabled={!transcriptionData}
                                    className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 border ${transcriptionData
                                            ? 'bg-zinc-800/60 text-zinc-300 hover:bg-zinc-700 hover:text-white border-zinc-700/60 hover:border-zinc-600'
                                            : 'bg-zinc-900/40 text-zinc-600 border-zinc-800/40 cursor-not-allowed'
                                        }`}
                                >
                                    <LayoutList className="w-4 h-4" />
                                    Visual Editor
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    onClick={() => setActiveTab('json')}
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-all duration-200 group"
                                >
                                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                                    Back to JSON
                                </button>
                                <div className="flex items-center gap-2.5 text-zinc-200 font-medium">
                                    <div className="p-1.5 rounded-md bg-orange-500/10">
                                        <LayoutList className="w-4 h-4 text-orange-400" />
                                    </div>
                                    <span className="text-sm">Visual Editor</span>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Editor Container */}
                    <div className="flex-1 p-6 pt-0 bg-zinc-950 overflow-hidden">
                        <div className="h-full pt-5">
                            {activeTab === 'visual' ? (
                                <VisualEditor
                                    data={transcriptionData || EMPTY_TRANSCRIPTION}
                                    onUpdate={setTranscriptionData}
                                    currentTime={currentTime}
                                    onSeek={(time) => {
                                        setCurrentTime(time);
                                        setIsPlaying(true);
                                    }}
                                />
                            ) : (
                                <JsonEditor
                                    data={transcriptionData}
                                    onChange={handleJsonChange}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}