import React, { useState, useRef, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { TranscriptionData, TranscriptionSegment } from '../types';
import { Play, Clock, User, Copy, CheckCircle2, ChevronDown, Users, LayoutList, Trash2, Plus, Check } from 'lucide-react';

interface VisualEditorProps {
    data: TranscriptionData;
    currentTime: number;
    onUpdate: (newData: TranscriptionData) => void;
    onSeek: (time: number) => void;
}

/* ───── Speaker Color System ───── */
const SPEAKER_PALETTE = [
    {
        name: 'blue',
        border: 'border-blue-500/30',
        borderHover: 'hover:border-blue-500/50',
        bg: 'bg-blue-500/5',
        text: 'text-blue-400',
        dot: 'bg-blue-400',
        ring: 'ring-blue-500/30',
        badgeBg: 'bg-blue-500/10',
        hex: '#60a5fa',
    },
    {
        name: 'yellow',
        border: 'border-yellow-500/30',
        borderHover: 'hover:border-yellow-500/50',
        bg: 'bg-yellow-500/5',
        text: 'text-yellow-400',
        dot: 'bg-yellow-400',
        ring: 'ring-yellow-500/30',
        badgeBg: 'bg-yellow-500/10',
        hex: '#facc15',
    },
    {
        name: 'red',
        border: 'border-red-500/30',
        borderHover: 'hover:border-red-500/50',
        bg: 'bg-red-500/5',
        text: 'text-red-400',
        dot: 'bg-red-400',
        ring: 'ring-red-500/30',
        badgeBg: 'bg-red-500/10',
        hex: '#f87171',
    },
    {
        name: 'green',
        border: 'border-green-500/30',
        borderHover: 'hover:border-green-500/50',
        bg: 'bg-green-500/5',
        text: 'text-green-400',
        dot: 'bg-green-400',
        ring: 'ring-green-500/30',
        badgeBg: 'bg-green-500/10',
        hex: '#4ade80',
    },
    {
        name: 'orange',
        border: 'border-orange-500/30',
        borderHover: 'hover:border-orange-500/50',
        bg: 'bg-orange-500/5',
        text: 'text-orange-400',
        dot: 'bg-orange-400',
        ring: 'ring-orange-500/30',
        badgeBg: 'bg-orange-500/10',
        hex: '#fb923c',
    },
    {
        name: 'indigo',
        border: 'border-indigo-500/30',
        borderHover: 'hover:border-indigo-500/50',
        bg: 'bg-indigo-500/5',
        text: 'text-indigo-400',
        dot: 'bg-indigo-400',
        ring: 'ring-indigo-500/30',
        badgeBg: 'bg-indigo-500/10',
        hex: '#818cf8',
    },
    {
        name: 'violet',
        border: 'border-violet-500/30',
        borderHover: 'hover:border-violet-500/50',
        bg: 'bg-violet-500/5',
        text: 'text-violet-400',
        dot: 'bg-violet-400',
        ring: 'ring-violet-500/30',
        badgeBg: 'bg-violet-500/10',
        hex: '#a78bfa',
    },
    {
        name: 'cyan',
        border: 'border-cyan-500/30',
        borderHover: 'hover:border-cyan-500/50',
        bg: 'bg-cyan-500/5',
        text: 'text-cyan-400',
        dot: 'bg-cyan-400',
        ring: 'ring-cyan-500/30',
        badgeBg: 'bg-cyan-500/10',
        hex: '#22d3ee',
    },
];

// Global speaker color functions removed in favor of local state management for randomness

/* ───── Auto-Resizing Textarea ───── */
const AutoResizeTextarea = ({
    value,
    onChange,
    className,
    placeholder,
    dir,
}: {
    value: string;
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    className?: string;
    placeholder?: string;
    dir?: string;
}) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const adjustHeight = () => {
        const element = textareaRef.current;
        if (element) {
            element.style.height = 'auto';
            element.style.height = `${element.scrollHeight}px`;
        }
    };

    useEffect(() => { adjustHeight(); }, [value]);
    useEffect(() => {
        adjustHeight();
        window.addEventListener('resize', adjustHeight);
        return () => window.removeEventListener('resize', adjustHeight);
    }, []);

    return (
        <textarea
            ref={textareaRef}
            dir={dir}
            className={`${className} overflow-hidden resize-none`}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            rows={1}
        />
    );
};

/* ───── Speaker Dropdown (Portal-based) ───── */
interface SpeakerDropdownProps {
    currentSpeaker: string;
    allSpeakers: string[];
    onChangeSpeaker: (newSpeaker: string) => void;
    getSpeakerColor: (speaker: string) => typeof SPEAKER_PALETTE[0];
}

const SpeakerDropdown: React.FC<SpeakerDropdownProps> = ({ currentSpeaker, allSpeakers, onChangeSpeaker, getSpeakerColor }) => {
    const [open, setOpen] = useState(false);
    const [isAdding, setIsAdding] = useState(false);
    const [newName, setNewName] = useState('');
    const newNameInputRef = useRef<HTMLInputElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
    const color = getSpeakerColor(currentSpeaker);

    const closeMenu = () => {
        setOpen(false);
        setIsAdding(false);
        setNewName('');
    };

    const handleAddSpeaker = () => {
        const trimmed = newName.trim();
        if (trimmed && !allSpeakers.includes(trimmed)) {
            onChangeSpeaker(trimmed);
            closeMenu();
        }
    };

    // Recalculate position when opened
    useEffect(() => {
        if (open && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            setMenuPos({
                top: rect.bottom + 6,
                left: rect.left,
            });
        }
    }, [open]);

    // Close on Escape
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeMenu(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open]);

    // Auto-focus the input when adding
    useEffect(() => {
        if (isAdding && newNameInputRef.current) {
            newNameInputRef.current.focus();
        }
    }, [isAdding]);

    return (
        <div style={{ position: 'relative' }}>
            {/* Trigger */}
            <button
                ref={triggerRef}
                type="button"
                onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition-all duration-200
                    ${color.border} ${color.badgeBg} hover:brightness-125
                    ${open ? `ring-1 ${color.ring}` : ''}
                `}
            >
                <div className={`w-2.5 h-2.5 rounded-full ${color.dot}`}></div>
                <span className={`text-xs font-semibold tracking-wide ${color.text}`}>{currentSpeaker}</span>
                <ChevronDown className={`w-3 h-3 ${color.text} opacity-60 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>

            {/* Portal: renders directly into document.body, outside all overflow containers */}
            {open && ReactDOM.createPortal(
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 99999 }}>
                    {/* Backdrop — catches all clicks outside the menu */}
                    <div
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); }}
                    />

                    {/* Dropdown Menu — fully opaque, no transparency */}
                    <div
                        style={{
                            position: 'absolute',
                            top: menuPos.top,
                            left: menuPos.left,
                            minWidth: 220,
                            backgroundColor: '#202024',
                            border: '1px solid #52525b',
                            borderRadius: 12,
                            overflow: 'hidden',
                            boxShadow: '0 16px 48px rgba(0,0,0,0.85), 0 6px 20px rgba(0,0,0,0.6)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div style={{ padding: '10px 16px', borderBottom: '1px solid #3f3f46', backgroundColor: '#252529' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#a1a1aa' }}>
                                <Users style={{ width: 12, height: 12 }} />
                                <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                                    Assign Speaker
                                </span>
                            </div>
                        </div>

                        {/* Speaker Options */}
                        <div style={{ padding: '4px 0', maxHeight: 260, overflowY: 'auto' }}>
                            {allSpeakers.map((speaker) => {
                                const sColor = getSpeakerColor(speaker);
                                const isSelected = speaker === currentSpeaker;
                                return (
                                    <button
                                        key={speaker}
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            onChangeSpeaker(speaker);
                                            setOpen(false);
                                        }}
                                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#2d2d33'; }}
                                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = isSelected ? '#28282d' : '#202024'; }}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 12,
                                            width: '100%',
                                            padding: '12px 16px',
                                            border: 'none',
                                            outline: 'none',
                                            cursor: 'pointer',
                                            textAlign: 'left',
                                            fontSize: 13,
                                            fontWeight: 500,
                                            fontFamily: 'inherit',
                                            backgroundColor: isSelected ? '#28282d' : '#202024',
                                            color: isSelected ? sColor.hex : '#a1a1aa',
                                            transition: 'background-color 0.1s ease',
                                        }}
                                    >
                                        <span
                                            style={{
                                                width: 14,
                                                height: 14,
                                                borderRadius: '50%',
                                                backgroundColor: sColor.hex,
                                                flexShrink: 0,
                                                boxShadow: isSelected ? `0 0 0 2px #202024, 0 0 0 4px ${sColor.hex}` : 'none',
                                            }}
                                        ></span>
                                        <span style={{ flex: 1 }}>{speaker}</span>
                                        {isSelected && (
                                            <CheckCircle2 style={{ width: 16, height: 16, color: sColor.hex, flexShrink: 0 }} />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Add New Speaker */}
                        <div style={{ borderTop: '1px solid #3f3f46', backgroundColor: '#252529' }}>
                            {!isAdding ? (
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setIsAdding(true); }}
                                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#2d2d33'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#252529'; }}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 10,
                                        width: '100%',
                                        padding: '10px 16px',
                                        border: 'none',
                                        outline: 'none',
                                        cursor: 'pointer',
                                        textAlign: 'left',
                                        fontSize: 12,
                                        fontWeight: 600,
                                        fontFamily: 'inherit',
                                        backgroundColor: '#252529',
                                        color: '#71717a',
                                        transition: 'background-color 0.1s ease',
                                    }}
                                >
                                    <Plus style={{ width: 14, height: 14 }} />
                                    <span>Add new speaker</span>
                                </button>
                            ) : (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', backgroundColor: '#252529' }}>
                                    <span
                                        style={{
                                            width: 12,
                                            height: 12,
                                            borderRadius: '50%',
                                            backgroundColor: newName.trim() ? getSpeakerColor(newName.trim()).hex : '#52525b',
                                            flexShrink: 0,
                                            transition: 'background-color 0.15s ease',
                                        }}
                                    ></span>
                                    <input
                                        ref={newNameInputRef}
                                        type="text"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        onKeyDown={(e) => {
                                            e.stopPropagation();
                                            if (e.key === 'Enter') handleAddSpeaker();
                                            if (e.key === 'Escape') { setIsAdding(false); setNewName(''); }
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                        placeholder="Speaker name..."
                                        style={{
                                            flex: 1,
                                            backgroundColor: '#1a1a1e',
                                            border: '1px solid #3f3f46',
                                            borderRadius: 6,
                                            padding: '6px 10px',
                                            fontSize: 12,
                                            fontFamily: 'inherit',
                                            color: '#e4e4e7',
                                            outline: 'none',
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleAddSpeaker(); }}
                                        disabled={!newName.trim() || allSpeakers.includes(newName.trim())}
                                        style={{
                                            padding: '6px',
                                            borderRadius: 6,
                                            border: 'none',
                                            cursor: newName.trim() && !allSpeakers.includes(newName.trim()) ? 'pointer' : 'not-allowed',
                                            backgroundColor: newName.trim() && !allSpeakers.includes(newName.trim()) ? '#22c55e' : '#27272a',
                                            color: newName.trim() && !allSpeakers.includes(newName.trim()) ? '#fff' : '#52525b',
                                            transition: 'all 0.15s ease',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                        title="Confirm new speaker"
                                    >
                                        <Check style={{ width: 14, height: 14 }} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

/* ───── Copyable Tag Component ───── */
const CopyableTag = ({ text }: { text: string }) => {
    const [copied, setCopied] = useState(false);
    return (
        <button
            onClick={() => {
                navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            }}
            className={`cursor-pointer px-1.5 py-0.5 rounded border transition-colors font-mono text-[10px] ${
                copied 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                    : 'bg-zinc-800/50 border-zinc-700/50 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
            }`}
            title={`Copy ${text}`}
        >
            {text}
        </button>
    );
};

/* ───── Main Visual Editor ───── */
const globalSpeakerColorMap = new Map<string, number>();

const VisualEditor: React.FC<VisualEditorProps> = ({ data, currentTime, onUpdate, onSeek }) => {
    const [copied, setCopied] = useState(false);

    // Helper to get or assign a color deterministically (uses global map)
    const getSpeakerColor = (speaker: string) => {
        if (!speaker) return SPEAKER_PALETTE[0];

        if (!globalSpeakerColorMap.has(speaker)) {
            // Find used indices
            const usedIndices = new Set(globalSpeakerColorMap.values());
            // Find available indices
            const availableIndices = Array.from({ length: SPEAKER_PALETTE.length }, (_, i) => i)
                .filter(i => !usedIndices.has(i));

            let newIndex;
            if (availableIndices.length > 0) {
                // Use the LOWEST available index to ensure sequential filling (Blue, then Yellow, then Red...)
                newIndex = availableIndices[0];
            } else {
                // All colors used, fallback to 0 or random
                newIndex = 0;
            }
            globalSpeakerColorMap.set(speaker, newIndex);
        }
        return SPEAKER_PALETTE[globalSpeakerColorMap.get(speaker)!];
    };

    const allSpeakers = useMemo(() => {
        const speakerSet = new Set<string>();
        data.transcription_segments.forEach(seg => speakerSet.add(seg.speaker));

        // Garbage collect unused colors from the global map
        for (const [speaker] of globalSpeakerColorMap) {
            if (!speakerSet.has(speaker)) {
                globalSpeakerColorMap.delete(speaker);
            }
        }

        const sortedSpeakers = Array.from(speakerSet).sort();
        // Ensure colors are assigned for all existing speakers in order
        sortedSpeakers.forEach(s => getSpeakerColor(s));
        return sortedSpeakers;
    }, [data.transcription_segments]);

    const handleCopy = () => {
        navigator.clipboard.writeText(JSON.stringify(data, null, 2));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSegmentChange = (index: number, field: keyof TranscriptionSegment, value: string | number) => {
        const newSegments = [...data.transcription_segments];
        newSegments[index] = { ...newSegments[index], [field]: value };
        onUpdate({ ...data, transcription_segments: newSegments });
    };

    const handleInsertSegmentAfter = (index: number) => {
        const segments = data.transcription_segments;
        const current = segments[index];
        const next = segments[index + 1];

        const start = current ? current.end : 0;
        const end = next ? next.start : start;
        const speaker = current?.speaker || next?.speaker || (allSpeakers[0] ?? 'Speaker 1');

        const newSegment: TranscriptionSegment = {
            start,
            end,
            speaker,
            transcription: '',
        };

        const newSegments = [
            ...segments.slice(0, index + 1),
            newSegment,
            ...segments.slice(index + 1),
        ];

        const uniqueSpeakers = new Set(newSegments.map(s => s.speaker));
        onUpdate({
            ...data,
            transcription_segments: newSegments,
            num_speakers: uniqueSpeakers.size,
        });
    };

    const handleDeleteSegment = (index: number) => {
        const newSegments = data.transcription_segments.filter((_, i) => i !== index);
        const uniqueSpeakers = new Set(newSegments.map(s => s.speaker));
        onUpdate({ ...data, transcription_segments: newSegments, num_speakers: uniqueSpeakers.size });
    };

    const activeSegmentIndex = data.transcription_segments.findIndex(
        (seg) => currentTime >= seg.start && currentTime <= seg.end
    );

    return (
        <div className="flex flex-col h-full rounded-xl border border-zinc-800 shadow-2xl overflow-hidden animate-fade-in-scale" style={{ backgroundColor: '#18181b' }}>
            {/* Header Bar */}
            <div className="px-5 py-3.5 border-b border-zinc-800 flex justify-between items-center shrink-0" style={{ backgroundColor: '#1c1c20' }}>
                <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-300">Segments</span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold text-zinc-400 tabular-nums" style={{ backgroundColor: '#27272a' }}>
                            {data.transcription_segments.length}
                        </span>
                    </div>
                    <div className="h-4 w-px" style={{ backgroundColor: '#3f3f46' }}></div>
                    <div className="flex items-center gap-3 text-xs text-zinc-500">
                        <div className="flex items-center gap-1.5">
                            <Clock className="w-3 h-3" />
                            <span className="tabular-nums">{data.duration.toFixed(1)}s</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Users className="w-3 h-3" />
                            <span>{allSpeakers.length} speakers</span>
                        </div>
                    </div>
                    <div className="h-4 w-px hidden md:block" style={{ backgroundColor: '#3f3f46' }}></div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <CopyableTag text="[french]" />
                        <CopyableTag text="[english]" />
                        <CopyableTag text="[song]" />
                        <CopyableTag text="[unintelligible]" />
                        <CopyableTag text="[other_dialect]" />
                    </div>
                </div>

                <button
                    onClick={handleCopy}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${copied ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                    style={{ backgroundColor: copied ? '#064e3b' : 'transparent' }}
                >
                    {copied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
            </div>

            {/* Speaker Legend */}
            {allSpeakers.length > 0 && (
                <div className="px-5 py-2.5 border-b border-zinc-800 flex items-center gap-2 flex-wrap shrink-0" style={{ backgroundColor: '#1a1a1e' }}>
                    <span className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wider mr-1">Speakers:</span>
                    {allSpeakers.map((speaker) => {
                        const sColor = getSpeakerColor(speaker);
                        const count = data.transcription_segments.filter(s => s.speaker === speaker).length;
                        return (
                            <div
                                key={speaker}
                                className={`flex items-center gap-1.5 px-2 py-1 rounded-md ${sColor.badgeBg} border ${sColor.border}`}
                            >
                                <div className={`w-2 h-2 rounded-full ${sColor.dot}`}></div>
                                <span className={`text-[11px] font-semibold ${sColor.text}`}>{speaker}</span>
                                <span className="text-[10px] text-zinc-600 ml-0.5">({count})</span>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Segments List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 stagger-children" style={{ backgroundColor: '#141416' }}>
                {data.transcription_segments.map((segment, index) => {
                    const isActive = index === activeSegmentIndex;
                    const color = getSpeakerColor(segment.speaker);

                    return (
                        <div key={index} className="space-y-2">
                            <div
                                className={`relative group p-4 rounded-xl border transition-all duration-300 ${color.border} ${color.borderHover} ${color.bg}
                                    ${isActive ? 'ring-1 ring-orange-500/40 shadow-lg !border-orange-500/30' : ''}
                                `}
                            >
                                {isActive && <div className="segment-active-bar"></div>}

                                {/* Segment Header */}
                                <div className="flex gap-3 mb-2 items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <SpeakerDropdown
                                            currentSpeaker={segment.speaker}
                                            allSpeakers={allSpeakers}
                                            onChangeSpeaker={(newSpeaker) => handleSegmentChange(index, 'speaker', newSpeaker)}
                                            getSpeakerColor={getSpeakerColor}
                                        />
                                        <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-500">
                                            <Clock className="w-3 h-3 opacity-50" />
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    min={0}
                                                    className="w-16 px-1 py-0.5 rounded-md bg-zinc-900/60 border border-zinc-700/60 text-[11px] text-zinc-200 focus:outline-none focus:ring-1 focus:ring-orange-500/40 focus:border-orange-500/60 tabular-nums"
                                                    value={segment.start}
                                                    onChange={(e) => {
                                                        const value = parseFloat(e.target.value);
                                                        if (!isNaN(value)) {
                                                            handleSegmentChange(index, 'start', value);
                                                        }
                                                    }}
                                                />
                                                <span className="text-zinc-700">→</span>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    min={0}
                                                    className="w-16 px-1 py-0.5 rounded-md bg-zinc-900/60 border border-zinc-700/60 text-[11px] text-zinc-200 focus:outline-none focus:ring-1 focus:ring-orange-500/40 focus:border-orange-500/60 tabular-nums"
                                                    value={segment.end}
                                                    onChange={(e) => {
                                                        const value = parseFloat(e.target.value);
                                                        if (!isNaN(value)) {
                                                            handleSegmentChange(index, 'end', value);
                                                        }
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            onClick={() => onSeek(segment.start)}
                                            className={`p-1.5 rounded-lg transition-all duration-200 ${isActive
                                                ? 'bg-orange-500 text-white shadow-md shadow-orange-900/30 animate-pulse-glow'
                                                : 'text-zinc-500 hover:text-white hover:scale-105'
                                                }`}
                                            style={{ backgroundColor: isActive ? undefined : '#27272a' }}
                                        >
                                            <Play className="w-3 h-3 fill-current" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteSegment(index)}
                                            className="p-1.5 rounded-lg text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-red-400 hover:scale-105 transition-all duration-200"
                                            style={{ backgroundColor: '#27272a' }}
                                            title="Delete segment"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </button>
                                    </div>
                                </div>

                                {/* Transcription Text */}
                                <AutoResizeTextarea
                                    dir="auto"
                                    className={`w-full bg-transparent text-[15px] focus:outline-none leading-relaxed mt-1 rounded-md px-1 -mx-1 transition-colors duration-200 ${isActive ? 'text-zinc-100' : 'text-zinc-300'
                                        }`}
                                    value={segment.transcription}
                                    onChange={(e) => handleSegmentChange(index, 'transcription', e.target.value)}
                                    placeholder="Enter transcription..."
                                />
                            </div>

                            {/* Insert segment below */}
                            <div className="flex justify-center">
                                <button
                                    type="button"
                                    onClick={() => handleInsertSegmentAfter(index)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium rounded-full border border-dashed border-zinc-700 text-zinc-500 hover:text-orange-400 hover:border-orange-500/60 hover:bg-orange-500/5 transition-all duration-200"
                                >
                                    <Plus className="w-3 h-3" />
                                    <span>Add segment below</span>
                                </button>
                            </div>
                        </div>
                    );
                })}

                {/* Empty State */}
                {data.transcription_segments.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-16 animate-fade-in">
                        <div className="p-4 rounded-2xl mb-4" style={{ backgroundColor: '#27272a' }}>
                            <LayoutList className="w-8 h-8 text-zinc-600" />
                        </div>
                        <h3 className="text-zinc-400 font-semibold mb-1">No Segments</h3>
                        <p className="text-zinc-600 text-sm max-w-xs">Paste valid transcription JSON in the editor to view segments here.</p>
                    </div>
                )}

                {/* Spacer to allow scrolling past the last item for dropdown visibility */}
                <div className="h-48"></div>
            </div>
        </div>
    );
};

export default VisualEditor;