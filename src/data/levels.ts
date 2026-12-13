import { Level } from '../types';

export const LEVELS: Level[] = [
  // Module 1: General Communication & IT/QA Track
  {
    id: 'level-1',
    slug: 'foundation-daily',
    code: 'A2',
    track: 'general_it',
    title: 'Foundation & Daily Communication',
    viTitle: 'Nền tảng & Giao tiếp Đời sống',
    description:
      'Củng cố phản xạ giao tiếp hàng ngày: giới thiệu bản thân, thói quen, gia đình, ẩm thực, mua sắm, du lịch, sức khỏe và lên kế hoạch.',
    badgeColor: 'emerald',
    orderIndex: 1,
  },
  {
    id: 'level-2',
    slug: 'practical-english',
    code: 'B1',
    track: 'general_it',
    title: 'Practical & Workplace English',
    viTitle: 'Tiếng Anh Ứng dụng & Công sở',
    description:
      'Trình bày quan điểm thuyết phục, họp nhóm, giải quyết vấn đề, quản lý thời gian, phỏng vấn, email chuyên nghiệp và thuyết trình.',
    badgeColor: 'indigo',
    orderIndex: 2,
  },
  {
    id: 'level-3',
    slug: 'professional-it-qa',
    code: 'B1-B2',
    track: 'general_it',
    title: 'Professional IT & Software Testing',
    viTitle: 'Tiếng Anh Chuyên ngành IT & QA/QC',
    description:
      'Làm chủ tiếng Anh trong dự án phần mềm: kiểm thử thủ công & tự động, thiết kế test case, báo cáo bug, API Testing, Agile/Scrum và giao tiếp khách hàng.',
    badgeColor: 'violet',
    orderIndex: 3,
  },
  // Module 2: IELTS Hub — Sub-module A: IELTS Thematic Topics
  {
    id: 'level-4',
    slug: 'ielts-thematic',
    code: 'IELTS B2-C1',
    track: 'ielts_topics',
    title: 'IELTS Thematic Topics (Band 6.5–8.0+)',
    viTitle: 'Chủ đề IELTS Trọng tâm (Speaking & Writing)',
    description:
      'Chuyên sâu 6 nhóm chủ đề xuất hiện dày đặc nhất trong đề thi IELTS Speaking & Writing Task 2 kèm cấu trúc nâng cao và Role-play với giám khảo.',
    badgeColor: 'rose',
    orderIndex: 4,
  },
  // Module 2: IELTS Hub — Sub-module B: Cambridge Vocabulary for IELTS Book (Unit 1 -> 25)
  {
    id: 'level-5',
    slug: 'cambridge-vocabulary-for-ielts',
    code: 'CAMBRIDGE IELTS',
    track: 'ielts_book',
    title: 'Cambridge Vocabulary for IELTS (Unit 1 → 25)',
    viTitle: 'Trọn bộ sách Pauline Cullen — 25 Units đầy đủ Wordlist',
    description:
      'Học bài bản theo trọn bộ 25 Unit của bộ sách kinh điển Cambridge Vocabulary for IELTS (Pauline Cullen) với hơn 1.180 từ vựng học thuật, Word Families, Collocations, kỹ năng Writing Task 1–2, 6 chế độ luyện tập và IELTS Speaking.',
    badgeColor: 'amber',
    orderIndex: 5,
  },
];
