import { supabase } from './supabase.js';

// Storage utility for localStorage persistence

const STORAGE_KEY = 'dofus_archimonstres_owned';

export function getOwnedIds() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? new Set(JSON.parse(data)) : new Set();
    } catch {
        return new Set();
    }
}

export function saveOwnedIds(ids) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
    } catch (e) {
        console.error('Failed to save to localStorage:', e);
    }
}

export function toggleOwned(id) {
    const owned = getOwnedIds();
    if (owned.has(id)) {
        owned.delete(id);
    } else {
        owned.add(id);
    }
    saveOwnedIds(owned);
    return owned;
}

export function resetAll() {
    localStorage.removeItem(STORAGE_KEY);
    return new Set();
}

export function isOwned(id) {
    return getOwnedIds().has(id);
}

// JSON Export/Import
export function exportToJson() {
    const ids = [...getOwnedIds()];
    const data = JSON.stringify(ids);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `architracker_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

export function importFromJson(jsonString) {
    try {
        const ids = JSON.parse(jsonString);
        if (!Array.isArray(ids)) throw new Error('Invalid format');
        const current = getOwnedIds();
        ids.forEach(id => current.add(Number(id)));
        saveOwnedIds(current);
        return current;
    } catch (e) {
        console.error('Failed to import JSON:', e);
        throw e;
    }
}

// Cloud Sync
export async function syncWithCloud(user) {
    if (!user) return;

    const { data, error } = await supabase
        .from('profiles')
        .select('owned_ids, display_name')
        .eq('id', user.id)
        .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows found"
        console.error('Error pulling from cloud:', error);
        return;
    }

    const cloudIds = data?.owned_ids || [];
    const localIds = [...getOwnedIds()];

    // Merge: Union of cloud and local
    const merged = new Set([...cloudIds, ...localIds]);

    // Update local
    saveOwnedIds(merged);

    // Update cloud if different
    if (merged.size > cloudIds.length) {
        await supabase
            .from('profiles')
            .upsert({
                id: user.id,
                owned_ids: [...merged],
                display_name: data?.display_name || user.email?.split('@')[0] || 'Joueur',
                updated_at: new Date()
            });
    }

    return merged;
}

export async function pushToCloud(user, ids) {
    if (!user) return;
    await supabase
        .from('profiles')
        .upsert({
            id: user.id,
            owned_ids: [...ids],
            updated_at: new Date()
        });
}
