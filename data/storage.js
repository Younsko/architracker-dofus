import { supabase } from './supabase.js';

// Storage utility for localStorage persistence

const STORAGE_KEY = 'dofus_archimonstres_owned';

export function filterOwnedIds(ids, validIds) {
    const normalized = [...(ids || [])]
        .map(id => Number(id))
        .filter(id => Number.isFinite(id));
    return new Set(validIds ? normalized.filter(id => validIds.has(id)) : normalized);
}

function sameSets(a, b) {
    if (a.size !== b.size) return false;
    for (const value of a) {
        if (!b.has(value)) return false;
    }
    return true;
}

export function getOwnedIds(validIds) {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? filterOwnedIds(JSON.parse(data), validIds) : new Set();
    } catch {
        return new Set();
    }
}

export function saveOwnedIds(ids, validIds) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...filterOwnedIds(ids, validIds)]));
    } catch (e) {
        console.error('Failed to save to localStorage:', e);
    }
}

export function toggleOwned(id, validIds) {
    const owned = getOwnedIds(validIds);
    if (owned.has(id)) {
        owned.delete(id);
    } else {
        owned.add(id);
    }
    saveOwnedIds(owned, validIds);
    return owned;
}

export function resetAll() {
    localStorage.removeItem(STORAGE_KEY);
    return new Set();
}

export function isOwned(id, validIds) {
    return getOwnedIds(validIds).has(id);
}

// JSON Export/Import
export function exportToJson(ids) {
    const idsToExport = ids ? [...filterOwnedIds(ids)] : [...getOwnedIds()];
    const data = JSON.stringify(idsToExport);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `architracker_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

export function importFromJson(jsonString, validIds) {
    try {
        const ids = JSON.parse(jsonString);
        if (!Array.isArray(ids)) throw new Error('Invalid format');
        const current = getOwnedIds(validIds);
        ids.forEach(id => current.add(Number(id)));
        const filtered = filterOwnedIds(current, validIds);
        saveOwnedIds(filtered, validIds);
        return filtered;
    } catch (e) {
        console.error('Failed to import JSON:', e);
        throw e;
    }
}

// Cloud Sync
export async function syncWithCloud(user, validIds) {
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

    const cloudIds = filterOwnedIds(data?.owned_ids || [], validIds);
    const localIds = [...getOwnedIds(validIds)];

    // Merge: Union of cloud and local
    const merged = filterOwnedIds([...cloudIds, ...localIds], validIds);

    // Update local
    saveOwnedIds(merged, validIds);

    // Update cloud if different, including cleanup of obsolete Ocre 2.x ids.
    if (!sameSets(merged, cloudIds)) {
        const payload = {
            owned_ids: [...merged],
            updated_at: new Date()
        };

        if (data) {
            await supabase
                .from('profiles')
                .update(payload)
                .eq('id', user.id);
        } else {
            await supabase
                .from('profiles')
                .insert({
                    id: user.id,
                    ...payload,
                    display_name: user.email?.split('@')[0] || 'Joueur'
                });
        }
    }

    return merged;
}

export async function pushToCloud(user, ids, validIds) {
    if (!user) return;
    const filtered = filterOwnedIds(ids, validIds);
    await supabase
        .from('profiles')
        .update({
            owned_ids: [...filtered],
            updated_at: new Date()
        })
        .eq('id', user.id);
}
