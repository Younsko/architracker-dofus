import { supabase } from '../data/supabase.js';
import { renderContactChip } from '../data/contact.js';
import { renderServerBadge } from '../data/serverMeta.js';

const ADMIN_EMAILS = ['hbib6927@gmail.com'];

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDate(value) {
    if (!value) return 'Jamais';
    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(new Date(value));
}

function isMissingColumn(error) {
    const message = `${error?.code || ''} ${error?.message || ''}`;
    return message.includes('42703') || message.toLowerCase().includes('column');
}

function isTradeExpired(trade) {
    return trade.expires_at ? new Date(trade.expires_at).getTime() < Date.now() : false;
}

export function isAdminUser(user) {
    return ADMIN_EMAILS.includes((user?.email || '').toLowerCase());
}

export function setupAdminComponent(state, elements, allMonsters) {
    const { adminStats, adminServerStats, adminRecentTrades, adminProfiles, btnRefreshAdmin } = elements;
    const validMonsterIds = new Set(allMonsters.map(monster => monster.id));

    function countValidOwned(ids) {
        return Array.isArray(ids)
            ? ids.map(id => Number(id)).filter(id => validMonsterIds.has(id)).length
            : 0;
    }

    function renderError(message) {
        adminStats.innerHTML = `<div class="admin-card admin-card--wide">${escapeHtml(message)}</div>`;
        adminServerStats.innerHTML = '';
        adminRecentTrades.innerHTML = '';
        adminProfiles.innerHTML = '';
    }

    async function fetchTrades() {
        const { data, error } = await supabase
            .from('trades')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    }

    async function fetchProfiles() {
        let { data, error } = await supabase
            .from('profiles')
            .select('id, updated_at, owned_ids, display_name, server, contact, contact_type, avatar, bio, is_public')
            .order('updated_at', { ascending: false });
        if (error && isMissingColumn(error)) {
            const result = await supabase
                .from('profiles')
                .select('id, updated_at, owned_ids, display_name, server, contact, avatar, bio, is_public')
                .order('updated_at', { ascending: false });
            data = result.data;
            error = result.error;
        }
        if (error) throw error;
        return data || [];
    }

    function renderStats(trades, profiles) {
        const activeProfiles = profiles.filter(p => countValidOwned(p.owned_ids) > 0).length;
        const activeTrades = trades.filter(trade => !isTradeExpired(trade));
        const haveCount = activeTrades.filter(t => t.offer_type === 'have').length;
        const wantCount = activeTrades.filter(t => t.offer_type === 'want').length;

        adminStats.innerHTML = `
            <div class="admin-card"><span>Profils</span><strong>${profiles.length}</strong></div>
            <div class="admin-card"><span>Actifs</span><strong>${activeProfiles}</strong></div>
            <div class="admin-card"><span>Offres actives</span><strong>${activeTrades.length}</strong></div>
            <div class="admin-card"><span>Dispo / Want</span><strong>${haveCount} / ${wantCount}</strong></div>
        `;
    }

    function renderServerStats(trades) {
        const byServer = trades.filter(trade => !isTradeExpired(trade)).reduce((acc, trade) => {
            acc[trade.server] = (acc[trade.server] || 0) + 1;
            return acc;
        }, {});
        const rows = Object.entries(byServer).sort((a, b) => b[1] - a[1]);

        adminServerStats.innerHTML = rows.length
            ? rows.map(([server, count]) => `
                <div class="admin-row admin-row--server">
                    ${renderServerBadge(server, { compact: true })}
                    <span>${count} offre${count > 1 ? 's' : ''}</span>
                </div>
            `).join('')
            : '<p class="empty-msg">Aucune offre</p>';
    }

    function renderRecentTrades(trades) {
        adminRecentTrades.innerHTML = trades.filter(trade => !isTradeExpired(trade)).slice(0, 10).map(trade => {
            const monster = allMonsters.find(m => m.id === Number(trade.monster_id));
            const typeLabel = trade.offer_type === 'have' ? 'DISPO' : 'WANT';
            const typeClass = trade.offer_type === 'have' ? 'trade-label--have' : 'trade-label--want';
            return `
                <div class="admin-trade">
                    ${monster?.img
                        ? `<img src="${monster.img}" alt="${escapeHtml(monster.name)}" width="44" height="44" loading="lazy" decoding="async">`
                        : '<div class="trade-item__placeholder"></div>'}
                    <div class="admin-trade__main">
                        <strong>${escapeHtml(monster?.name || 'Inconnu')}</strong>
                        <div>
                            ${renderServerBadge(trade.server, { compact: true })}
                            <span class="trade-label ${typeClass}">${typeLabel}</span>
                        </div>
                    </div>
                    <div class="admin-trade__side">
                        ${renderContactChip(trade.contact || '', { compact: true, type: trade.contact_type || '' })}
                        <small>${formatDate(trade.updated_at || trade.created_at)}</small>
                    </div>
                </div>
            `;
        }).join('') || '<p class="empty-msg">Aucune offre</p>';
    }

    function renderProfiles(profiles) {
        adminProfiles.innerHTML = profiles.length
            ? profiles.map(profile => {
                const ownedCount = countValidOwned(profile.owned_ids);
                const name = profile.display_name || `Joueur ${String(profile.id).slice(0, 8)}`;
                return `
                    <div class="admin-row admin-row--profile">
                        <span class="admin-player">
                            <span>
                                <strong>${escapeHtml(name)}</strong>
                                ${renderContactChip(profile.contact || '', { compact: true, type: profile.contact_type || '' })}
                            </span>
                        </span>
                        <span>${profile.server ? renderServerBadge(profile.server, { compact: true }) : '<small>Aucun serveur</small>'}</span>
                        <strong>${ownedCount}/${allMonsters.length}</strong>
                        <small>${formatDate(profile.updated_at)}</small>
                    </div>
                `;
            }).join('')
            : '<p class="empty-msg">Aucun profil</p>';
    }

    async function renderAdmin() {
        if (!isAdminUser(state.user)) {
            renderError('Connectez-vous avec le compte admin pour voir ce dashboard.');
            return;
        }

        adminStats.innerHTML = '<div class="admin-card admin-card--wide">Chargement...</div>';

        try {
            const [trades, profiles] = await Promise.all([fetchTrades(), fetchProfiles()]);
            renderStats(trades, profiles);
            renderServerStats(trades);
            renderRecentTrades(trades);
            renderProfiles(profiles);
        } catch (error) {
            renderError(`Impossible de charger les donnees admin : ${error.message}`);
        }
    }

    btnRefreshAdmin?.addEventListener('click', renderAdmin);

    return { renderAdmin };
}
