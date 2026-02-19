-- WeatherPro Alerts schema
-- Add plan columns to profiles
DO $$ BEGIN
  ALTER TABLE public.profiles ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE public.profiles ADD COLUMN stripe_customer_id TEXT;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- Locations table
CREATE TABLE IF NOT EXISTS public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  lat DECIMAL(10, 7) NOT NULL,
  lng DECIMAL(10, 7) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own locations" ON public.locations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own locations" ON public.locations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own locations" ON public.locations FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own locations" ON public.locations FOR DELETE USING (auth.uid() = user_id);

-- Rules table (rain, wind, temp, uv)
DO $$ BEGIN
  CREATE TYPE rule_type AS ENUM ('rain', 'wind', 'temp_low', 'temp_high', 'uv');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE notification_channel AS ENUM ('email', 'sms');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES public.locations(id) ON DELETE CASCADE NOT NULL,
  type rule_type NOT NULL,
  threshold DECIMAL(10, 2),
  time_window_start TIME,
  time_window_end TIME,
  channel notification_channel NOT NULL DEFAULT 'email',
  is_premium BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view rules for own locations" ON public.rules FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.locations WHERE locations.id = rules.location_id AND locations.user_id = auth.uid()));
CREATE POLICY "Users can insert rules for own locations" ON public.rules FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.locations WHERE locations.id = rules.location_id AND locations.user_id = auth.uid()));
CREATE POLICY "Users can update rules for own locations" ON public.rules FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.locations WHERE locations.id = rules.location_id AND locations.user_id = auth.uid()));
CREATE POLICY "Users can delete rules for own locations" ON public.rules FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.locations WHERE locations.id = rules.location_id AND locations.user_id = auth.uid()));

-- Subscriptions table (synced via Stripe webhook)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  stripe_subscription_id TEXT,
  stripe_customer_id TEXT,
  status TEXT NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'active', 'past_due', 'canceled', 'trialing')),
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  sms_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscription" ON public.subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Service role can manage subscriptions" ON public.subscriptions FOR ALL USING (auth.role() = 'service_role');

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Alert history (for de-duplication - one per rule per day)
CREATE TABLE IF NOT EXISTS public.alert_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id UUID REFERENCES public.rules(id) ON DELETE CASCADE NOT NULL,
  triggered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_alert_history_rule_day ON public.alert_history(rule_id, (triggered_at::date));

ALTER TABLE public.alert_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view alert history for own rules" ON public.alert_history FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.rules r
    JOIN public.locations l ON l.id = r.location_id
    WHERE r.id = alert_history.rule_id AND l.user_id = auth.uid()
  ));

-- Weather cache (reduce API calls)
CREATE TABLE IF NOT EXISTS public.weather_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lat DECIMAL(10, 7) NOT NULL,
  lng DECIMAL(10, 7) NOT NULL,
  data JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(lat, lng)
);
CREATE INDEX IF NOT EXISTS idx_weather_cache_fetched ON public.weather_cache(fetched_at);

-- Ensure subscription row exists for each user
CREATE OR REPLACE FUNCTION public.ensure_subscription()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.subscriptions (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created_subscription ON auth.users;
CREATE TRIGGER on_auth_user_created_subscription AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.ensure_subscription();

-- Backfill subscriptions for existing users
INSERT INTO public.subscriptions (user_id)
SELECT u.id FROM auth.users u
LEFT JOIN public.subscriptions s ON s.user_id = u.id
WHERE s.id IS NULL
ON CONFLICT (user_id) DO NOTHING;
