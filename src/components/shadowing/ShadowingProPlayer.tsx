import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Repeat,
  X,
  Mic,
  Square,
  Plus,
  Trash2,
  Bookmark,
  CheckCircle2,
  Heart,
  ExternalLink,
  Volume2,
  Clock,
} from 'lucide-react';
import { ShadowingVideo } from '../../types';
import { useApp } from '../../context/AppContext';
import { parseYouTubeId } from '../../services/storageRepository';
import { Badge, Card } from '../ui/CommonUI';

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setPlaybackRate: (rate: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement | string,
    opts: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { data: number; target: YTPlayer }) => void;
      };
    }
  ) => YTPlayer;
  PlayerState?: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

let ytApiPromise: Promise<YTGlobal | null> | null = null;

function loadYouTubeApi(): Promise<YTGlobal | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const w = window as unknown as { YT?: YTGlobal; onYouTubeIframeAPIReady?: () => void };
  if (w.YT && w.YT.Player) return Promise.resolve(w.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevCallback = w.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(() => {
      resolve(w.YT && w.YT.Player ? w.YT : null);
    }, 6000);

    w.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      prevCallback?.();
      resolve(w.YT || null);
    };

    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

interface ShadowingProPlayerProps {
  video: ShadowingVideo;
  topicTitle?: string;
  onClose: () => void;
}

const SPEEDS = [0.5, 0.75, 0.85, 1.0, 1.25];

export const ShadowingProPlayer: React.FC<ShadowingProPlayerProps> = ({
  video,
  topicTitle,
  onClose,
}) => {
  const { data, updateShadowingVideo, addVideoNote, deleteVideoNote, notify } = useApp();
  const ytId = parseYouTubeId(video.url);

  const playerMountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);

  const [apiReady, setApiReady] = useState(false);
  const [fallbackEmbed, setFallbackEmbed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);

  // A-B Loop state
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [loopActive, setLoopActive] = useState(false);

  // Notes state
  const [noteText, setNoteText] = useState('');
  const notes = data.videoNotes?.[video.id] || [];

  // Built-in Shadowing Voice Recorder (MediaRecorder)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean up recorded object URL
  useEffect(() => {
    return () => {
      if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [recordedAudioUrl]);

  // Recording timer
  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  // Reset loop & init YT Player when video changes
  useEffect(() => {
    setLoopA(null);
    setLoopB(null);
    setLoopActive(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setPlaybackRate(1.0);
    setApiReady(false);
    setFallbackEmbed(false);

    if (!ytId) return;
    let cancelled = false;

    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      if (!YT || !YT.Player || !playerMountRef.current) {
        setFallbackEmbed(true);
        return;
      }

      playerMountRef.current.innerHTML = '';
      const host = document.createElement('div');
      playerMountRef.current.appendChild(host);

      try {
        const player = new YT.Player(host, {
          videoId: ytId,
          playerVars: {
            autoplay: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              playerRef.current = e.target;
              setApiReady(true);
              setDuration(e.target.getDuration() || 0);
            },
            onStateChange: (e) => {
              if (cancelled) return;
              // 1 = PLAYING
              setIsPlaying(e.data === 1);
              if (e.target.getDuration) {
                setDuration(e.target.getDuration() || 0);
              }
            },
          },
        });
        playerRef.current = player;
      } catch {
        setFallbackEmbed(true);
      }
    });

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [ytId]);

  // Poll current time & enforce A-B Loop
  useEffect(() => {
    if (!apiReady) return;
    const interval = window.setInterval(() => {
      const p = playerRef.current;
      if (!p || typeof p.getCurrentTime !== 'function') return;
      const t = p.getCurrentTime() || 0;
      setCurrentTime(t);
      if (loopActive && loopA !== null && loopB !== null && loopB > loopA) {
        if (t >= loopB || t < loopA - 0.5) {
          p.seekTo(loopA, true);
        }
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [apiReady, loopActive, loopA, loopB]);

  const handleTogglePlay = () => {
    const p = playerRef.current;
    if (!p) return;
    if (isPlaying) p.pauseVideo();
    else p.playVideo();
  };

  const handleSeekDelta = (delta: number) => {
    const p = playerRef.current;
    if (!p) return;
    const cur = p.getCurrentTime ? p.getCurrentTime() : currentTime;
    const target = Math.max(0, cur + delta);
    p.seekTo(target, true);
    setCurrentTime(target);
  };

  const handleJumpTo = (sec: number) => {
    const p = playerRef.current;
    if (!p) return;
    p.seekTo(sec, true);
    p.playVideo();
    setCurrentTime(sec);
  };

  const handleSetSpeed = (rate: number) => {
    setPlaybackRate(rate);
    try {
      playerRef.current?.setPlaybackRate(rate);
    } catch {
      // ignore
    }
  };

  const handleSetLoopA = () => {
    const t = playerRef.current?.getCurrentTime?.() ?? currentTime;
    setLoopA(t);
    if (loopB !== null && loopB <= t) {
      setLoopB(null);
      setLoopActive(false);
    }
  };

  const handleSetLoopB = () => {
    const t = playerRef.current?.getCurrentTime?.() ?? currentTime;
    const start = loopA !== null ? loopA : Math.max(0, t - 6);
    if (t <= start + 0.5) {
      notify('Điểm B cần lớn hơn điểm A ít nhất 1 giây.', 'warning');
      return;
    }
    setLoopA(start);
    setLoopB(t);
    setLoopActive(true);
    playerRef.current?.seekTo(start, true);
    playerRef.current?.playVideo();
  };

  const handleClearLoop = () => {
    setLoopA(null);
    setLoopB(null);
    setLoopActive(false);
  };

  const handleStartRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      notify('Trình duyệt hiện tại không hỗ trợ ghi âm micro (MediaRecorder).', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
        setRecordedAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsRecording(true);
    } catch {
      notify('Không thể truy cập micro. Hãy cấp quyền Micro cho trình duyệt.', 'warning');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    const t = playerRef.current?.getCurrentTime?.() ?? currentTime;
    addVideoNote(video.id, t, noteText);
    setNoteText('');
  };

  return (
    <Card className="overflow-hidden border-2 border-indigo-200 dark:border-indigo-800/80 shadow-lg">
      {/* Studio Top Bar */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold uppercase tracking-wider">
            Shadowing Pro Studio
          </span>
          {topicTitle && (
            <span className="px-2.5 py-0.5 rounded-full bg-black/20 text-xs font-medium">
              {topicTitle}
            </span>
          )}
          <h3 className="text-sm sm:text-base font-bold truncate max-w-xl">{video.title}</h3>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => updateShadowingVideo(video.id, { isWatched: !video.isWatched })}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
              video.isWatched ? 'bg-emerald-500 text-white' : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {video.isWatched ? 'Đã xem' : 'Đánh dấu xem'}
          </button>
          <button
            onClick={() => updateShadowingVideo(video.id, { isFavorite: !video.isFavorite })}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
            title="Yêu thích"
          >
            <Heart className="w-4 h-4" fill={video.isFavorite ? 'currentColor' : 'none'} />
          </button>
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
            title="Mở trên YouTube"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-rose-500 text-white transition-colors"
            title="Đóng Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main 2-Column Studio Body */}
      <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        {/* Left: Video + Controls + Recorder */}
        <div className="lg:col-span-7 p-4 sm:p-5 space-y-4">
          {/* Video Container */}
          <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-950 relative">
            {ytId ? (
              fallbackEmbed ? (
                <iframe
                  className="w-full h-full"
                  src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                  title={video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div
                  ref={playerMountRef}
                  className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full"
                />
              )
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-300 text-sm">
                Video nguồn ngoài — mở trực tiếp bằng nút góc phải.
              </div>
            )}
          </div>

          {/* Pro Playback Controls */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
            {/* Row 1: Transport & Speed */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!apiReady}
                  onClick={() => handleSeekDelta(-5)}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 disabled:opacity-40 inline-flex items-center gap-1"
                  title="Lùi 5 giây"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> -5s
                </button>
                <button
                  type="button"
                  disabled={!apiReady}
                  onClick={() => handleSeekDelta(-3)}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 disabled:opacity-40"
                  title="Lùi 3 giây"
                >
                  -3s
                </button>
                <button
                  type="button"
                  disabled={!apiReady}
                  onClick={handleTogglePlay}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Tạm dừng' : 'Phát'}
                </button>
                <button
                  type="button"
                  disabled={!apiReady}
                  onClick={() => handleSeekDelta(3)}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 disabled:opacity-40 inline-flex items-center gap-1"
                  title="Tua tới 3 giây"
                >
                  +3s <RotateCw className="w-3.5 h-3.5" />
                </button>
                <span className="ml-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                  {formatTime(currentTime)}
                  {duration > 0 ? ` / ${formatTime(duration)}` : ''}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <span className="text-[11px] font-semibold text-slate-400 mr-1">Tốc độ:</span>
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={!apiReady}
                    onClick={() => handleSetSpeed(s)}
                    className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                      playbackRate === s
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: A-B Loop Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 mr-1">
                  <Repeat className="w-3.5 h-3.5 text-indigo-500" /> A–B Loop:
                </span>
                <button
                  type="button"
                  disabled={!apiReady}
                  onClick={handleSetLoopA}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-indigo-400 disabled:opacity-40"
                >
                  Đặt điểm A {loopA !== null ? `(${formatTime(loopA)})` : ''}
                </button>
                <button
                  type="button"
                  disabled={!apiReady}
                  onClick={handleSetLoopB}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-indigo-400 disabled:opacity-40"
                >
                  Đặt điểm B {loopB !== null ? `(${formatTime(loopB)})` : ''}
                </button>
                {loopA !== null && loopB !== null && (
                  <>
                    <button
                      type="button"
                      onClick={() => setLoopActive((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        loopActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {loopActive ? 'Đang lặp A→B' : 'Tạm tắt lặp'}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearLoop}
                      className="px-2 py-1 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      Xóa lặp
                    </button>
                  </>
                )}
              </div>
              {!apiReady && !fallbackEmbed && (
                <span className="text-[11px] text-slate-400">Đang kết nối điều khiển YouTube...</span>
              )}
            </div>
          </div>

          {/* Built-in Voice Recorder for Shadowing Self-Check */}
          <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Ghi âm nhại giọng (Shadowing Voice Recorder)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ghi lại đoạn bạn đọc theo video rồi nghe lại ngay để tự chỉnh ngữ điệu & âm cuối.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isRecording ? (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 animate-pulse"
                >
                  <Square className="w-3.5 h-3.5 fill-current" /> Dừng ({formatTime(recordingSeconds)})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Mic className="w-3.5 h-3.5" /> Ghi âm giọng bạn
                </button>
              )}
            </div>
          </div>

          {recordedAudioUrl && (
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                Bản ghi của bạn:
              </span>
              <audio controls src={recordedAudioUrl} className="w-full h-8" />
            </div>
          )}
        </div>

        {/* Right: Timestamped Shadowing Notes */}
        <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4 bg-slate-50/50 dark:bg-slate-900/40">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-indigo-500" />
                Ghi chú theo mốc thời gian ({notes.length})
              </h4>
              <Badge variant="indigo">
                <Clock className="w-3 h-3 mr-1 inline" />
                {formatTime(currentTime)}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lưu câu hay, cụm từ khó nghe hoặc nối âm tại đúng giây hiện tại. Bấm vào mốc thời gian để nhảy thẳng tới câu đó.
            </p>

            <form onSubmit={handleAddNote} className="flex gap-2">
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={`Ghi chú tại ${formatTime(currentTime)} (VD: "I'd love to catch up...")`}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={!noteText.trim()}
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Lưu
              </button>
            </form>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {notes.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                  Chưa có ghi chú nào cho video này. Hãy lưu câu ấn tượng đầu tiên khi luyện nghe!
                </div>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-2"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleJumpTo(n.timestampSeconds)}
                        className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-bold hover:bg-indigo-100 shrink-0"
                        title="Nhảy tới mốc thời gian này"
                      >
                        {formatTime(n.timestampSeconds)}
                      </button>
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                        {n.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteVideoNote(video.id, n.id)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-500 shrink-0"
                      title="Xóa ghi chú"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {video.description && (
            <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              {video.description}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
