-- ============================================================================
-- EngPath Pro — Supabase / PostgreSQL Database Schema
-- Supports: Levels, Topics, Vocabulary, Grammar, Examples, Practice Exercises,
-- Conversations, User Progress (Mastery-based), SM-2 SRS, Notebook, Shadowing,
-- Notes, Bookmarks, Learning Goals.
-- ============================================================================

create extension if not exists "uuid-ossp";

-- 1. Curriculum Hierarchy
create table if not exists public.levels (
  id text primary key,
  slug text unique not null,
  code text not null, -- 'A2', 'B1', 'B1-B2'
  title text not null,
  vi_title text not null,
  description text not null,
  order_index int not null default 0
);

create table if not exists public.topics (
  id text primary key,
  level_id text not null references public.levels(id) on delete cascade,
  slug text unique not null,
  title text not null,
  vi_title text not null,
  description text not null,
  estimated_minutes int not null default 45,
  objectives jsonb not null default '[]'::jsonb,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.vocabulary_items (
  id text primary key,
  topic_id text not null references public.topics(id) on delete cascade,
  group_name text not null,
  word text not null,
  ipa text not null,
  part_of_speech text not null,
  meaning_vi text not null,
  definition_en text not null,
  example_en text not null,
  example_vi text not null,
  collocations text[] not null default '{}',
  synonyms text[] not null default '{}',
  antonyms text[] not null default '{}',
  audio_url text
);

create table if not exists public.grammar_points (
  id text primary key,
  topic_id text not null references public.topics(id) on delete cascade,
  title text not null,
  formula text not null,
  usage_vi text not null,
  when_to_use_vi text not null,
  examples jsonb not null default '[]'::jsonb,
  common_mistakes jsonb not null default '[]'::jsonb,
  mini_exercises jsonb not null default '[]'::jsonb
);

create table if not exists public.example_sentences (
  id text primary key,
  topic_id text not null references public.topics(id) on delete cascade,
  context_tag text not null,
  sentence_en text not null,
  translation_vi text not null,
  usage_note_vi text not null
);

create table if not exists public.practice_exercises (
  id text primary key,
  topic_id text not null references public.topics(id) on delete cascade,
  mode text not null check (mode in ('fill_blank','listening','sentence_order','multiple_choice','translation')),
  payload jsonb not null
);

create table if not exists public.conversations (
  id text primary key,
  topic_id text not null references public.topics(id) on delete cascade,
  title text not null,
  situation_vi text not null,
  objective_vi text not null,
  useful_expressions jsonb not null default '[]'::jsonb,
  dialogue jsonb not null default '[]'::jsonb,
  key_vocab text[] not null default '{}',
  speaking_prompt jsonb not null,
  roleplay_config jsonb not null
);

-- 2. User Learning Data & Tracking
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null,
  target_level text not null default 'B2',
  daily_vocab_goal int not null default 10,
  daily_minutes_goal int not null default 30,
  weekly_practice_goal int not null default 10,
  monthly_topics_goal int not null default 4,
  streak_count int not null default 0,
  last_study_date date,
  total_study_seconds int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.user_topic_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null references public.topics(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed')),
  vocab_mastered_ids text[] not null default '{}',
  grammar_completed_ids text[] not null default '{}',
  practice_best_scores jsonb not null default '{}'::jsonb,
  completed_conversation_ids text[] not null default '{}',
  completion_percent int not null default 0,
  last_studied_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, topic_id)
);

create table if not exists public.user_vocab_srs (
  user_id uuid not null references auth.users(id) on delete cascade,
  vocab_id text not null references public.vocabulary_items(id) on delete cascade,
  topic_id text not null references public.topics(id) on delete cascade,
  status text not null default 'new' check (status in ('new','learning','mastered')),
  is_favorite boolean not null default false,
  need_review boolean not null default false,
  ease_factor real not null default 2.5,
  interval_days int not null default 0,
  repetitions int not null default 0,
  lapse_count int not null default 0,
  next_review_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  primary key (user_id, vocab_id)
);

create table if not exists public.practice_attempts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null references public.topics(id) on delete cascade,
  mode text not null,
  score int not null,
  correct_count int not null,
  total_count int not null,
  duration_seconds int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.shadowing_videos (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null references public.topics(id) on delete cascade,
  title text not null,
  description text not null default '',
  url text not null,
  difficulty text not null check (difficulty in ('Beginner','Intermediate','Advanced')),
  is_watched boolean not null default false,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notebook_entries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_vocab_id text references public.vocabulary_items(id) on delete set null,
  topic_id text references public.topics(id) on delete set null,
  word text not null,
  ipa text not null default '',
  part_of_speech text not null default 'noun',
  meaning_vi text not null,
  example_en text not null default '',
  personal_note text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.user_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null references public.topics(id) on delete cascade,
  content text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, topic_id)
);

create table if not exists public.user_bookmarks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('topic','vocab','grammar','example','conversation')),
  item_id text not null,
  topic_id text not null references public.topics(id) on delete cascade,
  title text not null,
  subtitle text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

-- 3. Row Level Security (RLS)
alter table public.user_profiles enable row level security;
alter table public.user_topic_progress enable row level security;
alter table public.user_vocab_srs enable row level security;
alter table public.practice_attempts enable row level security;
alter table public.shadowing_videos enable row level security;
alter table public.notebook_entries enable row level security;
alter table public.user_notes enable row level security;
alter table public.user_bookmarks enable row level security;

create policy "Users manage own profile" on public.user_profiles for all using (auth.uid() = id);
create policy "Users manage own topic progress" on public.user_topic_progress for all using (auth.uid() = user_id);
create policy "Users manage own vocab srs" on public.user_vocab_srs for all using (auth.uid() = user_id);
create policy "Users manage own practice attempts" on public.practice_attempts for all using (auth.uid() = user_id);
create policy "Users manage own shadowing videos" on public.shadowing_videos for all using (auth.uid() = user_id);
create policy "Users manage own notebook" on public.notebook_entries for all using (auth.uid() = user_id);
create policy "Users manage own notes" on public.user_notes for all using (auth.uid() = user_id);
create policy "Users manage own bookmarks" on public.user_bookmarks for all using (auth.uid() = user_id);
