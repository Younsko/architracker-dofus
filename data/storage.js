import { supabase } from './supabase.js';

const LEGACY_STORAGE_KEY = 'dofus_archimonstres_owned';
const MISSIONS_KEY = 'architracker_missions_v1';
const ACTIVE_MISSION_KEY = 'architracker_active_mission_id';

export function filterOwnedIds(ids, validIds) {
    const normalized = [...(ids || [])]
        .map(id => Number(id))
        .filter(id => Number.isFinite(id));
    return new Set(validIds ? normalized.filter(id => validIds.has(id)) : normalized);
}

function toOwnedArray(ids, validIds) {
    return [...filterOwnedIds(ids, validIds)];
}

function makeMission(values = {}, validIds) {
    return {
        id: values.id || crypto.randomUUID(),
        name: String(values.name || 'Ocre principale').trim().slice(0, 40) || 'Ocre principale',
        server: String(values.server || '').trim(),
        owned_ids: toOwnedArray(values.owned_ids || [], validIds),
        updated_at: values.updated_at || new Date().toISOString()
    };
}

function readJson(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
}

function saveLocalMissions(missions, activeMissionId) {
    localStorage.setItem(MISSIONS_KEY, JSON.stringify(missions));
    if (activeMissionId) localStorage.setItem(ACTIVE_MISSION_KEY, activeMissionId);
}

function getLegacyOwned(validIds) {
    return filterOwnedIds(readJson(LEGACY_STORAGE_KEY, []), validIds);
}

export function getLocalMissions(validIds) {
    const stored = readJson(MISSIONS_KEY, null);
    if (Array.isArray(stored) && stored.length) {
        const missions = stored.map(mission => makeMission(mission, validIds));
        saveLocalMissions(missions, getActiveMissionId(missions));
        return missions;
    }

    const legacyOwned = getLegacyOwned(validIds);
    const mission = makeMission({
        name: 'Ocre principale',
        server: localStorage.getItem('dofus_server') || '',
        owned_ids: [...legacyOwned]
    }, validIds);
    saveLocalMissions([mission], mission.id);
    return [mission];
}

export function getActiveMissionId(missions = null) {
    const list = missions || getLocalMissions();
    const storedId = localStorage.getItem(ACTIVE_MISSION_KEY);
    return list.some(mission => mission.id === storedId) ? storedId : list[0]?.id;
}

export function getActiveMission(validIds) {
    const missions = getLocalMissions(validIds);
    const activeMissionId = getActiveMissionId(missions);
    return missions.find(mission => mission.id === activeMissionId) || missions[0];
}

export function selectMission(id, validIds) {
    const missions = getLocalMissions(validIds);
    const mission = missions.find(item => item.id === id) || missions[0];
    saveLocalMissions(missions, mission.id);
    return mission;
}

export async function createMission(name, server, validIds, user = null) {
    const missions = getLocalMissions(validIds);
    const mission = makeMission({ name, server, owned_ids: [] }, validIds);
    const next = [...missions, mission];
    saveLocalMissions(next, mission.id);
    await saveMissionToCloud(user, mission, validIds);
    return mission;
}

export async function updateMissionDetails(id, values, validIds, user = null) {
    const missions = getLocalMissions(validIds);
    const activeId = id || getActiveMissionId(missions);
    let updated = null;
    const next = missions.map(mission => {
        if (mission.id !== activeId) return mission;
        updated = makeMission({
            ...mission,
            name: values.name ?? mission.name,
            server: values.server ?? mission.server,
            owned_ids: mission.owned_ids,
            updated_at: new Date().toISOString()
        }, validIds);
        return updated;
    });

    if (!updated) return null;
    saveLocalMissions(next, updated.id);
    await saveMissionToCloud(user, updated, validIds);
    return updated;
}

export async function deleteMission(id, validIds, user = null) {
    const missions = getLocalMissions(validIds);
    if (missions.length <= 1) return missions[0];

    const next = missions.filter(mission => mission.id !== id);
    const activeId = getActiveMissionId(missions) === id ? next[0].id : getActiveMissionId(missions);
    saveLocalMissions(next, activeId);

    if (user) {
        await supabase.from('missions').delete().eq('id', id).eq('user_id', user.id);
    }

    return next.find(mission => mission.id === activeId) || next[0];
}

export function getOwnedIds(validIds) {
    return filterOwnedIds(getActiveMission(validIds)?.owned_ids || [], validIds);
}

export function saveOwnedIds(ids, validIds) {
    const missions = getLocalMissions(validIds);
    const activeMissionId = getActiveMissionId(missions);
    const filtered = toOwnedArray(ids, validIds);
    const next = missions.map(mission => mission.id === activeMissionId
        ? { ...mission, owned_ids: filtered, updated_at: new Date().toISOString() }
        : mission);
    saveLocalMissions(next, activeMissionId);
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(filtered));
    return new Set(filtered);
}

export function toggleOwned(id, validIds) {
    const owned = getOwnedIds(validIds);
    if (owned.has(id)) owned.delete(id);
    else owned.add(id);
    return saveOwnedIds(owned, validIds);
}

export function resetAll(validIds) {
    return saveOwnedIds([], validIds);
}

export function isOwned(id, validIds) {
    return getOwnedIds(validIds).has(id);
}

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
        return saveOwnedIds(current, validIds);
    } catch (e) {
        console.error('Failed to import JSON:', e);
        throw e;
    }
}

function isMissingMissionsTable(error) {
    const message = `${error?.code || ''} ${error?.message || ''}`;
    return message.includes('42P01') || message.toLowerCase().includes('missions');
}

async function fetchLegacyProfile(user, validIds) {
    const { data, error } = await supabase
        .from('profiles')
        .select('owned_ids, display_name, server')
        .eq('id', user.id)
        .single();

    if (error && error.code !== 'PGRST116') {
        console.error('Error pulling from cloud:', error);
        return null;
    }

    return data
        ? makeMission({
            name: data.display_name ? `Ocre ${data.display_name}` : 'Ocre principale',
            server: data.server || '',
            owned_ids: data.owned_ids || []
        }, validIds)
        : null;
}

async function saveActiveMissionToLegacyProfile(user, mission, validIds) {
    if (!user || !mission) return;
    const payload = {
        owned_ids: toOwnedArray(mission.owned_ids, validIds),
        server: mission.server || null,
        updated_at: new Date()
    };

    const { error } = await supabase
        .from('profiles')
        .upsert({
            id: user.id,
            ...payload
        });

    if (error) console.error('Error updating profile progress:', error);
}

export async function saveMissionToCloud(user, mission, validIds) {
    if (!user || !mission) return;

    const payload = {
        id: mission.id,
        user_id: user.id,
        name: mission.name,
        server: mission.server || null,
        owned_ids: toOwnedArray(mission.owned_ids, validIds),
        updated_at: new Date()
    };

    const { error } = await supabase.from('missions').upsert(payload);
    if (error) {
        if (!isMissingMissionsTable(error)) console.error('Error saving mission:', error);
        await saveActiveMissionToLegacyProfile(user, mission, validIds);
        return;
    }

    await saveActiveMissionToLegacyProfile(user, mission, validIds);
}

export async function syncWithCloud(user, validIds) {
    const localMissions = getLocalMissions(validIds);
    if (!user) {
        const activeMission = getActiveMission(validIds);
        return {
            missions: localMissions,
            activeMissionId: activeMission.id,
            owned: filterOwnedIds(activeMission.owned_ids, validIds)
        };
    }

    const { data, error } = await supabase
        .from('missions')
        .select('id, name, server, owned_ids, updated_at')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

    if (error) {
        if (!isMissingMissionsTable(error)) console.error('Error pulling missions:', error);
        const legacyMission = await fetchLegacyProfile(user, validIds);
        const hasLocalProgress = localMissions.some(mission => mission.owned_ids.length > 0);
        const missions = hasLocalProgress || !legacyMission ? localMissions : [legacyMission];
        const active = missions.find(mission => mission.id === getActiveMissionId(missions)) || missions[0];
        saveLocalMissions(missions, active.id);
        await saveActiveMissionToLegacyProfile(user, active, validIds);
        return {
            missions,
            activeMissionId: active.id,
            owned: filterOwnedIds(active.owned_ids, validIds)
        };
    }

    let missions = (data || []).map(mission => makeMission(mission, validIds));

    if (!missions.length) {
        const legacyMission = await fetchLegacyProfile(user, validIds);
        missions = legacyMission ? [legacyMission] : localMissions;
        for (const mission of missions) {
            await saveMissionToCloud(user, mission, validIds);
        }
    } else {
        const cloudIds = new Set(missions.map(mission => mission.id));
        const localOnly = localMissions.filter(mission => !cloudIds.has(mission.id) && mission.owned_ids.length > 0);
        missions = [...missions, ...localOnly];
        for (const mission of localOnly) {
            await saveMissionToCloud(user, mission, validIds);
        }
    }

    const activeMissionId = getActiveMissionId(missions);
    const activeMission = missions.find(mission => mission.id === activeMissionId) || missions[0];
    saveLocalMissions(missions, activeMission.id);

    return {
        missions,
        activeMissionId: activeMission.id,
        owned: filterOwnedIds(activeMission.owned_ids, validIds)
    };
}

export async function pushToCloud(user, ids, validIds) {
    const missions = getLocalMissions(validIds);
    const activeMissionId = getActiveMissionId(missions);
    const activeMission = missions.find(mission => mission.id === activeMissionId);
    if (!activeMission) return;
    await saveMissionToCloud(user, { ...activeMission, owned_ids: [...filterOwnedIds(ids, validIds)] }, validIds);
}
