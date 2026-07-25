import { supabase } from './supabase.js';

export function formatKamas(value) {
    const amount = Math.round(Number(value || 0));
    if (!amount) return 'Prix inconnu';
    return `${new Intl.NumberFormat('fr-FR').format(amount)} k`;
}

export function isMissingPriceTable(error) {
    const message = `${error?.code || ''} ${error?.message || ''}`.toLowerCase();
    return message.includes('42p01') || message.includes('monster_price_estimates');
}

export async function fetchMonsterPriceEstimates(limit = 800) {
    const { data, error } = await supabase
        .from('monster_price_estimates')
        .select('id, user_id, monster_id, server, price_kamas, note, author_name, created_at')
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) throw error;
    return data || [];
}

export async function createMonsterPriceEstimate(payload) {
    const { data, error } = await supabase
        .from('monster_price_estimates')
        .insert({
            user_id: payload.userId,
            monster_id: Number(payload.monsterId),
            server: payload.server || null,
            price_kamas: Number(payload.priceKamas),
            note: payload.note || null,
            author_name: payload.authorName || 'Joueur'
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function deleteMonsterPriceEstimate(priceId, userId) {
    const { error } = await supabase
        .from('monster_price_estimates')
        .delete()
        .eq('id', priceId)
        .eq('user_id', userId);

    if (error) throw error;
}

export function buildPriceStats(estimates = [], options = {}) {
    const server = options.server || '';
    const byMonster = new Map();

    for (const estimate of estimates) {
        if (server && estimate.server && estimate.server !== server) continue;
        const monsterId = Number(estimate.monster_id);
        const current = byMonster.get(monsterId) || {
            monsterId,
            count: 0,
            sum: 0,
            min: Number.POSITIVE_INFINITY,
            max: 0,
            latest: null
        };
        const price = Number(estimate.price_kamas || 0);
        if (!price) continue;
        current.count += 1;
        current.sum += price;
        current.min = Math.min(current.min, price);
        current.max = Math.max(current.max, price);
        if (!current.latest || new Date(estimate.created_at) > new Date(current.latest.created_at)) {
            current.latest = estimate;
        }
        byMonster.set(monsterId, current);
    }

    for (const stat of byMonster.values()) {
        stat.avg = Math.round(stat.sum / stat.count);
        if (!Number.isFinite(stat.min)) stat.min = 0;
    }

    return byMonster;
}
