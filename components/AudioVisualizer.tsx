import React, { useEffect, useRef, useState, memo } from 'react';
import { Loader2, Play, Pause, Upload, FileAudio, Trash2, Music } from 'lucide-react';

interface AudioVisualizerProps {
  audioFile: File | null;
  currentTime: number;
  isPlaying: boolean;
  onTimeUpdate: (time: number) => void;
  onTogglePlay: () => void;
  onDurationChange: (duration: number) => void;
  onFileSelect: (file: File) => void;
  onReset?: () => void;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  audioFile,
  currentTime,
  isPlaying,
  onTimeUpdate,
  onTogglePlay,
  onDurationChange,
  onFileSelect,
  onReset,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [duration, setDuration] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  // Initialize Audio Element
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.crossOrigin = 'anonymous';
    }

    const audio = audioRef.current;

    const handleTimeUpdate = () => onTimeUpdate(audio.currentTime);
    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      onDurationChange(audio.duration);
    };
    const handleEnded = () => onTogglePlay();

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle Play/Pause
  useEffect(() => {
    if (!audioRef.current) return;
    if (isPlaying && audioRef.current.paused) {
      audioRef.current.play().catch((e) => console.error('Playback failed', e));
    } else if (!isPlaying && !audioRef.current.paused) {
      audioRef.current.pause();
    }
  }, [isPlaying]);

  // Handle Seek
  useEffect(() => {
    if (!audioRef.current) return;
    if (Math.abs(audioRef.current.currentTime - currentTime) > 0.5) {
      audioRef.current.currentTime = currentTime;
    }
  }, [currentTime]);

  // Handle File Load & Waveform Generation
  useEffect(() => {
    if (!audioFile) return;

    const loadAudio = async () => {
      setIsDecoding(true);
      const audioUrl = URL.createObjectURL(audioFile);

      if (audioRef.current) {
        audioRef.current.src = audioUrl;
      }

      try {
        const arrayBuffer = await audioFile.arrayBuffer();
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const decodedBuffer = await audioContext.decodeAudioData(arrayBuffer);
        setAudioBuffer(decodedBuffer);
      } catch (error) {
        console.error('Error decoding audio', error);
      } finally {
        setIsDecoding(false);
      }
    };

    loadAudio();
  }, [audioFile]);

  // Draw Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !audioBuffer) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = container.clientWidth;
    const height = container.clientHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const totalBars = 200;
    const barGap = 2;
    const barWidth = (width - (totalBars - 1) * barGap) / totalBars;
    const centerHeight = height / 2;

    const rawData = audioBuffer.getChannelData(0);
    const step = Math.floor(rawData.length / totalBars);

    // Normalize
    let maxAmplitude = 0;
    for (let i = 0; i < totalBars; i++) {
      let max = 0;
      for (let j = 0; j < step; j++) {
        const val = Math.abs(rawData[i * step + j]);
        if (val > max) max = val;
      }
      if (max > maxAmplitude) maxAmplitude = max;
    }
    const normalizationFactor = maxAmplitude > 0 ? 0.9 / maxAmplitude : 1;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < totalBars; i++) {
      let max = 0;
      for (let j = 0; j < step; j++) {
        const datum = Math.abs(rawData[i * step + j]);
        if (datum > max) max = datum;
      }

      const barHeight = Math.max(2, max * normalizationFactor * centerHeight * 0.85);
      const x = i * (barWidth + barGap);

      const progress = currentTime / duration;
      const barProgress = i / totalBars;
      const isPlayed = barProgress < progress;

      // Rounded bar caps
      const radius = Math.min(barWidth / 2, 2);

      if (isPlayed) {
        // Gradient from orange to deep orange
        const gradient = ctx.createLinearGradient(x, centerHeight - barHeight, x, centerHeight + barHeight);
        gradient.addColorStop(0, '#fb923c');   // orange-400
        gradient.addColorStop(0.5, '#f97316'); // orange-500
        gradient.addColorStop(1, '#ea580c');   // orange-600
        ctx.fillStyle = gradient;
      } else {
        ctx.fillStyle = '#3f3f46'; // zinc-700
      }

      // Top bar (rounded)
      drawRoundedRect(ctx, x, centerHeight - barHeight, barWidth, barHeight, radius, 'top');

      // Bottom bar (rounded, slightly dimmer)
      if (!isPlayed) {
        ctx.fillStyle = '#27272a'; // zinc-800
      }
      drawRoundedRect(ctx, x, centerHeight + 1, barWidth, barHeight * 0.6, radius, 'bottom');
    }

    // Center line
    ctx.fillStyle = 'rgba(39, 39, 42, 0.6)';
    ctx.fillRect(0, centerHeight, width, 1);
  }, [audioBuffer, currentTime, duration]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!containerRef.current || !duration) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const clickRatio = x / rect.width;
    const newTime = clickRatio * duration;

    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
      onTimeUpdate(newTime);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('audio/')) {
        onFileSelect(file);
      }
    }
  };

  /* ─── Empty State (No file) ─── */
  if (!audioFile) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center h-full min-h-[250px] border-2 border-dashed rounded-2xl transition-all duration-300 overflow-hidden group ${dragActive
            ? 'border-orange-500 bg-orange-500/5'
            : 'border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900/50 hover:border-zinc-700'
          }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        ></div>

        <label className="cursor-pointer flex flex-col items-center p-10 w-full h-full justify-center relative z-10">
          <div
            className={`p-5 rounded-2xl mb-5 transition-all duration-300 ${dragActive
                ? 'bg-orange-500 text-white scale-110 shadow-xl shadow-orange-500/20'
                : 'bg-zinc-800/80 text-zinc-500 group-hover:bg-zinc-800 group-hover:text-zinc-400 group-hover:scale-105'
              }`}
          >
            <Upload className="w-8 h-8" />
          </div>
          <span
            className={`font-semibold text-lg transition-colors duration-200 ${dragActive ? 'text-orange-400' : 'text-zinc-300'
              }`}
          >
            {dragActive ? 'Drop audio file here' : 'Upload Audio File'}
          </span>
          <span className="text-zinc-600 text-sm mt-2 text-center max-w-xs leading-relaxed">
            Drag & drop or click to browse
            <br />
            <span className="text-zinc-700">MP3, WAV, M4A, OGG supported</span>
          </span>
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onFileSelect(e.target.files[0])}
          />
        </label>
      </div>
    );
  }

  /* ─── Player State ─── */
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      className="relative flex flex-col h-full bg-zinc-900/80 rounded-2xl overflow-hidden shadow-2xl shadow-black/30 ring-1 ring-zinc-800/60 animate-fade-in-scale"
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {dragActive && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center border-2 border-orange-500 border-dashed rounded-2xl">
          <div className="flex flex-col items-center text-orange-500 animate-fade-in">
            <FileAudio className="w-12 h-12 mb-2" />
            <span className="font-bold">Drop to replace audio</span>
          </div>
        </div>
      )}

      {/* Header / Info */}
      <div className="p-5 border-b border-zinc-800/40 flex justify-between items-center glass">
        <div className="flex items-center gap-4">
          {/* Play/Pause Button */}
          <button
            onClick={onTogglePlay}
            disabled={isDecoding}
            className={`relative h-11 w-11 rounded-full flex items-center justify-center transition-all duration-300 ${isDecoding
                ? 'bg-zinc-800 text-zinc-500'
                : isPlaying
                  ? 'bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-900/30 hover:shadow-orange-900/40 hover:scale-105'
                  : 'bg-gradient-to-br from-orange-500/20 to-orange-600/10 text-orange-400 border border-orange-500/30 hover:from-orange-500 hover:to-orange-600 hover:text-white hover:scale-105'
              }`}
          >
            {isDecoding ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0">
            <h3 className="font-semibold text-zinc-100 truncate max-w-[180px] text-sm">{audioFile.name}</h3>
            <p className="text-xs text-zinc-500 font-mono tabular-nums mt-0.5">
              {formatTime(currentTime)} <span className="text-zinc-700">/</span> {formatTime(duration)}
            </p>
          </div>
        </div>

        {onReset && (
          <button
            onClick={onReset}
            className="p-2 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all duration-200 hover:scale-105"
            title="Reset Audio & JSON"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="px-5">
        <div className="progress-track" onClick={handleCanvasClick}>
          <div className="progress-fill" style={{ width: `${progressPercent}%` }}></div>
        </div>
      </div>

      {/* Visualizer Area */}
      <div className="flex-1 relative bg-zinc-950/50 flex items-center justify-center min-h-[140px]" ref={containerRef}>
        {isDecoding && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/80 z-10 animate-fade-in">
            <div className="text-center">
              <Loader2 className="w-8 h-8 text-orange-500 animate-spin mx-auto mb-3" />
              <span className="text-zinc-400 text-sm font-medium">Generating Waveform...</span>
            </div>
          </div>
        )}
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-crosshair hover:opacity-95 transition-opacity"
          onClick={handleCanvasClick}
        />
      </div>
    </div>
  );
};

/* ─── Helpers ─── */
const formatTime = (seconds: number) => {
  if (!seconds) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

/**
 * Draw a rectangle with rounded corners on top or bottom only.
 */
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  side: 'top' | 'bottom'
) {
  r = Math.min(r, w / 2, h);
  ctx.beginPath();
  if (side === 'top') {
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
  }
  ctx.closePath();
  ctx.fill();
}

export default memo(AudioVisualizer);