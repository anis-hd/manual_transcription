import React, { useEffect, useState } from 'react';
import { TranscriptionData } from '../types';
import { AlertCircle, CheckCircle2, Copy, FileJson, ClipboardPaste } from 'lucide-react';

interface JsonEditorProps {
  data: TranscriptionData | null;
  onChange: (newData: TranscriptionData) => void;
}

const JsonEditor: React.FC<JsonEditorProps> = ({ data, onChange }) => {
  const [text, setText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [lineCount, setLineCount] = useState(0);

  // Sync text when data changes externally
  useEffect(() => {
    if (!data) {
      if (text && text.trim() !== '') {
        // User has typed but data was cleared externally — keep user text
      } else {
        setText('');
      }
      return;
    }

    try {
      const currentParsed = JSON.parse(text || '{}');
      if (JSON.stringify(currentParsed) !== JSON.stringify(data)) {
        setText(JSON.stringify(data, null, 2));
      }
    } catch {
      setText(JSON.stringify(data, null, 2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Track line count
  useEffect(() => {
    setLineCount(text ? text.split('\n').length : 0);
  }, [text]);

  const validateJson = (jsonString: string) => {
    if (!jsonString.trim()) {
      setError(null);
      return;
    }
    try {
      const parsed = JSON.parse(jsonString);
      setError(null);
      if (typeof parsed === 'object' && parsed !== null && Array.isArray(parsed.transcription_segments)) {
        onChange(parsed as TranscriptionData);
      } else {
        setError("Missing 'transcription_segments' array");
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);
    validateJson(newText);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
  };

  const handlePasteButton = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      const corrected = clipText.replace(/آنا/g, 'أنا');
      setText(corrected);
      validateJson(corrected);
    } catch {
      // Clipboard API not available
    }
  };

  const handleNativePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const clipText = e.clipboardData.getData('text');
    const corrected = clipText.replace(/آنا/g, 'أنا');

    const target = e.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;
    const newValue = text.substring(0, start) + corrected + text.substring(end);

    setText(newValue);
    validateJson(newValue);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900/80 rounded-xl border border-zinc-800/60 shadow-2xl shadow-black/20 overflow-hidden animate-fade-in-scale">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 glass border-b border-zinc-800/40">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-md bg-zinc-800/60">
            <FileJson className="w-4 h-4 text-zinc-400" />
          </div>
          <span className="text-sm font-semibold text-zinc-300">Raw JSON</span>
          {lineCount > 0 && (
            <span className="text-[10px] text-zinc-600 font-mono tabular-nums">{lineCount} lines</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Status Badge */}
          {error ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-3.5 h-3.5 text-red-400" />
              <span className="text-[11px] font-medium text-red-400 max-w-[120px] truncate">{error}</span>
            </div>
          ) : text.trim() ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[11px] font-medium text-emerald-400">Valid</span>
            </div>
          ) : null}

          <div className="h-5 w-px bg-zinc-800/60 mx-0.5"></div>

          <button
            onClick={handlePasteButton}
            className="p-1.5 hover:bg-zinc-800/60 rounded-lg text-zinc-600 hover:text-zinc-300 transition-all duration-200"
            title="Paste from clipboard"
          >
            <ClipboardPaste className="w-4 h-4" />
          </button>
          <button
            onClick={handleCopy}
            className="p-1.5 hover:bg-zinc-800/60 rounded-lg text-zinc-600 hover:text-zinc-300 transition-all duration-200"
            title="Copy to clipboard"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 relative overflow-hidden">
        {/* Empty state prompt */}
        {!text.trim() && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="text-center animate-fade-in">
              <div className="p-4 rounded-2xl bg-zinc-800/20 mb-3 inline-block">
                <ClipboardPaste className="w-8 h-8 text-zinc-700" />
              </div>
              <p className="text-zinc-600 text-sm font-medium">Paste your transcription JSON here</p>
              <p className="text-zinc-700 text-xs mt-1">or click the paste button above</p>
            </div>
          </div>
        )}
        <textarea
          className={`w-full h-full bg-zinc-950/60 p-5 font-mono text-sm leading-relaxed resize-none focus:outline-none transition-all duration-200 ${error
            ? 'text-red-200/80 focus:ring-1 focus:ring-red-500/30'
            : 'text-zinc-300 focus:ring-1 focus:ring-zinc-700/50'
            } ${!text.trim() ? 'text-transparent caret-zinc-500' : ''}`}
          value={text}
          onChange={handleChange}
          onPaste={handleNativePaste}
          spellCheck={false}
          placeholder=" "
        />
      </div>
    </div>
  );
};

export default JsonEditor;