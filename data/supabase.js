import { createClient } from '@supabase/supabase-js';

// Supabase configuration
// Credentials provided by USER
const supabaseUrl = 'https://tpgoxvimrqlheoeudarh.supabase.co';
const supabaseKey = 'sb_publishable_lGodkuj5mC5igpy44HYk-w_6qjZNK6E';

export const supabase = createClient(supabaseUrl, supabaseKey);
