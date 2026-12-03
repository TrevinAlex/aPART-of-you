import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '$app/env/public';

export const isLive = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const supabase = isLive ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;