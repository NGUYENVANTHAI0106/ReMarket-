import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL
  || Constants.expoConfig?.extra?.supabaseUrl;
const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  || Constants.expoConfig?.extra?.supabaseAnonKey;

export const isSupabaseConfigured = Boolean(
  typeof supabaseUrl === 'string'
  && supabaseUrl.startsWith('http')
  && typeof supabaseAnonKey === 'string'
  && supabaseAnonKey.length > 0
  && !supabaseAnonKey.includes('YOUR_')
);

export const supabaseConfigurationError =
  'Chưa cấu hình Supabase. Thêm EXPO_PUBLIC_SUPABASE_URL và EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.';

export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl as string : 'http://127.0.0.1:54321',
  isSupabaseConfigured ? supabaseAnonKey as string : 'remarket-not-configured',
);
