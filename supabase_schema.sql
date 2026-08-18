-- =========================================================
-- GDG CTRL+SPIN — Supabase PostgreSQL Database Schema
-- Dynamic Interactive Team Competition Platform Schema
-- =========================================================

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. EVENTS TABLE
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    event_name VARCHAR(255) NOT NULL DEFAULT 'GDG CTRL+SPIN Championship',
    description TEXT,
    rules TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'READY', -- READY, LIVE, ROUND_ACTIVE, SCORING, EVENT_ENDED
    min_game_assignments INT DEFAULT 3,
    min_score INT DEFAULT 0,
    max_score INT DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ
);

-- 2. TEAMS TABLE
CREATE TABLE IF NOT EXISTS teams (
    id SERIAL PRIMARY KEY,
    team_name VARCHAR(100) NOT NULL UNIQUE,
    color VARCHAR(20) DEFAULT '#4285F4',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. GAMES TABLE
CREATE TABLE IF NOT EXISTS games (
    id SERIAL PRIMARY KEY,
    game_name VARCHAR(100) NOT NULL UNIQUE,
    icon VARCHAR(50) DEFAULT 'gamepad',
    color VARCHAR(20) DEFAULT '#4285F4',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ROUNDS TABLE
CREATE TABLE IF NOT EXISTS rounds (
    id SERIAL PRIMARY KEY,
    event_id INT REFERENCES events(id) ON DELETE CASCADE,
    round_number INT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'CREATED', -- CREATED, ACTIVE, SUBMITTED
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

-- 5. ASSIGNMENTS TABLE (Team <-> Game wheel spin results per round)
CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY,
    round_id INT REFERENCES rounds(id) ON DELETE CASCADE,
    team_id INT REFERENCES teams(id) ON DELETE CASCADE,
    game_id INT REFERENCES games(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(round_id, team_id)
);

-- 6. SCORES TABLE
CREATE TABLE IF NOT EXISTS scores (
    id SERIAL PRIMARY KEY,
    round_id INT REFERENCES rounds(id) ON DELETE CASCADE,
    team_id INT REFERENCES teams(id) ON DELETE CASCADE,
    game_id INT REFERENCES games(id) ON DELETE CASCADE,
    score_value INT NOT NULL CHECK (score_value >= 0),
    scored_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. ADMINS TABLE
CREATE TABLE IF NOT EXISTS admins (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. ACTIVITY LOGS TABLE
CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    action_type VARCHAR(100) NOT NULL,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- GDG SEED DATA INSERTION
-- =========================================================

-- Insert GDG 4-color default games
INSERT INTO games (game_name, icon, color) VALUES
('Memory Challenge', 'brain', '#4285F4'),  -- GDG Blue
('Coding Battle', 'code', '#EA4335'),      -- GDG Red
('Puzzle Quest', 'puzzle', '#FBBC04'),     -- GDG Yellow
('Speed Quiz', 'zap', '#34A853')           -- GDG Green
ON CONFLICT (game_name) DO NOTHING;

-- Insert GDG sample teams
INSERT INTO teams (team_name, color) VALUES
('Alpha Developers', '#4285F4'),
('Beta Hackers', '#EA4335'),
('Gamma Coders', '#FBBC04'),
('Delta Engineers', '#34A853')
ON CONFLICT (team_name) DO NOTHING;

-- Insert Initial Event
INSERT INTO events (event_name, description, rules, status) VALUES
('GDG CTRL+SPIN Championship', 'Google Developer Groups Dynamic Interactive Competition', 'Teams participate in game rounds. Only Admin can trigger wheel spins and score entries.', 'READY')
ON CONFLICT DO NOTHING;
