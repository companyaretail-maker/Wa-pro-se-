import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Bot,
  User,
  Loader2,
  Sparkles,
  MessageSquare,
  Mic,
  MicOff,
  Globe,
  Trash2,
  ExternalLink,
  ChevronDown,
  ShieldCheck,
  Scale,
  FileText,
  Clock,
  Zap,
  CheckCircle2,
  Search,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  modelUsed?: string;
  sources?: { title: string; uri: string }[];
  webSearchQueries?: string[];
  timestamp?: string;
}

export type RolePreset = 'constitutional' | 'procedural' | 'pleading';
export type ModelChoice = 'gemini-4-hydrogen' | 'gemini-4-neon' | 'gemini-4-carbon' | 'gemini-3.1-flash-lite';

interface GeminiChatBotProps {
  onClose?: () => void;
  initialPrompt?: string;
}

export const GeminiChatBot: React.FC<GeminiChatBotProps> = ({ onClose, initialPrompt }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState(initialPrompt || '');
  const [isLoading, setIsLoading] = useState(false);
  const [model, setModel] = useState<ModelChoice>('gemini-4-hydrogen');
  const [rolePreset, setRolePreset] = useState<RolePreset>('procedural');
  const [useSearch, setUseSearch] = useState<boolean>(false);
  const [quotaNotice, setQuotaNotice] = useState<string | null>(null);
  
  // Audio recording & transcription states
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, isTranscribing]);

  // Handle microphone recording
  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Microphone recording is not supported in this browser.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      let mimeType = 'audio/webm';
      if (typeof MediaRecorder.isTypeSupported === 'function') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        }
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        await processAudioBlob(audioBlob, mimeType);
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);

      timerIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Error accessing microphone:', err);
      alert('Could not access microphone. Please check your browser permissions.');
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const processAudioBlob = async (blob: Blob, mimeType: string) => {
    setIsTranscribing(true);
    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onloadend = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(blob);
      const audioBase64 = await base64Promise;

      const res = await fetch('/api/gemini/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64, mimeType }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to transcribe audio.');
      }

      const data = await res.json();
      if (data.text) {
        setInput((prev) => (prev ? `${prev} ${data.text}` : data.text));
        inputRef.current?.focus();
      }
    } catch (err: any) {
      console.error('Transcription error:', err);
      alert(`Transcription error: ${err.message || 'Could not transcribe speech'}`);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanText = input.trim();
    if (!cleanText || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: cleanText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const historyPayload = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          model,
          useSearch,
          rolePreset,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok && !data.content) {
        let errMessage = data.error || `HTTP error ${response.status}`;
        try {
          const parsed = JSON.parse(errMessage);
          if (parsed.error?.message) errMessage = parsed.error.message;
        } catch {
          // not json
        }
        throw new Error(errMessage);
      }

      if (data.quotaExceeded) {
        setQuotaNotice('Rate limit reached (429). Switched to Gemini 3.1 Flash Lite; verify your paid API key in Settings > Secrets if needed.');
        setModel('gemini-3.1-flash-lite');
        setUseSearch(false);
      }

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.content || 'No response received from assistant.',
        modelUsed: data.modelUsed,
        sources: data.sources,
        webSearchQueries: data.webSearchQueries,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error('Gemini chat error:', error);
      let errorStr = String(error?.message || error || '');
      try {
        const parsed = JSON.parse(errorStr);
        if (parsed.error?.message) errorStr = parsed.error.message;
      } catch {
        // keep string
      }

      const isQuota =
        errorStr.includes('429') ||
        errorStr.includes('RESOURCE_EXHAUSTED') ||
        errorStr.includes('quota') ||
        errorStr.includes('rate-limits');

      if (isQuota) {
        setQuotaNotice('Gemini API Rate Limit Reached (429). Switched to Flash Lite.');
        setModel('gemini-3.1-flash-lite');
        setUseSearch(false);
      }

      const displayContent = isQuota
        ? `⚠️ **Gemini Rate Limit Reached (429 RESOURCE_EXHAUSTED)**\n\nPlease verify your billing-enabled API key in **Settings > Secrets**, or retry using Gemini 3.1 Flash-Lite.\n\n*Details:* ${errorStr}`
        : `Error: ${errorStr || 'Failed to communicate with Gemini Legal Assistant.'}`;

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: displayContent,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const retryWithFlashLite = async () => {
    // Find the last user message
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    setModel('gemini-3.1-flash-lite');
    setUseSearch(false);
    setIsLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => !m.content.includes('429 RESOURCE_EXHAUSTED'))
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          model: 'gemini-3.1-flash-lite',
          useSearch: false,
          rolePreset,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok && !data.content) {
        throw new Error(data.error || `HTTP error ${response.status}`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.content || 'Guidance received.',
          modelUsed: data.modelUsed || 'gemini-3.1-flash-lite',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setQuotaNotice(null);
    } catch (err: any) {
      setQuotaNotice(err.message || 'Retry failed. Please verify your API key in Settings > Secrets.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickPrompt = (promptText: string) => {
    setInput(promptText);
    inputRef.current?.focus();
  };

  const clearChat = () => {
    if (messages.length > 0 && confirm('Clear conversation history?')) {
      setMessages([]);
    }
  };

  return (
    <div
      className="flex flex-col bg-[var(--surface)] border border-[var(--border)] rounded-lg overflow-hidden shadow-2xl relative max-w-5xl mx-auto my-4 w-full"
      style={{ height: '78vh' }}
    >
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-black/60 border-b border-[var(--border)] shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[var(--accent)]/15 rounded border border-[var(--accent)]/40 shadow-xs">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-oswald text-lg font-bold text-[var(--ink)] uppercase tracking-wide">
                Gemini Legal Assistant
              </h2>
              <span className="text-[10px] font-mono-code font-bold px-2 py-0.5 rounded bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30">
                Washington Pro Se
              </span>
            </div>
            <p className="text-xs font-mono-code text-[var(--ink-muted)] flex items-center gap-2">
              <span>CR 6 &amp; Civil Rules</span>
              <span>•</span>
              <span>Common Law &amp; Due Process</span>
              <span>•</span>
              <span>Search Grounded</span>
            </p>
          </div>
        </div>

        {/* Controls: Model & Role selection + Search toggle */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-code">
          {/* Model Selector */}
          <div className="flex items-center bg-[#18181b] border border-[var(--border)] rounded px-2 py-1">
            <span className="text-[var(--ink-muted)] text-[10px] uppercase font-bold mr-1.5">Model:</span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as ModelChoice)}
              className="bg-transparent text-[var(--ink)] focus:outline-none cursor-pointer text-xs font-semibold"
            >
              <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Standard)</option>
              <option value="gemini-4-neon">Gemini 4 Neon (Complex · Paid)</option>
              <option value="gemini-4-carbon">Gemini 4 Carbon (Deep Reasoning · Paid)</option>
              <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Fast)</option>
            </select>
          </div>

          {/* Role Preset Selector */}
          <div className="flex items-center bg-[#18181b] border border-[var(--border)] rounded px-2 py-1">
            <span className="text-[var(--ink-muted)] text-[10px] uppercase font-bold mr-1.5">Role:</span>
            <select
              value={rolePreset}
              onChange={(e) => setRolePreset(e.target.value as RolePreset)}
              className="bg-transparent text-[var(--ink)] focus:outline-none cursor-pointer text-xs"
            >
              <option value="constitutional">Constitutional &amp; Common Law</option>
              <option value="procedural">Procedural &amp; CR Deadlines</option>
              <option value="pleading">Court Pleading Drafter (GR 14)</option>
            </select>
          </div>

          {/* Search Grounding Toggle */}
          <button
            type="button"
            onClick={() => setUseSearch(!useSearch)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded border transition-colors cursor-pointer ${
              useSearch
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 font-semibold'
                : 'bg-black/30 border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
            title="Toggle Google Search Grounding for current statutes and local court rules"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Search Grounding</span>
          </button>

          {/* Clear Button */}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearChat}
              className="p-1.5 text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
              title="Clear conversation"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quota Notice Banner */}
      {quotaNotice && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-5 py-2 flex items-center justify-between text-xs text-amber-300 font-mono-code shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{quotaNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setQuotaNotice(null)}
            className="text-amber-400/80 hover:text-amber-200 cursor-pointer ml-3 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Messages Scrollable Thread */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#0D0D0E]/80">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-5 py-6">
            <div className="w-14 h-14 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/30 flex items-center justify-center">
              <Sparkles className="w-7 h-7 text-[var(--accent)]" />
            </div>

            <div className="max-w-xl text-[var(--ink-muted)]">
              <h3 className="font-oswald text-lg font-bold text-[var(--ink)] uppercase tracking-wide">
                Welcome to Gemini Legal Assistant
              </h3>
              <p className="text-xs font-mono-code mt-1.5 text-gray-300">
                Powered by Google Gemini models with live Google Search Grounding and microphone voice transcription.
              </p>
              <p className="text-xs mt-2 leading-relaxed">
                Strict procedural guidance based explicitly on Washington State Civil Rules (CR 6, CR 56),
                General Rules (GR 14, GR 22), and county Local Court Rules for motion timelines, pleading formatting,
                and court deadlines.
              </p>
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="w-full max-w-2xl pt-2">
              <p className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-2.5 text-left">
                Suggested Washington Pro Se Inquiries:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                <button
                  onClick={() =>
                    handleQuickPrompt(
                      'How do I calculate response and reply deadlines under Washington Civil Rule 6 (CR 6) and local rules?'
                    )
                  }
                  className="p-2.5 rounded bg-[#18181b] border border-[var(--border)] hover:border-[var(--accent)]/50 text-xs text-[var(--ink)] hover:text-[var(--accent)] transition-all flex items-start gap-2 cursor-pointer group text-left"
                >
                  <Clock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span className="leading-snug">Calculate CR 6 response &amp; reply deadlines</span>
                </button>

                <button
                  onClick={() =>
                    handleQuickPrompt(
                      'What are the mandatory requirements for serving a Summons and Complaint under Washington CR 4?'
                    )
                  }
                  className="p-2.5 rounded bg-[#18181b] border border-[var(--border)] hover:border-[var(--accent)]/50 text-xs text-[var(--ink)] hover:text-[var(--accent)] transition-all flex items-start gap-2 cursor-pointer group text-left"
                >
                  <Scale className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span className="leading-snug">Requirements for Personal Service under CR 4</span>
                </button>

                <button
                  onClick={() =>
                    handleQuickPrompt(
                      'How do I draft a Declaration in Support of a Motion under Washington State GR 14 pleading format?'
                    )
                  }
                  className="p-2.5 rounded bg-[#18181b] border border-[var(--border)] hover:border-[var(--accent)]/50 text-xs text-[var(--ink)] hover:text-[var(--accent)] transition-all flex items-start gap-2 cursor-pointer group text-left"
                >
                  <FileText className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span className="leading-snug">Drafting Washington court declaration (GR 14)</span>
                </button>

                <button
                  onClick={() =>
                    handleQuickPrompt(
                      'Explain the 5th and 14th Amendment Due Process protections if opposing counsel filed a surprise short-notice motion.'
                    )
                  }
                  className="p-2.5 rounded bg-[#18181b] border border-[var(--border)] hover:border-[var(--accent)]/50 text-xs text-[var(--ink)] hover:text-[var(--accent)] transition-all flex items-start gap-2 cursor-pointer group text-left"
                >
                  <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span className="leading-snug">Due Process defense against short-notice motions</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded bg-[var(--accent)]/20 border border-[var(--accent)]/50 flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[78%] rounded-lg p-4 text-sm ${
                  msg.role === 'user'
                    ? 'bg-[var(--accent)] text-[#0D0D0E] font-medium shadow-md'
                    : 'bg-[#141416] border border-[var(--border)] text-[var(--ink)] shadow-md'
                }`}
              >
                {/* Header info in assistant bubble */}
                {msg.role === 'assistant' && (
                  <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-white/10 text-[11px] font-mono-code text-[var(--ink-muted)]">
                    <span className="font-bold text-[var(--accent)] flex items-center gap-1.5">
                      <Bot className="w-3.5 h-3.5" />
                      Gemini Legal Assistant
                    </span>
                    {msg.modelUsed && (
                      <span className="px-1.5 py-0.5 rounded bg-black/40 text-gray-300 border border-white/10 text-[10px]">
                        {msg.modelUsed}
                      </span>
                    )}
                  </div>
                )}

                {/* Message body */}
                <div className="whitespace-pre-wrap leading-relaxed space-y-2 text-[13.5px]">
                  {msg.content}
                </div>

                {/* Inline 429 Quota Exhaustion Quick Action */}
                {msg.role === 'assistant' && (msg.content.includes('429 RESOURCE_EXHAUSTED') || msg.content.includes('Rate Limit Reached') || msg.content.includes('Free-Tier Rate Limit')) && (
                  <div className="mt-3 pt-3 border-t border-amber-500/30 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={retryWithFlashLite}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border border-amber-500/50 text-xs font-mono-code font-bold cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>⚡ Retry with Gemini Flash-Lite (No Search)</span>
                    </button>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      Uses fastest throughput model
                    </span>
                  </div>
                )}

                {/* Search Grounding Sources */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3.5 pt-3 border-t border-white/10">
                    <div className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 mb-1.5">
                      <Globe className="w-3.5 h-3.5" />
                      <span>Verified Google Search Sources:</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.sources.map((src, idx) => (
                        <a
                          key={idx}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-black/40 hover:bg-black/70 border border-emerald-500/30 hover:border-emerald-500 text-[11px] text-emerald-300 rounded transition-colors"
                        >
                          <span className="truncate max-w-[200px]">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Timestamp */}
                {msg.timestamp && (
                  <div
                    className={`mt-2 text-[10px] font-mono-code text-right ${
                      msg.role === 'user' ? 'text-black/60' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded bg-[var(--ink)]/10 border border-[var(--border)] flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  <User className="w-4 h-4 text-[var(--ink)]" />
                </div>
              )}
            </div>
          ))
        )}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex gap-3.5 justify-start animate-fade-in">
            <div className="w-8 h-8 rounded bg-[var(--accent)]/20 border border-[var(--accent)]/50 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[var(--accent)] animate-pulse" />
            </div>
            <div className="bg-[#141416] border border-[var(--border)] rounded-lg p-3.5 text-xs text-[var(--ink-muted)] flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
              <span className="font-mono-code">
                {useSearch
                  ? 'Gemini is researching Washington court rules & statutes...'
                  : 'Gemini is analyzing your legal question...'}
              </span>
            </div>
          </div>
        )}

        {/* Transcribing Indicator */}
        {isTranscribing && (
          <div className="flex gap-3.5 justify-start animate-fade-in">
            <div className="w-8 h-8 rounded bg-amber-500/20 border border-amber-500/50 flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4 text-amber-400 animate-pulse" />
            </div>
            <div className="bg-[#141416] border border-amber-500/30 rounded-lg p-3.5 text-xs text-amber-300 flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              <span className="font-mono-code">
                Transcribing audio with gemini-3.5-transcribe...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input & Microphone Bar */}
      <div className="p-3.5 bg-black/60 border-t border-[var(--border)] shrink-0">
        {/* Recording Status Banner */}
        {isRecording && (
          <div className="mb-2.5 px-3 py-1.5 rounded bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-mono-code flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
              <span>Recording audio ({recordingSeconds}s)... Speak clearly into your microphone</span>
            </div>
            <button
              type="button"
              onClick={stopRecording}
              className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white rounded text-[11px] font-bold uppercase tracking-wider cursor-pointer"
            >
              Done / Transcribe
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          {/* Microphone Recording Button */}
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isLoading || isTranscribing}
            className={`p-3 rounded-md border transition-all cursor-pointer flex items-center justify-center shrink-0 ${
              isRecording
                ? 'bg-red-500 text-white border-red-400 shadow-lg shadow-red-500/30 animate-pulse'
                : 'bg-[#18181b] border-[var(--border)] text-gray-300 hover:text-[var(--accent)] hover:border-[var(--accent)]/50'
            }`}
            title={isRecording ? 'Stop recording and transcribe' : 'Record voice with gemini-3.5-transcribe'}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Text Input */}
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isRecording
                ? 'Listening to microphone...'
                : isTranscribing
                ? 'Transcribing speech...'
                : 'Ask Gemini about Washington rules, deadlines, statutes, or pleading drafting...'
            }
            disabled={isLoading || isRecording || isTranscribing}
            className="flex-1 bg-[#141416] border border-[var(--border)] rounded-md px-4 py-2.5 text-sm text-[var(--ink)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-50 transition-colors"
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={!input.trim() || isLoading || isRecording || isTranscribing}
            className="px-5 py-2.5 bg-[var(--accent)] text-[#0D0D0E] font-bold rounded-md hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow-sm shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline text-xs uppercase font-mono-code font-bold">Send</span>
              </>
            )}
          </button>
        </form>

        <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--ink-muted)] mt-2 px-1">
          <span>
            Model: <strong className="text-gray-300">{model}</strong> • Search: <strong className="text-gray-300">{useSearch ? 'ON' : 'OFF'}</strong>
          </span>
          <span>Mic audio transcribed using gemini-3.5-transcribe</span>
        </div>
      </div>
    </div>
  );
};
