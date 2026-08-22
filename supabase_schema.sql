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
    is_active INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ROUNDS TABLE
CREATE TABLE IF NOT EXISTS rounds (
    id SERIAL PRIMARY KEY,
    event_id INT REFERENCES events(id) ON DELETE CASCADE,
    round_number INT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'CREATED', -- CREATED, ACTIVE, COMPLETED
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 5. ASSIGNMENTS TABLE (Team <-> Game wheel spin results per round)
CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY,
    event_id INT REFERENCES events(id) ON DELETE CASCADE,
    round_id INT REFERENCES rounds(id) ON DELETE CASCADE,
    team_id INT REFERENCES teams(id) ON DELETE CASCADE,
    game_id INT REFERENCES games(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(round_id, team_id)
);

-- 6. SCORES TABLE
CREATE TABLE IF NOT EXISTS scores (
    id SERIAL PRIMARY KEY,
    event_id INT REFERENCES events(id) ON DELETE CASCADE,
    round_id INT REFERENCES rounds(id) ON DELETE CASCADE,
    team_id INT REFERENCES teams(id) ON DELETE CASCADE,
    game_id INT REFERENCES games(id) ON DELETE CASCADE,
    points INT NOT NULL DEFAULT 0 CHECK (points >= 0),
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
    event_id INT REFERENCES events(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. DISPLAY BOARD MESSAGES TABLE
CREATE TABLE IF NOT EXISTS display_messages (
    id SERIAL PRIMARY KEY,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- PERFORMANCE INDEXES (Ultra-Fast DB Queries & Indexing)
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_assignments_round_team ON assignments(round_id, team_id);
CREATE INDEX IF NOT EXISTS idx_assignments_event ON assignments(event_id);
CREATE INDEX IF NOT EXISTS idx_assignments_game ON assignments(game_id);
CREATE INDEX IF NOT EXISTS idx_assignments_team ON assignments(team_id);
CREATE INDEX IF NOT EXISTS idx_scores_round_team ON scores(round_id, team_id);
CREATE INDEX IF NOT EXISTS idx_scores_event ON scores(event_id);
CREATE INDEX IF NOT EXISTS idx_scores_team ON scores(team_id);
CREATE INDEX IF NOT EXISTS idx_rounds_event_status ON rounds(event_id, status);
CREATE INDEX IF NOT EXISTS idx_rounds_round_num ON rounds(event_id, round_number);
CREATE INDEX IF NOT EXISTS idx_games_active ON games(is_active);
CREATE INDEX IF NOT EXISTS idx_teams_name ON teams(team_name);
CREATE INDEX IF NOT EXISTS idx_display_messages_created ON display_messages(created_at DESC);

-- =========================================================
-- ROW LEVEL SECURITY (RLS) CONFIGURATION
-- Grant full read/write access for application operations
-- =========================================================

-- Disable RLS restrictions to allow backend API full read & write access
ALTER TABLE events DISABLE ROW LEVEL SECURITY;
ALTER TABLE teams DISABLE ROW LEVEL SECURITY;
ALTER TABLE games DISABLE ROW LEVEL SECURITY;
ALTER TABLE rounds DISABLE ROW LEVEL SECURITY;
ALTER TABLE assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE scores DISABLE ROW LEVEL SECURITY;
ALTER TABLE admins DISABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE display_messages DISABLE ROW LEVEL SECURITY;

-- =========================================================
-- GDG SEED DATA INSERTION
-- =========================================================

-- 1. Insert Initial Event
INSERT INTO events (id, event_name, description, rules, status)
VALUES (1, 'GDG CTRL+SPIN Championship', 'Google Developer Groups Dynamic Interactive Competition', 'Teams participate in game rounds. Only Admin can trigger wheel spins and score entries.', 'READY')
ON CONFLICT (id) DO NOTHING;

-- 2. Insert GDG 4-color default games
INSERT INTO games (game_name, icon, color, is_active) VALUES
('Memory Challenge', 'brain', '#4285F4', 1),  -- GDG Blue
('Coding Battle', 'code', '#EA4335', 1),      -- GDG Red
('Puzzle Quest', 'puzzle', '#FBBC04', 1),     -- GDG Yellow
('Speed Quiz', 'zap', '#34A853', 1)           -- GDG Green
ON CONFLICT (game_name) DO NOTHING;

-- 3. Insert GDG sample teams
INSERT INTO teams (team_name, color) VALUES
('Alpha Developers', '#4285F4'),
('Beta Hackers', '#EA4335'),
('Gamma Coders', '#FBBC04'),
('Delta Engineers', '#34A853')
ON CONFLICT (team_name) DO NOTHING;

-- 4. Insert Default Admin (username: admin, password: gdg@2026new)
INSERT INTO admins (username, password_hash)
VALUES ('admin', '$2a$10$7fYf7jjq3cwILxfa35i.QOC2LUPySLbA69.RTxBx7HYI4XUCtLW4G')
ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;
