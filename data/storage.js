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
