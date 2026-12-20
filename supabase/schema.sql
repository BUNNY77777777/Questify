-- Questify Phase 2: Supabase Schema
-- Run this in Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS public.avatars (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  image_url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.users (
  clerk_user_id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT,
  age INTEGER CHECK (age IS NULL OR (age >= 5 AND age <= 120)),
  profession TEXT CHECK (profession IS NULL OR profession IN ('Student', 'Working', 'Other')),
  branch TEXT,
  interests TEXT,
  profile_picture_url TEXT,
  selected_avatar_id TEXT REFERENCES public.avatars (id) ON DELETE SET NULL,
  avatar_confirmed_at TIMESTAMPTZ,
  avatar_locked BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep updated_at current on every update
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS users_set_updated_at ON public.users;
CREATE TRIGGER users_set_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS (server API routes use SUPABASE_SERVICE_ROLE_KEY which bypasses RLS)
ALTER TABLE public.avatars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow authenticated/anon reads on the public avatars catalog if ever needed
DROP POLICY IF EXISTS "Avatars are publicly readable" ON public.avatars;
CREATE POLICY "Avatars are publicly readable"
  ON public.avatars
  FOR SELECT
  USING (true);

-- Seed avatars (matches scripts/remove_backgrounds.py output)
INSERT INTO public.avatars (id, label, image_url)
VALUES
  ('avatar-1', 'Ram Charan', '/avatars/avatar-1.png'),
  ('avatar-2', 'Pawan Kalyan', '/avatars/avatar-2.png'),
  ('avatar-3', 'Nani', '/avatars/avatar-3.png'),
  ('avatar-4', 'Mahesh Babu', '/avatars/avatar-4.png'),
  ('avatar-5', 'Ravi Teja', '/avatars/avatar-5.png'),
  ('avatar-6', 'Jr NTR', '/avatars/avatar-6.png'),
  ('avatar-7', 'Vijay Deverakonda', '/avatars/avatar-7.png')
ON CONFLICT (id) DO UPDATE SET
  label = EXCLUDED.label,
  image_url = EXCLUDED.image_url;

-- ============================================================
-- Multiplayer Quiz Rooms (Boss Battles)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) NOT NULL UNIQUE,
  host_id TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT 'General Knowledge',
  status TEXT NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting', 'active', 'finished')),
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  mvp_user_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.room_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms (id) ON DELETE CASCADE,
  clerk_user_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  score INTEGER NOT NULL DEFAULT 0,
  finished BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- A given player can only appear once per room
CREATE UNIQUE INDEX IF NOT EXISTS room_players_room_user_key
  ON public.room_players (room_id, clerk_user_id);

CREATE INDEX IF NOT EXISTS room_players_room_id_idx
  ON public.room_players (room_id);

-- Locked down by default; the service-role API routes bypass RLS.
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_players ENABLE ROW LEVEL SECURITY;

-- Public storage bucket for profile pictures (used by /api/profile-picture)
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-pictures', 'profile-pictures', TRUE)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

-- ============================================================
-- Single-player quizzes + progress tracking
-- ============================================================

CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id TEXT NOT NULL,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS quizzes_user_idx
  ON public.quizzes (clerk_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes (id) ON DELETE CASCADE,
  clerk_user_id TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  xp_awarded INTEGER NOT NULL DEFAULT 0,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS quiz_attempts_user_idx
  ON public.quiz_attempts (clerk_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS quiz_attempts_quiz_idx
  ON public.quiz_attempts (quiz_id);

-- One row per player holding their aggregate progress.
CREATE TABLE IF NOT EXISTS public.user_stats (
  clerk_user_id TEXT PRIMARY KEY,
  xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_played_date DATE,
  total_quizzes INTEGER NOT NULL DEFAULT 0,
  total_correct INTEGER NOT NULL DEFAULT 0,
  total_questions INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;

