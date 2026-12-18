-- Execute este script no SQL Editor do seu projeto Supabase
-- para criar a tabela de ranking mundial e a função segura de envio de pontuação.

CREATE TABLE IF NOT EXISTS public.ranking_scores (
  id BIGSERIAL PRIMARY KEY,
  player_key TEXT NOT NULL UNIQUE,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0),
  max_tier INTEGER NOT NULL DEFAULT 0 CHECK (max_tier >= 0 AND max_tier <= 10),
  merges INTEGER NOT NULL DEFAULT 0 CHECK (merges >= 0),
  tier11_count INTEGER NOT NULL DEFAULT 0 CHECK (tier11_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ranking_scores
  ADD COLUMN IF NOT EXISTS tier11_count INTEGER NOT NULL DEFAULT 0 CHECK (tier11_count >= 0);

CREATE INDEX IF NOT EXISTS idx_ranking_scores_order
  ON public.ranking_scores (score DESC, updated_at ASC);

ALTER TABLE public.ranking_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read ranking" ON public.ranking_scores;
CREATE POLICY "Public read ranking"
  ON public.ranking_scores
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE OR REPLACE FUNCTION public.submit_ranking_score(
  p_name TEXT,
  p_score INTEGER,
  p_max_tier INTEGER DEFAULT 0,
  p_merges INTEGER DEFAULT 0,
  p_tier11_count INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_name TEXT;
  v_key TEXT;
  v_score INTEGER;
  v_tier INTEGER;
  v_merges INTEGER;
  v_tier11 INTEGER;
  v_existing public.ranking_scores%ROWTYPE;
  v_saved public.ranking_scores%ROWTYPE;
  v_updated BOOLEAN := true;
BEGIN
  v_clean_name := COALESCE(
    NULLIF(LEFT(REGEXP_REPLACE(BTRIM(COALESCE(p_name, '')), '\s+', ' ', 'g'), 18), ''),
    'Ranger Anônimo'
  );
  v_key := LOWER(v_clean_name);
  v_score := GREATEST(0, COALESCE(p_score, 0));
  v_tier := LEAST(10, GREATEST(0, COALESCE(p_max_tier, 0)));
  v_merges := GREATEST(0, COALESCE(p_merges, 0));
  v_tier11 := GREATEST(0, COALESCE(p_tier11_count, 0));

  SELECT * INTO v_existing
  FROM public.ranking_scores
  WHERE player_key = v_key;

  IF FOUND THEN
    IF v_existing.score >= v_score THEN
      v_saved := v_existing;
      v_updated := false;
    ELSE
      UPDATE public.ranking_scores
      SET player_name = v_clean_name,
          score = v_score,
          max_tier = v_tier,
          merges = v_merges,
          tier11_count = v_tier11,
          updated_at = NOW()
      WHERE id = v_existing.id
      RETURNING * INTO v_saved;
      v_updated := true;
    END IF;
  ELSE
    INSERT INTO public.ranking_scores (player_key, player_name, score, max_tier, merges, tier11_count)
    VALUES (v_key, v_clean_name, v_score, v_tier, v_merges, v_tier11)
    RETURNING * INTO v_saved;
    v_updated := true;
  END IF;

  RETURN jsonb_build_object(
    'updated', v_updated,
    'savedEntry', jsonb_build_object(
      'id', v_saved.id::TEXT,
      'name', v_saved.player_name,
      'score', v_saved.score,
      'maxTier', v_saved.max_tier,
      'merges', v_saved.merges,
      'tier11Count', v_saved.tier11_count,
      'createdAt', v_saved.updated_at
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_ranking_score(TEXT, INTEGER, INTEGER, INTEGER, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_ranking_score(TEXT, INTEGER, INTEGER, INTEGER, INTEGER) TO anon, authenticated;

-- ============================================================================
-- Perfis de Usuário (Login Público + Role ADM + Base para Loja)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  display_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'adm')),
  coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
  unlocked_helmets TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.role := OLD.role;
    NEW.coins := OLD.coins;
    NEW.unlocked_helmets := OLD.unlocked_helmets;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_sensitive_fields();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT;
BEGIN
  v_name := COALESCE(
    NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'display_name', '')), ''),
    SPLIT_PART(COALESCE(NEW.email, ''), '@', 1),
    'Ranger'
  );

  INSERT INTO public.profiles (id, email, display_name, role)
  VALUES (NEW.id, COALESCE(NEW.email, ''), LEFT(v_name, 24), 'player')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Para promover sua conta a ADM, execute no SQL Editor (substituindo o e-mail):
-- UPDATE public.profiles SET role = 'adm' WHERE email = 'seu-email@exemplo.com';
