import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Database } from './database.types';

const SUPABASE_URL = 'https://kdbwobsjulyhvfeqpvqr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_oSt2FCa_Mda0A1VbB1frCg_4riDbYSU';

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
