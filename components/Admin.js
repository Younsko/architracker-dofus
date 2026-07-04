import { supabase } from '../data/supabase.js';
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

export function isAdminUser(user) {
    return ADMIN_EMAILS.includes((user?.email || '').toLowerCase());
}

export function setupAdminComponent(state, elements, allMonsters) {
    const { adminStats, adminServerStats, adminRecentTrades, adminProfiles, btnRefreshAdmin } = elements;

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
        const { data, error } = await supabase
            .from('profiles')
            .select('id, updated_at, owned_ids, display_name, server, contact, avatar, bio, is_public')
            .order('updated_at', { ascending: false });
        if (error) throw error;
        return data || [];
    }

    function renderStats(trades, profiles) {
        const activeProfiles = profiles.filter(p => Array.isArray(p.owned_ids) && p.owned_ids.length > 0).length;
        const haveCount = trades.filter(t => t.offer_type === 'have').length;
        const wantCount = trades.filter(t => t.offer_type === 'want').length;

        adminStats.innerHTML = `
            <div class="admin-card"><span>Profils</span><strong>${profiles.length}</strong></div>
            <div class="admin-card"><span>Actifs</span><strong>${activeProfiles}</strong></div>
            <div class="admin-card"><span>Offres</span><strong>${trades.length}</strong></div>
            <div class="admin-card"><span>Dispo / Want</span><strong>${haveCount} / ${wantCount}</strong></div>
        `;
    }

    function renderServerStats(trades) {
        const byServer = trades.reduce((acc, trade) => {
            acc[trade.server] = (acc[trade.server] || 0) + 1;
            return acc;
        }, {});
        const rows = Object.entries(byServer).sort((a, b) => b[1] - a[1]);

        adminServerStats.innerHTML = rows.length
            ? rows.map(([server, count]) => `
                <div class="admin-row">
                    <span>${renderServerBadge(server, { compact: true })}</span>
                    <strong>${count}</strong>
                </div>
            `).join('')
            : '<p class="empty-msg">Aucune offre</p>';
    }

    function renderRecentTrades(trades) {
        adminRecentTrades.innerHTML = trades.slice(0, 10).map(trade => {
            const monster = allMonsters.find(m => m.id === Number(trade.monster_id));
            return `
                <div class="admin-row admin-row--stacked">
                    <strong>${escapeHtml(monster?.name || 'Inconnu')}</strong>
                    <span>${escapeHtml(trade.server)} · ${trade.offer_type === 'have' ? 'DISPO' : 'WANT'} · ${formatDate(trade.created_at)}</span>
                    <small>${escapeHtml(trade.contact || '')}</small>
                </div>
            `;
        }).join('') || '<p class="empty-msg">Aucune offre</p>';
    }

    function renderProfiles(profiles) {
        adminProfiles.innerHTML = profiles.length
            ? profiles.map(profile => {
                const ownedCount = Array.isArray(profile.owned_ids) ? profile.owned_ids.length : 0;
                const name = profile.display_name || `Joueur ${String(profile.id).slice(0, 8)}`;
                return `
                    <div class="admin-row admin-row--profile">
                        <span class="admin-player">
                            <span class="avatar-token avatar-token--${escapeHtml(profile.avatar || 'dofus-ocre')}">${escapeHtml(String(name).slice(0, 2).toUpperCase())}</span>
                            <span>
                                <strong>${escapeHtml(name)}</strong>
                                <small>${escapeHtml(profile.contact || 'Contact non renseigné')}</small>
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
            renderError(`Impossible de charger les données admin : ${error.message}`);
        }
    }

    btnRefreshAdmin?.addEventListener('click', renderAdmin);

    return { renderAdmin };
}
