import { supabase } from '../data/supabase.js';
import { renderServerBadge } from '../data/serverMeta.js';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatTradeDate(value) {
    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    }).format(new Date(value));
}

function formatType(type) {
    return type === 'have'
        ? { label: 'Disponible', className: 'trade-label--have' }
        : { label: 'Recherche', className: 'trade-label--want' };
}

function avatarInitials(name) {
    return String(name || 'JR').slice(0, 2).toUpperCase();
}

export function setupExchangeComponent(state, elements, allMonsters) {
    const {
        exchangeView, myOffersEl, globalOffersEl, serverSelect,
        tradeModal, tradeForm, tradeClose, tradeMonsterSelect, btnAddOffer,
        exchangeSearch, exchangeTypeFilter, exchangeSort
    } = elements;

    const filters = {
        search: '',
        type: 'all',
        sort: 'recent'
    };

    function getMonster(monsterId) {
        return allMonsters.find(m => m.id === Number(monsterId));
    }

    if (tradeMonsterSelect) {
        tradeMonsterSelect.innerHTML = [...allMonsters]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(m => `<option value="${m.id}">${escapeHtml(m.name)} (${m.type.toUpperCase()})</option>`)
            .join('');
    }

    async function fetchTrades() {
        if (!state.server) return [];
        const { data, error } = await supabase
            .from('trades')
            .select('*')
            .eq('server', state.server)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching trades:', error);
            return [];
        }
        return data || [];
    }

    async function fetchTradeProfiles(trades) {
        const ids = [...new Set(trades.map(trade => trade.user_id).filter(Boolean))];
        if (!ids.length) return new Map();

        const { data, error } = await supabase
            .from('profile_cards')
            .select('id, display_name, server, contact, avatar, owned_count, updated_at')
            .in('id', ids);

        if (error) return new Map();
        return new Map((data || []).map(profile => [profile.id, profile]));
    }

    async function createTrade(monsterId, type, contact) {
        if (!state.user || !state.server) return;

        const { error } = await supabase.from('trades').insert({
            user_id: state.user.id,
            server: state.server,
            monster_id: monsterId,
            offer_type: type,
            contact
        });

        if (error) {
            alert('Erreur lors de la publication : ' + error.message);
        } else {
            tradeForm?.reset();
            tradeModal.classList.remove('active');
            renderExchange();
        }
    }

    async function deleteTrade(tradeId) {
        if (!confirm('Supprimer cette offre ?')) return;

        const { error } = await supabase
            .from('trades')
            .delete()
            .eq('id', tradeId)
            .eq('user_id', state.user.id);

        if (error) {
            alert('Erreur lors de la suppression : ' + error.message);
        } else {
            renderExchange();
        }
    }

    function filterTrades(trades) {
        const query = filters.search.trim().toLowerCase();
        const filtered = trades.filter(trade => {
            const monster = getMonster(trade.monster_id);
            if (filters.type !== 'all' && trade.offer_type !== filters.type) return false;
            if (!query) return true;
            return [
                monster?.name,
                monster?.type,
                trade.contact,
                trade.server
            ].some(value => String(value || '').toLowerCase().includes(query));
        });

        return filtered.sort((a, b) => {
            if (filters.sort === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
            if (filters.sort === 'monster') {
                return (getMonster(a.monster_id)?.name || '').localeCompare(getMonster(b.monster_id)?.name || '');
            }
            return new Date(b.created_at) - new Date(a.created_at);
        });
    }

    function renderTradeRow(trade, isOwner, profileMap) {
        const monster = getMonster(trade.monster_id);
        const profile = profileMap.get(trade.user_id);
        const playerName = profile?.display_name || trade.contact || 'Joueur';
        const playerContact = trade.contact || profile?.contact || 'Pas de contact';
        const type = formatType(trade.offer_type);

        return `
            <tr class="trade-row">
                <td class="trade-cell trade-cell--server" data-label="Serveur">
                    ${renderServerBadge(trade.server, { compact: true })}
                </td>
                <td class="trade-cell trade-cell--player" data-label="Joueur">
                    <span class="trade-person">
                        <span class="mini-avatar avatar-token--${escapeHtml(profile?.avatar || 'merchant')}">${escapeHtml(avatarInitials(playerName))}</span>
                        <span>
                            <strong>${escapeHtml(playerName)}</strong>
                            <small>${profile?.owned_count ?? '-'} captures</small>
                        </span>
                    </span>
                </td>
                <td class="trade-cell trade-cell--monster" data-label="Monstre">
                    <span class="trade-monster">
                        ${monster?.img
                            ? `<img src="${monster.img}" alt="${escapeHtml(monster.name)}" width="48" height="48" loading="lazy" decoding="async">`
                            : '<span class="trade-item__placeholder"></span>'}
                        <span>
                            <strong>${escapeHtml(monster?.name || 'Inconnu')}</strong>
                            <small>${escapeHtml(monster?.type || 'type inconnu')}</small>
                        </span>
                    </span>
                </td>
                <td class="trade-cell trade-cell--type" data-label="Type">
                    <span class="trade-label ${type.className}">${type.label}</span>
                </td>
                <td class="trade-cell trade-cell--contact" data-label="Contact">
                    ${escapeHtml(playerContact)}
                </td>
                <td class="trade-cell trade-cell--activity" data-label="Activité">
                    ${formatTradeDate(trade.created_at)}
                </td>
                <td class="trade-cell trade-cell--actions" data-label="Actions">
                    ${isOwner ? `<button class="btn-delete" data-id="${trade.id}" title="Supprimer">×</button>` : '<span class="trade-muted">-</span>'}
                </td>
            </tr>
        `;
    }

    function renderTradeTable(trades, isOwner, profileMap) {
        if (!trades.length) {
            return `<p class="empty-msg">${isOwner ? 'Aucune offre postée' : 'Aucune offre sur ce serveur'}</p>`;
        }

        return `
            <div class="trade-table-shell">
                <table class="trade-table">
                    <thead>
                        <tr>
                            <th>Serveur</th>
                            <th>Joueur</th>
                            <th>Monstre</th>
                            <th>Type</th>
                            <th>Contact</th>
                            <th>Activité</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${trades.map(trade => renderTradeRow(trade, isOwner, profileMap)).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    async function renderExchange() {
        if (!exchangeView) return;

        if (!state.server) {
            myOffersEl.innerHTML = '<p class="empty-msg">Sélectionnez un serveur pour voir les échanges</p>';
            globalOffersEl.innerHTML = '<p class="empty-msg">Sélectionnez un serveur pour voir les échanges</p>';
            return;
        }

        const trades = await fetchTrades();
        const profileMap = await fetchTradeProfiles(trades);
        const userId = state.user?.id;

        if (state.user) {
            const myTrades = filterTrades(trades.filter(t => t.user_id === userId));
            myOffersEl.innerHTML = renderTradeTable(myTrades, true, profileMap);

            myOffersEl.querySelectorAll('.btn-delete').forEach(btn => {
                btn.addEventListener('click', () => deleteTrade(btn.dataset.id));
            });
        } else {
            myOffersEl.innerHTML = `
                <div class="empty-state-action">
                    <p class="empty-msg">Connectez-vous pour voir et gérer vos offres</p>
                    <button class="btn btn--primary" onclick="document.getElementById('authModal').classList.add('active')">Se connecter</button>
                </div>
            `;
        }

        const otherTrades = filterTrades(trades.filter(t => t.user_id !== userId));
        globalOffersEl.innerHTML = renderTradeTable(otherTrades, false, profileMap);
    }

    btnAddOffer?.addEventListener('click', () => {
        if (!state.user) {
            document.getElementById('authModal').classList.add('active');
            return;
        }
        tradeModal.classList.add('active');
    });

    tradeClose?.addEventListener('click', () => tradeModal.classList.remove('active'));

    tradeForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        createTrade(
            document.getElementById('tradeMonster').value,
            document.getElementById('tradeType').value,
            document.getElementById('tradeContact').value
        );
    });

    exchangeSearch?.addEventListener('input', (e) => {
        filters.search = e.target.value;
        renderExchange();
    });

    exchangeTypeFilter?.addEventListener('change', (e) => {
        filters.type = e.target.value;
        renderExchange();
    });

    exchangeSort?.addEventListener('change', (e) => {
        filters.sort = e.target.value;
        renderExchange();
    });

    return { renderExchange };
}
