import { supabase } from './supabase.js';

export const DEFAULT_PROFILE = {
  display_name: '',
  server: '',
  contact: '',
  bio: '',
  avatar: 'dofus-ocre',
  is_public: true
};

export async function getProfile(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, updated_at, owned_ids, display_name, server, contact, bio, avatar, is_public')
    .eq('id', userId)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

export async function saveProfile(user, values) {
  if (!user) return null;
  const displayName = String(values.display_name || '').trim() || user.email?.split('@')[0] || 'Joueur';
  const payload = {
    id: user.id,
    display_name: displayName.slice(0, 32),
    server: String(values.server || '').trim() || null,
    contact: String(values.contact || '').trim().slice(0, 64),
    bio: String(values.bio || '').trim().slice(0, 180),
    avatar: values.avatar || 'dofus-ocre',
    is_public: values.is_public !== false,
    updated_at: new Date()
  };

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload)
    .select('id, updated_at, owned_ids, display_name, server, contact, bio, avatar, is_public')
    .single();

  if (error) throw error;
  return data;
}

export async function getPublicProfiles(server) {
  let query = supabase
    .from('profile_cards')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(24);

  if (server) query = query.eq('server', server);

  const { data, error } = await query;
  if (error) return [];
  return data || [];
}
