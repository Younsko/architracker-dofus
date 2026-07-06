import { supabase } from './supabase.js';

export const DEFAULT_PROFILE = {
  display_name: '',
  server: '',
  contact: '',
  contact_type: 'discord',
  contacts: [],
  bio: '',
  avatar: 'dofus-ocre',
  is_public: false
};

function isMissingColumn(error) {
  const message = `${error?.code || ''} ${error?.message || ''}`;
  return message.includes('42703') || message.toLowerCase().includes('column');
}

export async function getProfile(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, updated_at, owned_ids, display_name, server, contact, contact_type, contacts, bio, avatar, is_public')
    .eq('id', userId)
    .single();

  if (error && isMissingColumn(error)) {
    const { data: fallbackData, error: fallbackError } = await supabase
      .from('profiles')
      .select('id, updated_at, owned_ids, display_name, server, contact, bio, avatar, is_public')
      .eq('id', userId)
      .single();

    if (fallbackError && fallbackError.code !== 'PGRST116') throw fallbackError;
    return fallbackData ? { ...fallbackData, contact_type: 'discord', contacts: [] } : null;
  }

  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

export async function saveProfile(user, values) {
  if (!user) return null;
  const displayName = String(values.display_name || '').trim() || 'Joueur';
  const contacts = Array.isArray(values.contacts)
    ? values.contacts
      .map(contact => ({
        type: ['discord', 'game', 'mail', 'other'].includes(contact.type) ? contact.type : 'discord',
        value: String(contact.value || '').trim().slice(0, 64)
      }))
      .filter(contact => contact.value)
      .slice(0, 4)
    : [];
  const primaryContact = contacts[0] || {
    type: ['discord', 'game', 'mail', 'other'].includes(values.contact_type) ? values.contact_type : 'discord',
    value: String(values.contact || '').trim().slice(0, 64)
  };
  const payload = {
    id: user.id,
    display_name: displayName.slice(0, 32),
    server: String(values.server || '').trim() || null,
    contact: primaryContact.value,
    contact_type: primaryContact.type,
    contacts,
    bio: String(values.bio || '').trim().slice(0, 180),
    avatar: values.avatar || 'dofus-ocre',
    is_public: false,
    updated_at: new Date()
  };

  let { data, error } = await supabase
    .from('profiles')
    .upsert(payload)
    .select('id, updated_at, owned_ids, display_name, server, contact, contact_type, contacts, bio, avatar, is_public')
    .single();

  if (error && isMissingColumn(error)) {
    const { contact_type, contacts, ...fallbackPayload } = payload;
    const result = await supabase
      .from('profiles')
      .upsert(fallbackPayload)
      .select('id, updated_at, owned_ids, display_name, server, contact, bio, avatar, is_public')
      .single();
    data = result.data ? { ...result.data, contact_type, contacts } : result.data;
    error = result.error;
  }

  if (error) throw error;
  return data;
}

export async function getPublicProfiles(server) {
  return [];
}
