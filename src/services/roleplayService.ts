import { AppSettings, ConversationScenario } from '../types';

export interface RoleplayMessage {
  id: string;
  sender: 'partner' | 'user';
  text: string;
  timestamp: string;
}

export interface RoleplayIssue {
  original: string;
  issueVi: string;
  suggestionEn: string;
}

export interface RoleplaySummary {
  overallScore: number; // 0-100
  fluencyCommentVi: string;
  strengthsVi: string[];
  issues: RoleplayIssue[];
  naturalUpgrades: { userSaid: string; moreNaturalEn: string; reasonVi: string }[];
  usedExpressions: string[];
}

interface GrammarHeuristic {
  pattern: RegExp;
  issueVi: string;
  fix: (match: string) => string;
}

const COMMON_GRAMMAR_HEURISTICS: GrammarHeuristic[] = [
  {
    pattern: /\bi am agree\b/i,
    issueVi: 'Động từ "agree" là động từ thường, không đi kèm "am/is/are".',
    fix: () => 'I agree',
  },
  {
    pattern: /\b(he|she|it)\s+don't\b/i,
    issueVi: 'Ngôi thứ 3 số ít (he/she/it) cần dùng "doesn\'t" thay vì "don\'t".',
    fix: (m) => m.replace(/don't/i, "doesn't"),
  },
  {
    pattern: /\b(he|she|it)\s+have\b/i,
    issueVi: 'Ngôi thứ 3 số ít cần chia "has" thay vì "have".',
    fix: (m) => m.replace(/have/i, 'has'),
  },
  {
    pattern: /\bi have (\d+) years old\b/i,
    issueVi: 'Nói tuổi trong tiếng Anh dùng "I am ... years old", không dùng "I have".',
    fix: (m) => m.replace(/i have/i, 'I am'),
  },
  {
    pattern: /\bcan to\s+[a-z]+\b/i,
    issueVi: 'Sau động từ khuyết thiếu "can" là động từ nguyên mẫu không "to".',
    fix: (m) => m.replace(/can to/i, 'can'),
  },
  {
    pattern: /\bshould to\s+[a-z]+\b/i,
    issueVi: 'Sau "should" dùng động từ nguyên mẫu không "to".',
    fix: (m) => m.replace(/should to/i, 'should'),
  },
  {
    pattern: /\bmore better\b/i,
    issueVi: '"better" đã là dạng so sánh hơn, không thêm "more".',
    fix: () => 'much better',
  },
  {
    pattern: /\bexplain me\b/i,
    issueVi: 'Động từ "explain" cần giới từ "to" trước tân ngữ chỉ người: "explain to me".',
    fix: () => 'explain to me',
  },
  {
    pattern: /\bdiscuss about\b/i,
    issueVi: '"discuss" là ngoại động từ, không dùng "about" đi kèm.',
    fix: () => 'discuss',
  },
  {
    pattern: /\bdepend of\b/i,
    issueVi: 'Cụm đúng là "depend on" thay vì "depend of".',
    fix: () => 'depend on',
  },
  {
    pattern: /\bi am work\b/i,
    issueVi: 'Dùng "I work" (hiện tại đơn) hoặc "I am working" (hiện tại tiếp diễn).',
    fix: () => 'I work / I am working',
  },
  {
    pattern: /\binformation(s)\b/i,
    issueVi: '"information" là danh từ không đếm được, không thêm "s".',
    fix: () => 'information',
  },
  {
    pattern: /\bequipment(s)\b/i,
    issueVi: '"equipment" là danh từ không đếm được, không thêm "s".',
    fix: () => 'equipment',
  },
  {
    pattern: /\bfeedback(s)\b/i,
    issueVi: '"feedback" thường dùng ở dạng không đếm được ("some feedback", "a piece of feedback").',
    fix: () => 'feedback',
  },
];

const NATURAL_ACKS = [
  'Got it, thanks for sharing that!',
  'That makes a lot of sense.',
  'Great point — I appreciate the clarity.',
  'Okay, sounds good!',
  'Thanks for walking me through that.',
];

/**
 * Generates the partner's next natural conversational turn.
 * Priority: keep conversation flowing smoothly WITHOUT stopping to correct small errors.
 */
export async function generatePartnerReply(
  scenario: ConversationScenario,
  history: RoleplayMessage[],
  nextStepIndex: number,
  settings: AppSettings
): Promise<{ replyText: string; isFinished: boolean; usedExternalAi: boolean }> {
  const steps = scenario.roleplay.steps;
  const isFinished = nextStepIndex >= steps.length;

  // If user configured an external AI API key, try calling it cleanly
  if (settings.aiProvider !== 'local' && settings.aiApiKey.trim()) {
    try {
      const aiReply = await callExternalAiForTurn(scenario, history, isFinished, settings);
      if (aiReply) {
        return { replyText: aiReply, isFinished, usedExternalAi: true };
      }
    } catch {
      // Fallback seamlessly to local coach engine
    }
  }

  if (isFinished) {
    return {
      replyText:
        "That was a really productive conversation. Thanks for your time! Whenever you're ready, check out the feedback summary below to review what went well and how to sound even more natural.",
      isFinished: true,
      usedExternalAi: false,
    };
  }

  const lastUserMsg = [...history].reverse().find((m) => m.sender === 'user')?.text || '';
  const ack = lastUserMsg.trim().split(/\s+/).length >= 4
    ? NATURAL_ACKS[nextStepIndex % NATURAL_ACKS.length]
    : 'I see.';

  const nextPrompt = steps[nextStepIndex].partnerPromptEn;
  const replyText = nextStepIndex === 0 ? nextPrompt : `${ack} ${nextPrompt}`;

  return { replyText, isFinished: false, usedExternalAi: false };
}

/**
 * Generates comprehensive post-conversation analysis & natural upgrades.
 */
export async function generateRoleplaySummary(
  scenario: ConversationScenario,
  history: RoleplayMessage[],
  settings: AppSettings
): Promise<RoleplaySummary> {
  const userMessages = history.filter((m) => m.sender === 'user');

  // Optional external AI evaluation
  if (settings.aiProvider !== 'local' && settings.aiApiKey.trim()) {
    try {
      const aiSummary = await callExternalAiForSummary(scenario, history, settings);
      if (aiSummary) return aiSummary;
    } catch {
      // Fallback to local analyzer
    }
  }

  const issues: RoleplayIssue[] = [];
  const naturalUpgrades: { userSaid: string; moreNaturalEn: string; reasonVi: string }[] = [];
  const usedExpressions: string[] = [];

  const allUserTextLower = userMessages.map((m) => m.text.toLowerCase()).join(' ');

  for (const expr of scenario.usefulExpressions) {
    const cleanExpr = expr.en.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const keyPart = cleanExpr.split(' ').slice(0, 3).join(' ');
    if (keyPart.length >= 4 && allUserTextLower.includes(keyPart)) {
      usedExpressions.push(expr.en);
    }
  }

  userMessages.forEach((msg, idx) => {
    const text = msg.text.trim();
    const wordCount = text.split(/\s+/).filter(Boolean).length;

    // 1. Check capitalization of standalone "i"
    if (/\bi\b/.test(text)) {
      issues.push({
        original: text,
        issueVi: 'Đại từ "I" trong tiếng Anh luôn cần viết hoa.',
        suggestionEn: text.replace(/\bi\b/g, 'I'),
      });
    }

    // 2. Check common Vietnamese-English interference & grammar patterns
    for (const rule of COMMON_GRAMMAR_HEURISTICS) {
      const match = text.match(rule.pattern);
      if (match) {
        issues.push({
          original: text,
          issueVi: rule.issueVi,
          suggestionEn: text.replace(rule.pattern, rule.fix(match[0])),
        });
      }
    }

    // 3. Compare with step's ideal phrasing for naturalness upgrades
    const step = scenario.roleplay.steps[idx];
    if (step) {
      if (wordCount < 6) {
        naturalUpgrades.push({
          userSaid: text,
          moreNaturalEn: step.idealSampleEn,
          reasonVi:
            'Câu trả lời hơi ngắn. Trong giao tiếp B1–B2, bạn nên mở rộng thêm lý do hoặc chi tiết để cuộc hội thoại tự nhiên hơn.',
        });
      } else {
        const lower = text.toLowerCase();
        const hitCount = step.expectedKeywords.filter((k) => lower.includes(k.toLowerCase())).length;
        if (hitCount < Math.ceil(step.expectedKeywords.length * 0.5)) {
          naturalUpgrades.push({
            userSaid: text,
            moreNaturalEn: step.idealSampleEn,
            reasonVi: `Bạn có thể lồng ghép thêm từ vựng/cụm chuyên dụng của tình huống này (${step.suggestedExpressions[0] || step.expectedKeywords.join(', ')}).`,
          });
        }
      }
    }
  });

  // Compute score
  const avgWords =
    userMessages.length > 0
      ? userMessages.reduce((acc, m) => acc + m.text.trim().split(/\s+/).length, 0) / userMessages.length
      : 0;

  let score = 72;
  if (avgWords >= 8) score += 12;
  else if (avgWords >= 5) score += 6;
  else score -= 8;

  score += Math.min(12, usedExpressions.length * 4);
  score -= Math.min(20, issues.length * 6);
  score = Math.max(45, Math.min(98, Math.round(score)));

  const strengthsVi: string[] = [];
  if (userMessages.length >= scenario.roleplay.steps.length) {
    strengthsVi.push('Bạn đã hoàn thành trọn vẹn tất cả các lượt hội thoại và duy trì tốt mạch giao tiếp.');
  }
  if (avgWords >= 7) {
    strengthsVi.push(`Độ dài câu trả lời tốt (trung bình ~${Math.round(avgWords)} từ/lượt), giúp diễn đạt ý rõ ràng.`);
  }
  if (usedExpressions.length > 0) {
    strengthsVi.push(`Đã chủ động áp dụng ${usedExpressions.length} cụm Useful Expressions vào hội thoại thực tế.`);
  }
  if (issues.length === 0) {
    strengthsVi.push('Không phát hiện lỗi ngữ pháp cơ bản phổ biến trong các câu trả lời.');
  }
  if (strengthsVi.length === 0) {
    strengthsVi.push('Bạn đã mạnh dạn phản hồi trực tiếp bằng tiếng Anh — hãy tiếp tục luyện tập để câu dài và tự nhiên hơn.');
  }

  const fluencyCommentVi =
    score >= 85
      ? 'Xuất sắc! Phản xạ giao tiếp tự nhiên, bám sát mục tiêu tình huống và sử dụng từ vựng rất hiệu quả.'
      : score >= 70
      ? 'Khá tốt! Bạn truyền tải được ý chính. Hãy tham khảo các gợi ý diễn đạt tự nhiên bên dưới để nâng cấp lên chuẩn B1–B2.'
      : 'Khởi đầu tốt! Bạn nên luyện nói câu dài hơn (từ 7–12 từ) và áp dụng thêm các cụm từ trong mục Useful Expressions.';

  return {
    overallScore: score,
    fluencyCommentVi,
    strengthsVi,
    issues: issues.slice(0, 5),
    naturalUpgrades: naturalUpgrades.slice(0, 3),
    usedExpressions,
  };
}

async function callExternalAiForTurn(
  scenario: ConversationScenario,
  history: RoleplayMessage[],
  isFinished: boolean,
  settings: AppSettings
): Promise<string | null> {
  const systemPrompt = `You are ${scenario.roleplay.partnerName}, playing the role of "${scenario.roleplay.partnerRole}" in an English role-play with a Vietnamese learner (A2-B2).
Context: ${scenario.roleplay.scenarioContextEn}
Rules:
- Stay in character and reply naturally in 1-3 concise sentences.
- DO NOT interrupt the conversation to correct grammar errors. Keep communication flowing naturally.
- ${isFinished ? 'Wrap up the conversation politely and warmly.' : 'Acknowledge what the user said and ask one natural follow-up question.'}`;

  if (settings.aiProvider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.aiApiKey.trim()}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.7,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.map((m) => ({
            role: m.sender === 'partner' ? 'assistant' : 'user',
            content: m.text,
          })),
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  }

  if (settings.aiProvider === 'gemini') {
    const transcriptText = history
      .map((m) => `${m.sender === 'partner' ? scenario.roleplay.partnerName : 'Learner'}: ${m.text}`)
      .join('\n');
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        settings.aiApiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\nConversation so far:\n${transcriptText}\n\n${scenario.roleplay.partnerName}:` }] }],
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  }

  return null;
}

async function callExternalAiForSummary(
  scenario: ConversationScenario,
  history: RoleplayMessage[],
  settings: AppSettings
): Promise<RoleplaySummary | null> {
  const transcript = history
    .map((m) => `${m.sender === 'partner' ? scenario.roleplay.partnerName : 'Learner'}: ${m.text}`)
    .join('\n');

  const prompt = `Analyze this English role-play for a Vietnamese learner (A2-B2). Return ONLY valid JSON matching this schema:
{
  "overallScore": number (0-100),
  "fluencyCommentVi": string (Vietnamese),
  "strengthsVi": string[] (2-3 items in Vietnamese),
  "issues": [{ "original": string, "issueVi": string, "suggestionEn": string }],
  "naturalUpgrades": [{ "userSaid": string, "moreNaturalEn": string, "reasonVi": string }],
  "usedExpressions": string[]
}
Scenario: ${scenario.title}
Transcript:
${transcript}`;

  let rawText: string | null = null;
  if (settings.aiProvider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.aiApiKey.trim()}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (res.ok) {
      const data = await res.json();
      rawText = data.choices?.[0]?.message?.content || null;
    }
  } else if (settings.aiProvider === 'gemini') {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        settings.aiApiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || null;
    }
  }

  if (!rawText) return null;
  try {
    const parsed = JSON.parse(rawText) as RoleplaySummary;
    if (typeof parsed.overallScore === 'number' && parsed.fluencyCommentVi) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}
