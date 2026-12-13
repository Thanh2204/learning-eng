import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Target,
  Sparkles,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Send,
  CheckCircle2,
  Bookmark,
  Bot,
  User,
  Lightbulb,
  RotateCcw,
  Award,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { ConversationScenario, Topic } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  generatePartnerReply,
  generateRoleplaySummary,
  RoleplayMessage,
  RoleplaySummary,
} from '../../services/roleplayService';
import { speechService } from '../../services/speechService';
import { Badge, Card, SpeakButton } from '../ui/CommonUI';
import { VoicePronunciationCheck } from '../ui/VoicePronunciationCheck';

interface ConversationSectionProps {
  topic: Topic;
}

const RoleplayStudio: React.FC<{
  topic: Topic;
  scenario: ConversationScenario;
}> = ({ topic, scenario }) => {
  const { data, markConversationCompleted, notify } = useApp();
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<RoleplayMessage[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [input, setInput] = useState('');
  const [loadingReply, setLoadingReply] = useState(false);
  const [finished, setFinished] = useState(false);
  const [summary, setSummary] = useState<RoleplaySummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const stopSttRef = useRef<(() => void) | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setStarted(false);
    setMessages([]);
    setStepIndex(0);
    setInput('');
    setFinished(false);
    setSummary(null);
    setShowHint(false);
  }, [scenario.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, summary]);

  const startSession = () => {
    const firstMsg: RoleplayMessage = {
      id: 'rp_0',
      sender: 'partner',
      text: scenario.roleplay.steps[0].partnerPromptEn,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setStarted(true);
    setMessages([firstMsg]);
    setStepIndex(0);
    setFinished(false);
    setSummary(null);
    setShowHint(false);
  };

  const handleToggleMic = () => {
    if (isRecording) {
      stopSttRef.current?.();
      setIsRecording(false);
      return;
    }
    setIsRecording(true);
    stopSttRef.current = speechService.startListening(
      (transcript) => setInput((prev) => (prev ? `${prev} ${transcript}` : transcript)),
      () => setIsRecording(false),
      (err) => notify(err, 'warning'),
      data.settings.speechVoiceLang
    );
  };

  const finalizeAndSummarize = async (finalHistory: RoleplayMessage[]) => {
    setFinished(true);
    setLoadingSummary(true);
    const report = await generateRoleplaySummary(scenario, finalHistory, data.settings);
    setSummary(report);
    setLoadingSummary(false);
    markConversationCompleted(topic.id, scenario.id);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loadingReply || finished) return;

    const userMsg: RoleplayMessage = {
      id: `rp_u_${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setShowHint(false);
    setLoadingReply(true);

    const nextIdx = stepIndex + 1;
    const { replyText, isFinished } = await generatePartnerReply(
      scenario,
      nextHistory,
      nextIdx,
      data.settings
    );

    const partnerMsg: RoleplayMessage = {
      id: `rp_p_${Date.now()}`,
      sender: 'partner',
      text: replyText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedHistory = [...nextHistory, partnerMsg];
    setMessages(updatedHistory);
    setStepIndex(nextIdx);
    setLoadingReply(false);

    if (isFinished) {
      await finalizeAndSummarize(updatedHistory);
    }
  };

  const currentStep = scenario.roleplay.steps[stepIndex];

  if (!started) {
    return (
      <Card className="p-6 bg-gradient-to-br from-indigo-50/80 to-white dark:from-indigo-950/30 dark:to-slate-900 border-indigo-200 dark:border-indigo-900/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="violet">AI Role-play Studio</Badge>
              <Badge variant="slate">
                {data.settings.aiProvider !== 'local' && data.settings.aiApiKey
                  ? `External AI (${data.settings.aiProvider.toUpperCase()})`
                  : 'Smart Local Coach'}
              </Badge>
            </div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              Thực hành đóng vai: {scenario.roleplay.userRole} ↔ {scenario.roleplay.partnerName} ({scenario.roleplay.partnerRole})
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              AI sẽ đóng vai <strong>{scenario.roleplay.partnerName}</strong> và hội thoại liên mạch theo tình huống (không ngắt lời để sửa lỗi nhỏ). Sau khi kết thúc, hệ thống sẽ tổng kết lỗi ngữ pháp, từ vựng và gợi ý cách diễn đạt tự nhiên hơn.
            </p>
          </div>
          <button
            onClick={startSession}
            className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 shadow-sm"
          >
            <Sparkles className="w-4 h-4" /> Bắt đầu Role-play
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-indigo-200 dark:border-indigo-900/60">
      {/* Header */}
      <div className="px-5 py-3.5 bg-indigo-600 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Bot className="w-5 h-5" />
          <div>
            <p className="text-sm font-bold leading-tight">
              Role-play với {scenario.roleplay.partnerName} ({scenario.roleplay.partnerRole})
            </p>
            <p className="text-[11px] text-indigo-100">
              Vai của bạn: {scenario.roleplay.userRole} • Lượt {Math.min(stepIndex + 1, scenario.roleplay.steps.length)}/{scenario.roleplay.steps.length}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!finished && messages.some((m) => m.sender === 'user') && (
            <button
              onClick={() => finalizeAndSummarize(messages)}
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold"
            >
              Kết thúc & Nhận xét
            </button>
          )}
          <button
            onClick={startSession}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
            title="Chơi lại từ đầu"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="p-5 space-y-4 max-h-[380px] overflow-y-auto bg-slate-50/70 dark:bg-slate-950/60">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-2.5 ${m.sender === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                m.sender === 'partner'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-emerald-600 text-white'
              }`}
            >
              {m.sender === 'partner' ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </div>
            <div
              className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                m.sender === 'partner'
                  ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                  : 'bg-indigo-600 text-white'
              }`}
            >
              <p>{m.text}</p>
              <div className="flex items-center justify-between gap-3 mt-1.5">
                <span
                  className={`text-[10px] ${
                    m.sender === 'partner' ? 'text-slate-400' : 'text-indigo-200'
                  }`}
                >
                  {m.timestamp}
                </span>
                {m.sender === 'partner' && <SpeakButton text={m.text} />}
              </div>
            </div>
          </div>
        ))}
        {loadingReply && (
          <p className="text-xs text-slate-400 italic pl-10">{scenario.roleplay.partnerName} đang phản hồi...</p>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Hint + Input Bar */}
      {!finished && (
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {currentStep && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {showHint ? 'Ẩn gợi ý trả lời' : 'Bí ý tưởng? Xem gợi ý lượt này'}
              </button>
              <span className="text-[11px] text-slate-400">Ưu tiên trả lời tự nhiên bằng tiếng Anh</span>
            </div>
          )}

          {showHint && currentStep && (
            <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 text-xs space-y-1.5">
              <p className="font-medium text-amber-900 dark:text-amber-200">
                Gợi ý ý trả lời: {currentStep.partnerPromptViHint}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {currentStep.suggestedExpressions.map((expr) => (
                  <button
                    key={expr}
                    type="button"
                    onClick={() => setInput((prev) => (prev ? `${prev} ${expr}` : expr))}
                    className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-100"
                  >
                    + {expr}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSend} className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMic}
              title="Nhập bằng giọng nói (Speech-to-Text)"
              className={`p-2.5 rounded-xl border transition-colors shrink-0 ${
                isRecording
                  ? 'bg-rose-500 border-rose-500 text-white animate-pulse'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu trả lời tiếng Anh của bạn..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <button
              type="submit"
              disabled={!input.trim() || loadingReply}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-4 h-4" /> Gửi
            </button>
          </form>
        </div>
      )}

      {/* Post-Conversation Feedback Report */}
      {loadingSummary && (
        <div className="p-6 text-center text-sm text-slate-500 border-t border-slate-200 dark:border-slate-800">
          Đang tổng hợp phân tích ngữ pháp và gợi ý diễn đạt tự nhiên...
        </div>
      )}

      {summary && (
        <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-extrabold text-lg">
                {summary.overallScore}
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" /> Tổng kết phiên Role-play
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{summary.fluencyCommentVi}</p>
              </div>
            </div>
            <button
              onClick={startSession}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Luyện lại tình huống này
            </button>
          </div>

          {/* Strengths */}
          <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 space-y-1.5">
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Điểm làm tốt</p>
            {summary.strengthsVi.map((s, idx) => (
              <p key={idx} className="text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{s}</span>
              </p>
            ))}
          </div>

          {/* Grammar / Usage Issues */}
          {summary.issues.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> Lỗi ngữ pháp & cách dùng từ cần lưu ý
              </p>
              {summary.issues.map((iss, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 text-xs space-y-1"
                >
                  <p className="text-slate-500">Bạn viết: “{iss.original}”</p>
                  <p className="text-rose-700 dark:text-rose-300 font-medium">Nhận xét: {iss.issueVi}</p>
                  <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                    Gợi ý sửa: “{iss.suggestionEn}”
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Natural Upgrades */}
          {summary.naturalUpgrades.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                Đề xuất diễn đạt tự nhiên hơn (chuẩn B1–B2)
              </p>
              {summary.naturalUpgrades.map((up, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 text-xs space-y-1.5"
                >
                  <p className="text-slate-500">Bạn trả lời: “{up.userSaid}”</p>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-indigo-900 dark:text-indigo-200 font-semibold">
                      Tự nhiên hơn: “{up.moreNaturalEn}”
                    </p>
                    <SpeakButton text={up.moreNaturalEn} />
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{up.reasonVi}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};

export const ConversationSection: React.FC<ConversationSectionProps> = ({ topic }) => {
  const { data, markConversationCompleted, toggleBookmark, isBookmarked, notify } = useApp();
  const [selectedId, setSelectedId] = useState(topic.conversations[0]?.id || '');
  const [showTranslation, setShowTranslation] = useState(true);
  const [speakingAnswer, setSpeakingAnswer] = useState('');
  const [showSampleAnswer, setShowSampleAnswer] = useState(false);
  const [recordingPractice, setRecordingPractice] = useState(false);
  const stopRecRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSelectedId(topic.conversations[0]?.id || '');
    setSpeakingAnswer('');
    setShowSampleAnswer(false);
  }, [topic.id, topic.conversations]);

  const scenario =
    topic.conversations.find((c) => c.id === selectedId) || topic.conversations[0];

  if (!scenario) return null;

  const isCompleted = Boolean(
    data.topicProgress[topic.id]?.completedConversationIds.includes(scenario.id)
  );
  const bookmarked = isBookmarked('conversation', scenario.id);

  const handleTogglePracticeMic = () => {
    if (recordingPractice) {
      stopRecRef.current?.();
      setRecordingPractice(false);
      return;
    }
    setRecordingPractice(true);
    stopRecRef.current = speechService.startListening(
      (txt) => setSpeakingAnswer((p) => (p ? `${p} ${txt}` : txt)),
      () => setRecordingPractice(false),
      (err) => notify(err, 'warning'),
      data.settings.speechVoiceLang
    );
  };

  return (
    <div className="space-y-6">
      {/* Scenario Selector Tabs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {topic.conversations.map((c, idx) => {
          const active = c.id === scenario.id;
          const done = Boolean(data.topicProgress[topic.id]?.completedConversationIds.includes(c.id));
          return (
            <button
              key={c.id}
              onClick={() => {
                setSelectedId(c.id);
                setSpeakingAnswer('');
                setShowSampleAnswer(false);
              }}
              className={`p-4 rounded-2xl border text-left transition-all ${
                active
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-bold ${active ? 'text-indigo-100' : 'text-indigo-600 dark:text-indigo-400'}`}>
                  Tình huống {idx + 1}
                </span>
                {done && (
                  <CheckCircle2 className={`w-4 h-4 ${active ? 'text-emerald-300' : 'text-emerald-500'}`} />
                )}
              </div>
              <p className={`text-sm font-bold mt-1 line-clamp-2 ${active ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                {c.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* 1. Situation & 2. Objective */}
      <Card className="p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{scenario.title}</h3>
              {isCompleted && <Badge variant="emerald">Đã hoàn thành</Badge>}
            </div>
          </div>
          <button
            onClick={() =>
              toggleBookmark({
                itemType: 'conversation',
                itemId: scenario.id,
                topicId: topic.id,
                title: scenario.title,
                subtitle: scenario.situationVi,
              })
            }
            className={`p-2 rounded-xl transition-colors ${
              bookmarked
                ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
              <MessageSquare className="w-3.5 h-3.5 text-indigo-500" /> 1. Tình huống (Situation)
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200">{scenario.situationVi}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
              <Target className="w-3.5 h-3.5 text-emerald-500" /> 2. Mục tiêu giao tiếp (Objective)
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200">{scenario.objectiveVi}</p>
          </div>
        </div>

        {/* 3. Useful Expressions */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            3. Cụm từ & mẫu câu hữu ích (Useful Expressions)
          </h4>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {scenario.usefulExpressions.map((expr, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/50 flex items-start justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{expr.en}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{expr.vi}</p>
                </div>
                <SpeakButton text={expr.en} />
              </div>
            ))}
          </div>
        </div>

        {/* 4. Sample Conversation + 5. Vietnamese Translation */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              4 & 5. Hội thoại mẫu & Bản dịch tiếng Việt
            </h4>
            <div className="flex items-center gap-2">
              <SpeakButton
                text={scenario.dialogue.map((d) => d.textEn).join('. ')}
                label="Nghe cả hội thoại"
              />
              <button
                onClick={() => setShowTranslation((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {showTranslation ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showTranslation ? 'Ẩn dịch' : 'Hiện dịch'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {scenario.dialogue.map((line, i) => {
              const isYou = line.speaker === 'You';
              return (
                <div
                  key={i}
                  className={`p-4 rounded-2xl border ${
                    isYou
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200/70 dark:border-indigo-900/50 ml-0 sm:ml-8'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800 mr-0 sm:mr-8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {line.speaker}{' '}
                      <span className="font-normal text-slate-400">({line.role})</span>
                    </span>
                    <SpeakButton text={line.textEn} />
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                    {line.textEn}
                  </p>
                  {showTranslation && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{line.textVi}</p>
                  )}
                  <div className="mt-1.5">
                    <VoicePronunciationCheck targetText={line.textEn} compact />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 6. Key Vocabulary */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            6. Từ vựng quan trọng (Key Vocabulary)
          </h4>
          <div className="flex flex-wrap gap-2">
            {scenario.keyVocab.map((w) => (
              <Badge key={w} variant="emerald">
                {w}
              </Badge>
            ))}
          </div>
        </div>

        {/* 7. Speaking Practice */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-500" /> 7. Speaking Practice — Nhiệm vụ tự trả lời
          </h4>
          <p className="text-sm text-slate-700 dark:text-slate-200">{scenario.speakingPrompt.taskVi}</p>
          <ul className="list-disc pl-5 text-xs text-slate-500 dark:text-slate-400 space-y-1">
            {scenario.speakingPrompt.guidingQuestionsEn.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>

          <div className="space-y-2.5">
            <textarea
              rows={3}
              value={speakingAnswer}
              onChange={(e) => setSpeakingAnswer(e.target.value)}
              placeholder="Gõ hoặc bấm Micro để nói câu trả lời tiếng Anh của bạn..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePracticeMic}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    recordingPractice
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {recordingPractice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {recordingPractice ? 'Dừng ghi âm' : 'Nói bằng Micro'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSampleAnswer((s) => !s)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {showSampleAnswer ? 'Ẩn câu trả lời mẫu' : 'Xem câu trả lời mẫu'}
                </button>
              </div>

              <button
                type="button"
                disabled={speakingAnswer.trim().length < 10}
                onClick={() => markConversationCompleted(topic.id, scenario.id)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Đánh dấu hoàn thành Speaking
              </button>
            </div>

            {showSampleAnswer && (
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Câu trả lời tham khảo:
                  </span>
                  <SpeakButton text={scenario.speakingPrompt.sampleAnswerEn} />
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-100">
                  {scenario.speakingPrompt.sampleAnswerEn}
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* AI Role-play Mode */}
      <RoleplayStudio topic={topic} scenario={scenario} />
    </div>
  );
};
