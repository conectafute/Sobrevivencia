-- ============================================
-- SOBREVIVENTES - Schema do Banco de Dados
-- ============================================

-- Habilitar extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABELAS PRINCIPAIS
-- ============================================

-- Salas de jogo
CREATE TABLE game_rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  host_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  room_code TEXT UNIQUE NOT NULL,
  max_teams INT DEFAULT 4 CHECK (max_teams >= 2 AND max_teams <= 8),
  players_per_team INT DEFAULT 2 CHECK (players_per_team >= 2 AND players_per_team <= 8),
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'paused', 'finished')),
  winner_team_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Times na sala
CREATE TABLE game_teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES game_rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#3B82F6',
  captain_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  score INT DEFAULT 0,
  is_alive BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, name)
);

-- Jogadores nos times
CREATE TABLE game_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID REFERENCES game_teams(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  hand JSONB DEFAULT '[]'::jsonb,
  is_alive BOOLEAN DEFAULT TRUE,
  is_ready BOOLEAN DEFAULT FALSE,
  position INT DEFAULT 0,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(team_id, user_id)
);

-- Estado do jogo (snapshots para recuperação)
CREATE TABLE game_state (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES game_rooms(id) ON DELETE CASCADE,
  current_team_id UUID REFERENCES game_teams(id),
  current_player_id UUID REFERENCES game_players(id),
  current_round INT DEFAULT 1,
  current_phase TEXT DEFAULT 'draw' CHECK (current_phase IN ('draw', 'play', 'combat', 'end')),
  deck JSONB DEFAULT '[]'::jsonb,
  discard JSONB DEFAULT '[]'::jsonb,
  field_cards JSONB DEFAULT '[]'::jsonb,
  turn_order JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Eventos do jogo (histórico para replay)
CREATE TABLE game_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES game_rooms(id) ON DELETE CASCADE,
  player_id UUID REFERENCES game_players(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  event_data JSONB DEFAULT '{}'::jsonb,
  round_number INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat do jogo
CREATE TABLE game_chat (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES game_rooms(id) ON DELETE CASCADE,
  player_id UUID REFERENCES game_players(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'system', 'emoji')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Perfil dos jogadores
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  games_played INT DEFAULT 0,
  games_won INT DEFAULT 0,
  total_score INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Partidas salvas
CREATE TABLE saved_games (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES game_rooms(id) ON DELETE CASCADE,
  name TEXT,
  game_state JSONB NOT NULL,
  players JSONB NOT NULL,
  winner_team_id UUID,
  duration_seconds INT,
  saved_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ÍNDICES
-- ============================================

CREATE INDEX idx_game_rooms_status ON game_rooms(status);
CREATE INDEX idx_game_rooms_code ON game_rooms(room_code);
CREATE INDEX idx_game_teams_room ON game_teams(room_id);
CREATE INDEX idx_game_players_team ON game_players(team_id);
CREATE INDEX idx_game_state_room ON game_state(room_id);
CREATE INDEX idx_game_events_room ON game_events(room_id);
CREATE INDEX idx_game_chat_room ON game_chat(room_id);
CREATE INDEX idx_profiles_username ON profiles(username);

-- ============================================
-- RLS (Row Level Security)
-- ============================================

ALTER TABLE game_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_chat ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_games ENABLE ROW LEVEL SECURITY;

-- Políticas para game_rooms
CREATE POLICY "Salas são públicas para leitura" ON game_rooms
  FOR SELECT USING (true);

CREATE POLICY "Usuários autenticados podem criar salas" ON game_rooms
  FOR INSERT WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Host pode atualizar sua sala" ON game_rooms
  FOR UPDATE USING (auth.uid() = host_id);

-- Políticas para game_teams
CREATE POLICY "Times são públicos para leitura" ON game_teams
  FOR SELECT USING (true);

CREATE POLICY "Host pode criar times" ON game_teams
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM game_rooms
      WHERE game_rooms.id = game_teams.room_id
      AND game_rooms.host_id = auth.uid()
    )
  );

-- Políticas para game_players
CREATE POLICY "Jogadores são públicos para leitura" ON game_players
  FOR SELECT USING (true);

CREATE POLICY "Jogadores podem entrar em times" ON game_players
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Jogador pode atualizar seus dados" ON game_players
  FOR UPDATE USING (auth.uid() = user_id);

-- Políticas para game_state
CREATE POLICY "Estado do jogo é público para leitura" ON game_state
  FOR SELECT USING (true);

CREATE POLICY "Sistema pode gerenciar estado" ON game_state
  FOR ALL USING (true);

-- Políticas para game_events
CREATE POLICY "Eventos são públicos para leitura" ON game_events
  FOR SELECT USING (true);

CREATE POLICY "Sistema pode criar eventos" ON game_events
  FOR INSERT WITH CHECK (true);

-- Políticas para game_chat
CREATE POLICY "Chat é público para leitura" ON game_chat
  FOR SELECT USING (true);

CREATE POLICY "Jogadores autenticados podem enviar mensagens" ON game_chat
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM game_players
      WHERE game_players.user_id = auth.uid()
    )
  );

-- Políticas para profiles
CREATE POLICY "Perfis são públicos para leitura" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Usuários podem atualizar seu perfil" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Sistema pode criar perfis" ON profiles
  FOR INSERT WITH CHECK (true);

-- Políticas para saved_games
CREATE POLICY "Partidas salvas são públicas para leitura" ON saved_games
  FOR SELECT USING (true);

CREATE POLICY "Sistema pode salvar partidas" ON saved_games
  FOR INSERT WITH CHECK (true);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_game_rooms_updated_at
  BEFORE UPDATE ON game_rooms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_game_state_updated_at
  BEFORE UPDATE ON game_state
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Função para criar perfil automaticamente
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'username',
    NEW.raw_user_meta_data->>'display_name'
  );
  RETURN NEW;
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- Trigger para criar perfil ao criar usuário
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Função para gerar código de sala único
CREATE OR REPLACE FUNCTION generate_room_code()
RETURNS TEXT AS $$
DECLARE
  code TEXT;
  exists BOOLEAN;
BEGIN
  LOOP
    code := upper(substring(md5(random()::text) from 1 for 6));
    SELECT EXISTS(SELECT 1 FROM game_rooms WHERE room_code = code) INTO exists;
    EXIT WHEN NOT exists;
  END LOOP;
  RETURN code;
END;
$$ language 'plpgsql';

-- ============================================
-- HABILITAR REALTIME
-- ============================================

-- Habilitar Realtime para tabelas necessárias
ALTER PUBLICATION supabase_realtime ADD TABLE game_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE game_teams;
ALTER PUBLICATION supabase_realtime ADD TABLE game_players;
ALTER PUBLICATION supabase_realtime ADD TABLE game_state;
ALTER PUBLICATION supabase_realtime ADD TABLE game_events;
ALTER PUBLICATION supabase_realtime ADD TABLE game_chat;
