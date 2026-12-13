export interface IeltsSpeakingMockSet {
  id: string;
  title: string;
  cambridgeUnitRef: string;
  bandTarget: string;
  part1Questions: string[];
  part2CueCard: {
    prompt: string;
    bullets: string[];
  };
  part3Questions: string[];
  targetVocab: string[];
  modelPart2Answer: string;
  tipsVi: string[];
}

export interface WritingChecklistItem {
  labelVi: string;
  keywords: string[]; // case-insensitive signal words/phrases
}

export interface WritingTaskPrompt {
  id: string;
  track: 'it_qa' | 'ielts_task2';
  title: string;
  badge: string;
  minWords: number;
  maxWords: number;
  scenarioVi: string;
  promptEn: string;
  checklist: WritingChecklistItem[];
  targetVocab: string[];
  modelAnswer: string;
  keyTakeawayVi: string;
}

export interface LexicalUpgradeRule {
  basic: string;
  regex: RegExp;
  upgrades: string[];
  noteVi: string;
}

export const LEXICAL_UPGRADES: LexicalUpgradeRule[] = [
  {
    basic: 'very good',
    regex: /\bvery good\b/gi,
    upgrades: ['exceptional', 'outstanding', 'highly effective'],
    noteVi: 'Tránh lặp "very + adj"; dùng tính từ mạnh hơn để tăng điểm Lexical Resource.',
  },
  {
    basic: 'very bad',
    regex: /\bvery bad\b/gi,
    upgrades: ['critical', 'severe', 'detrimental'],
    noteVi: 'Trong Bug Report dùng "critical / severe"; trong IELTS dùng "detrimental / adverse".',
  },
  {
    basic: 'very big',
    regex: /\bvery big\b/gi,
    upgrades: ['substantial', 'considerable', 'significant'],
    noteVi: 'Tự nhiên và học thuật/chuyên nghiệp hơn hẳn "very big".',
  },
  {
    basic: 'a lot of',
    regex: /\ba lot of\b/gi,
    upgrades: ['numerous', 'a substantial number of', 'a wide range of'],
    noteVi: '"a lot of" hơi informal khi viết báo cáo hoặc IELTS Writing.',
  },
  {
    basic: 'make sure',
    regex: /\bmake sure\b/gi,
    upgrades: ['ensure', 'verify', 'confirm'],
    noteVi: 'Trong QA/IT, "ensure" hoặc "verify" chuẩn ngữ cảnh kiểm thử hơn.',
  },
  {
    basic: 'fix',
    regex: /\bfix(ed|ing)?\b/gi,
    upgrades: ['resolve', 'address', 'remediate'],
    noteVi: 'Khi trao đổi với Dev/PM/Client, "resolve the defect" nghe chuyên nghiệp hơn.',
  },
  {
    basic: 'problem',
    regex: /\bproblems?\b/gi,
    upgrades: ['issue', 'bottleneck', 'challenge', 'discrepancy'],
    noteVi: 'Đa dạng hóa từ vựng thay vì chỉ lặp lại từ "problem".',
  },
  {
    basic: 'important',
    regex: /\bimportant\b/gi,
    upgrades: ['crucial', 'essential', 'pivotal', 'high-priority'],
    noteVi: 'Giúp câu văn có trọng lượng và sắc thái rõ ràng hơn.',
  },
  {
    basic: 'check',
    regex: /\bcheck(ed|ing)?\b/gi,
    upgrades: ['validate', 'inspect', 'investigate', 'review'],
    noteVi: 'Trong QA, dùng "validate" (xác thực yêu cầu) hoặc "investigate" (điều tra lỗi).',
  },
  {
    basic: 'help',
    regex: /\bhelp(s|ed|ing)?\b/gi,
    upgrades: ['facilitate', 'assist', 'enable', 'streamline'],
    noteVi: 'Các động từ B2/C1 giúp diễn đạt rõ cơ chế hỗ trợ.',
  },
  {
    basic: 'think',
    regex: /\bI think\b/gi,
    upgrades: ['From my perspective', 'I am convinced that', 'In my assessment'],
    noteVi: 'Đa dạng hóa cách nêu quan điểm trong IELTS và giao tiếp công sở.',
  },
  {
    basic: 'good for',
    regex: /\bgood for\b/gi,
    upgrades: ['beneficial to', 'advantageous for', 'conducive to'],
    noteVi: 'Cụm collocation chuẩn Band 7.0+.',
  },
  {
    basic: 'bad for',
    regex: /\bbad for\b/gi,
    upgrades: ['harmful to', 'detrimental to', 'counterproductive for'],
    noteVi: 'Thay thế chuẩn xác cho "bad for" trong bài luận IELTS.',
  },
  {
    basic: 'things / stuff',
    regex: /\b(things|stuff)\b/gi,
    upgrades: ['factors', 'aspects', 'elements', 'deliverables'],
    noteVi: 'Tránh từ chung chung "things/stuff"; thay bằng danh từ cụ thể theo ngữ cảnh.',
  },
  {
    basic: 'get',
    regex: /\bget(ting)?\b/gi,
    upgrades: ['obtain', 'acquire', 'achieve', 'receive'],
    noteVi: 'Trong văn viết chuyên nghiệp, ưu tiên động từ cụ thể thay cho "get".',
  },
  {
    basic: 'fast',
    regex: /\bfast\b/gi,
    upgrades: ['rapid', 'swift', 'prompt', 'accelerated'],
    noteVi: 'Ví dụ: "a prompt resolution", "rapid technological advancement".',
  },
];

export const IELTS_SPEAKING_MOCK_SETS: IeltsSpeakingMockSet[] = [
  {
    id: 'mock-family',
    title: 'Growing Up, Family & Relationships',
    cambridgeUnitRef: 'Cambridge Vocabulary for IELTS — Unit 1',
    bandTarget: 'Band 7.0+',
    part1Questions: [
      'Do you come from a large or a small family?',
      'Who are you closest to in your family, and why?',
      'How has your relationship with your parents changed as you grew older?',
    ],
    part2CueCard: {
      prompt: 'Describe a family member or mentor who had a strong influence on your upbringing.',
      bullets: [
        'Who this person is and how you know them',
        'What qualities or values they taught you',
        'A memorable experience you shared together',
        'And explain why their influence still matters to you today.',
      ],
    },
    part3Questions: [
      'How have family structures changed in your country over the last 30 years?',
      'Do you think parents today are more lenient or stricter than previous generations?',
      'What role do extended families play in supporting working parents?',
    ],
    targetVocab: [
      'upbringing',
      'close-knit',
      'resemble',
      'adolescence',
      'generation gap',
      'instill',
      'supportive',
      'role model',
    ],
    modelPart2Answer:
      'I would like to talk about my older sister, who has been an extraordinary role model throughout my upbringing. Growing up in a close-knit family, we spent almost every evening together after school. Even though we do not resemble each other much in appearance, she helped instill a strong sense of discipline and curiosity in me during my adolescence. One vivid memory I have is when I struggled with a major exam; instead of lecturing me, she stayed supportive and helped me build a realistic study plan. That experience shaped how I handle pressure at work today, and I remain deeply grateful for her guidance.',
    tipsVi: [
      'Mở đầu Part 2 tự nhiên với "I would like to talk about..." rồi đi lần lượt 4 ý gợi ý để không bị bí ý giữa chừng.',
      'Chèn ít nhất 3–4 từ vựng Cambridge (upbringing, close-knit, adolescence, instill) vào câu chuyện thực tế của bạn.',
      'Dùng thì Quá khứ đơn cho kỷ niệm và Hiện tại hoàn thành cho ảnh hưởng kéo dài đến hiện tại.',
    ],
  },
  {
    id: 'mock-tech-work',
    title: 'Technology, Automation & Modern Work',
    cambridgeUnitRef: 'Cambridge Unit 13 & IT/QA Track',
    bandTarget: 'Band 7.0+',
    part1Questions: [
      'What kind of technology do you rely on most in your daily work or studies?',
      'Do you think people spend too much time looking at screens nowadays?',
      'Have you recently learned to use a new software tool or application?',
    ],
    part2CueCard: {
      prompt: 'Describe a piece of technology or software tool that has made your work or study much more efficient.',
      bullets: [
        'What the tool or technology is',
        'How you first started using it',
        'What specific tasks it helps you accomplish',
        'And explain how your routine would be different without it.',
      ],
    },
    part3Questions: [
      'Which industries are most likely to be transformed by automation and AI in the next decade?',
      'Do you think automation creates more opportunities than it replaces?',
      'How can workers stay competitive in a rapidly evolving tech landscape?',
    ],
    targetVocab: [
      'streamline',
      'automation',
      'efficiency',
      'cutting-edge',
      'indispensable',
      'workflow',
      'manual',
      'productivity',
    ],
    modelPart2Answer:
      'A piece of technology that has become truly indispensable in my daily workflow is automated testing software. I first adopted it about two years ago when my team was overwhelmed by repetitive manual checks before every release. By automating core regression scenarios, the tool managed to streamline our entire verification process and dramatically boost team productivity. What I appreciate most is its efficiency: tasks that previously took half a day now finish in under fifteen minutes with far fewer human errors. Without this cutting-edge tool, meeting tight sprint deadlines while maintaining high product quality would be nearly impossible.',
    tipsVi: [
      'Đây là chủ đề cực lợi thế cho dân IT/QA — bạn có thể kể trực tiếp trải nghiệm dùng Playwright, Postman, Jira hoặc Git.',
      'Chú ý phát âm rõ âm cuối của các từ chuyên ngành: automated, workflow, efficiency, indispensable.',
    ],
  },
  {
    id: 'mock-environment',
    title: 'Environment & Sustainable Urban Living',
    cambridgeUnitRef: 'Cambridge Vocabulary for IELTS — Units 14 & 15',
    bandTarget: 'Band 7.0+',
    part1Questions: [
      'Are there many green spaces or parks near where you live?',
      'What small habits do you practice to reduce waste in daily life?',
      'Is air pollution a serious concern in your city?',
    ],
    part2CueCard: {
      prompt: 'Describe an environmental problem in your city or country that concerns you.',
      bullets: [
        'What the problem is and where it occurs',
        'What the main causes of this problem are',
        'How it affects local residents',
        'And explain what practical measures could be taken to tackle it.',
      ],
    },
    part3Questions: [
      'Should governments prioritize economic growth over environmental protection?',
      'How effective are individual actions compared to strict corporate regulations?',
      'What role does public transportation play in building sustainable cities?',
    ],
    targetVocab: [
      'sustainable',
      'emissions',
      'congestion',
      'deteriorate',
      'renewable',
      'mitigate',
      'infrastructure',
      'eco-friendly',
    ],
    modelPart2Answer:
      'One pressing environmental issue that deeply concerns me is severe air pollution caused by traffic congestion in major cities. Because public transport infrastructure is still developing, millions of commuters depend on private motorbikes and cars every day, releasing massive carbon emissions into the atmosphere. As a result, air quality tends to deteriorate sharply during rush hours, leading to respiratory issues for children and elderly residents. To mitigate this problem, the government should invest heavily in reliable metro networks and incentivize eco-friendly electric vehicles powered by renewable energy. Only a combination of better infrastructure and sustainable commuting habits can bring lasting change.',
    tipsVi: [
      'Sử dụng cấu trúc Nguyên nhân → Hệ quả → Giải pháp (Cause → Impact → Solution) để bài nói Part 2 mạch lạc.',
      'Kết hợp collocations chuẩn: carbon emissions, traffic congestion, mitigate a problem, renewable energy.',
    ],
  },
  {
    id: 'mock-education',
    title: 'Education & Lifelong Learning',
    cambridgeUnitRef: 'Cambridge Vocabulary for IELTS — Unit 5',
    bandTarget: 'Band 7.0+',
    part1Questions: [
      'What subject did you enjoy most when you were at school?',
      'Do you prefer learning through online courses or in a traditional classroom?',
      'What new skill would you like to master in the coming year?',
    ],
    part2CueCard: {
      prompt: 'Describe a skill you taught yourself outside of school or university.',
      bullets: [
        'What the skill is and why you wanted to learn it',
        'How you practiced and what resources you used',
        'What difficulties you faced along the way',
        'And explain how this skill has benefited your life or career.',
      ],
    },
    part3Questions: [
      'Why is lifelong learning becoming essential in modern careers?',
      'Can online education completely replace face-to-face university degrees?',
      'How should schools adapt their curriculum to prepare students for the future?',
    ],
    targetVocab: [
      'curriculum',
      'self-disciplined',
      'proficiency',
      'hands-on',
      'acquire',
      'lifelong learning',
      'practical',
      'motivation',
    ],
    modelPart2Answer:
      'A valuable skill I taught myself outside university is speaking English fluently for professional communication. Because my school curriculum focused heavily on written grammar tests, I lacked confidence in real conversations. To acquire true proficiency, I combined daily shadowing videos with hands-on role-play practice for twenty minutes every evening. Staying self-disciplined after tiring workdays was definitely the biggest hurdle at first, especially when progress felt slow. However, embracing lifelong learning has completely transformed my career prospects, allowing me to collaborate comfortably with international developers and clients.',
    tipsVi: [
      'Khi kể về khó khăn (difficulties), dùng các cụm tự nhiên như "the biggest hurdle was...", "at first I struggled with...".',
      'Liên kết rõ lợi ích thực tế của kỹ năng để kết bài ấn tượng.',
    ],
  },
];

export const WRITING_TASK_PROMPTS: WritingTaskPrompt[] = [
  {
    id: 'w-qa-bug',
    track: 'it_qa',
    title: 'Write a Professional Bug Report',
    badge: 'IT / QA Workplace',
    minWords: 70,
    maxWords: 180,
    scenarioVi:
      'Bạn vừa phát hiện lỗi nghiêm trọng trên môi trường Staging: người dùng bấm "Checkout" khi giỏ hàng có mã giảm giá 20% thì màn hình báo lỗi 500 Internal Server Error. Hãy viết Bug Report ngắn gọn, rõ ràng gửi cho Developer.',
    promptEn:
      'Write a clear, structured Bug Report (Summary, Steps to Reproduce, Expected vs Actual Result, Environment & Severity) for a 500 error during checkout with a promo code.',
    checklist: [
      { labelVi: 'Nêu rõ Summary / Mức độ nghiêm trọng (Severity/Priority)', keywords: ['severity', 'critical', 'high', '500', 'checkout', 'error'] },
      { labelVi: 'Có các bước tái hiện lỗi (Steps to Reproduce)', keywords: ['step', 'reproduce', 'click', 'apply', 'cart', 'promo', 'discount'] },
      { labelVi: 'Phân biệt rõ Expected Result & Actual Result', keywords: ['expected', 'actual', 'should', 'instead'] },
      { labelVi: 'Ghi chú môi trường (Staging / Browser / API)', keywords: ['staging', 'chrome', 'environment', 'api', 'endpoint'] },
    ],
    targetVocab: ['reproduce', 'severity', 'staging', 'expected', 'actual', 'investigate', 'resolve'],
    modelAnswer: `Summary: [Critical] 500 Internal Server Error when completing checkout with a 20% promo code on Staging.

Environment: Staging (v2.4.1), Chrome 128, Desktop Web.
Severity: High / Blocker for release.

Steps to Reproduce:
1. Add any item to the shopping cart and navigate to the Checkout page.
2. Apply the 20% discount code "SAVE20".
3. Click "Confirm & Pay".

Expected Result: The order should be processed successfully with the 20% discount applied, and the user should be redirected to the confirmation page.
Actual Result: The POST /api/orders endpoint returns 500 Internal Server Error, and the user cannot complete the purchase.

Could you please investigate and let me know once a fix is ready for retesting?`,
    keyTakeawayVi:
      'Bug Report chuẩn luôn tách bạch Steps → Expected → Actual, kèm Environment và câu kết lịch sự ("Could you please investigate...").',
  },
  {
    id: 'w-qa-delay',
    track: 'it_qa',
    title: 'Sprint Delay & Blocker Update to PM',
    badge: 'IT / QA Workplace',
    minWords: 65,
    maxWords: 160,
    scenarioVi:
      'API thanh toán phía backend bàn giao trễ 1 ngày khiến kế hoạch chạy Regression Test của bạn bị ảnh hưởng. Hãy viết tin nhắn Slack / Email chuyên nghiệp báo cáo tiến độ, nêu blocker và đề xuất giải pháp cho Project Manager.',
    promptEn:
      'Write a concise workplace update to your PM explaining completed QA tasks, the backend API blocker, its impact on the regression schedule, and your mitigation plan.',
    checklist: [
      { labelVi: 'Mở đầu lịch sự & cập nhật phần đã hoàn thành', keywords: ['hi', 'update', 'completed', 'finished', 'progress', 'passed'] },
      { labelVi: 'Trình bày blocker khách quan, không đổ lỗi', keywords: ['blocker', 'blocked', 'delayed', 'api', 'pending', 'dependency'] },
      { labelVi: 'Nêu rõ tác động đến timeline / release', keywords: ['impact', 'schedule', 'timeline', 'regression', 'release', 'eta'] },
      { labelVi: 'Đề xuất phương án xử lý (Mitigation / Next steps)', keywords: ['plan', 'mitigate', 'prioritize', 'sync', 'proceed', 'tomorrow', 'propose'] },
    ],
    targetVocab: ['blocker', 'dependency', 'regression', 'mitigate', 'prioritize', 'timeline', 'retest'],
    modelAnswer: `Hi Sarah,

Here is a quick QA status update for Sprint 14. I have completed testing for the user profile and notification modules, with all critical test cases passing.

However, we currently have a blocker on the payment regression suite because the updated checkout API is still pending deployment to Staging. This dependency may push our full regression sign-off back by roughly half a day.

To mitigate the impact on Friday's release timeline, I am prioritizing the automated UI smoke tests today and will sync with the backend lead as soon as the endpoint is deployed. I will keep you posted once testing resumes.

Best regards,`,
    keyTakeawayVi:
      'Nguyên tắc vàng giao tiếp công sở tiếng Anh: Nêu tiến độ tốt trước → Nêu blocker khách quan → Đưa luôn phương án chủ động xử lý.',
  },
  {
    id: 'w-qa-client',
    track: 'it_qa',
    title: 'Clarify Ambiguous Requirement with Client/BA',
    badge: 'IT / QA Workplace',
    minWords: 60,
    maxWords: 150,
    scenarioVi:
      'Tài liệu spec không ghi rõ khi người dùng nhập sai mật khẩu 5 lần thì khóa tài khoản 15 phút hay khóa vĩnh viễn tới khi reset. Hãy viết email ngắn hỏi xác nhận BA/Khách hàng trước khi viết test case.',
    promptEn:
      'Write a clear clarification email to the BA/Client asking how account lockout should behave after 5 failed login attempts, explaining why clarification is needed before finalizing test cases.',
    checklist: [
      { labelVi: 'Nhắc rõ tính năng / tài liệu đang xem xét', keywords: ['login', 'password', 'requirement', 'spec', 'lockout', 'attempts'] },
      { labelVi: 'Đặt câu hỏi cụ thể (Option A vs Option B)', keywords: ['clarify', 'confirm', '15 minutes', 'temporary', 'permanent', 'reset'] },
      { labelVi: 'Giải thích lý do cần chốt (Test case / Edge case)', keywords: ['test case', 'verify', 'coverage', 'edge case', 'behavior', 'expected'] },
      { labelVi: 'Lời chào & kết thúc chuyên nghiệp', keywords: ['hi', 'dear', 'thanks', 'appreciate', 'regards', 'best'] },
    ],
    targetVocab: ['clarification', 'requirement', 'ambiguous', 'confirm', 'temporary', 'expected behavior'],
    modelAnswer: `Hi Alex,

While preparing the test cases for the upcoming authentication feature, I noticed a small point in the specification that requires clarification regarding failed login attempts.

Could you please confirm the expected behavior after a user enters an incorrect password five consecutive times? Specifically:
- Option A: Should the account be temporarily locked for 15 minutes?
- Option B: Should it remain locked until the user completes a password reset via email?

Confirming this detail will ensure our QA test cases and automated checks align accurately with your expectations.

Thank you in advance for your input!
Best regards,`,
    keyTakeawayVi:
      'Khi hỏi yêu cầu (requirement), luôn trình bày rõ Option A / Option B để BA/Client trả lời nhanh chỉ trong 1 câu.',
  },
  {
    id: 'w-ielts-ai',
    track: 'ielts_task2',
    title: 'IELTS Task 2: Automation & Employment',
    badge: 'IELTS Writing Task 2',
    minWords: 90,
    maxWords: 190,
    scenarioVi:
      'Viết 1 đoạn thân bài (Body Paragraph) chuẩn IELTS Task 2 trả lời câu hỏi: "Automation and artificial intelligence will replace many traditional jobs. Do the advantages outweigh the disadvantages?"',
    promptEn:
      'Write one well-developed IELTS Writing Task 2 body paragraph discussing either the major benefit or major drawback of workplace automation, using a clear Topic Sentence, Explanation, Example, and Mini-conclusion.',
    checklist: [
      { labelVi: 'Có Topic Sentence nêu rõ luận điểm chính', keywords: ['advantage', 'benefit', 'drawback', 'concern', 'automation', 'productivity', 'efficiency'] },
      { labelVi: 'Có từ nối giải thích nguyên nhân / hệ quả', keywords: ['because', 'since', 'consequently', 'therefore', 'as a result', 'this means'] },
      { labelVi: 'Có ví dụ cụ thể (For example / For instance)', keywords: ['for example', 'for instance', 'such as', 'specifically'] },
      { labelVi: 'Có câu chốt liên kết lại đề bài', keywords: ['thus', 'overall', 'ultimately', 'therefore', 'hence', 'consequently'] },
    ],
    targetVocab: ['automation', 'streamline', 'repetitive', 'productivity', 'reskilling', 'consequently', 'substantial'],
    modelAnswer: `One compelling advantage of workplace automation is its ability to dramatically enhance operational efficiency while freeing employees from monotonous tasks. Because intelligent algorithms and software bots can execute repetitive processes with minimal error, organizations can allocate human talent to more strategic and creative responsibilities. For instance, in modern software engineering, automated testing frameworks run thousands of verification checks overnight, enabling QA engineers to focus on complex edge cases and user experience rather than manual data entry. Consequently, rather than merely eliminating roles, technological integration often elevates the quality of work and drives substantial long-term productivity.`,
    keyTakeawayVi:
      'Cấu trúc PEEL (Point → Explain → Example → Link) là công thức chắc chắn nhất để đạt Coherence & Cohesion Band 7.0+.',
  },
  {
    id: 'w-ielts-remote',
    track: 'ielts_task2',
    title: 'IELTS Task 2: Online Learning vs Classrooms',
    badge: 'IELTS Writing Task 2',
    minWords: 90,
    maxWords: 190,
    scenarioVi:
      'Viết 1 đoạn thân bài IELTS Task 2 phân tích lợi ích hoặc hạn chế của việc học trực tuyến (online education) so với lớp học truyền thống.',
    promptEn:
      'Write one coherent IELTS Task 2 body paragraph evaluating a key advantage or limitation of online learning compared to face-to-face classrooms.',
    checklist: [
      { labelVi: 'Có Topic Sentence rõ ràng', keywords: ['online', 'remote', 'flexibility', 'accessible', 'classroom', 'limitation', 'interaction'] },
      { labelVi: 'Có lập luận giải thích sâu (Explain)', keywords: ['because', 'allows', 'enables', 'however', 'since', 'whereas'] },
      { labelVi: 'Có dẫn chứng cụ thể (Example)', keywords: ['for example', 'for instance', 'such as', 'in particular'] },
      { labelVi: 'Dùng từ nối học thuật mạch lạc', keywords: ['moreover', 'furthermore', 'consequently', 'therefore', 'nevertheless'] },
    ],
    targetVocab: ['accessibility', 'flexibility', 'self-disciplined', 'curriculum', 'interactive', 'geographical', 'proficiency'],
    modelAnswer: `The primary benefit of online education lies in its unprecedented flexibility and geographical accessibility. Unlike traditional classrooms that require rigid schedules and physical commuting, digital platforms allow learners to study at their own pace and revisit complex materials whenever necessary. For example, working professionals aiming to improve their English proficiency can complete interactive listening and vocabulary modules during their evening commute without sacrificing full-time employment. Furthermore, online courses significantly reduce tuition and transportation costs, making lifelong learning attainable for a far broader audience.`,
    keyTakeawayVi:
      'So sánh đối chiếu (Unlike traditional classrooms...) giúp câu văn có độ sâu ngữ pháp (Complex Sentence) cho điểm Grammatical Range.',
  },
];
