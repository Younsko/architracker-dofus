import { supabase } from '../data/supabase.js';
import { renderContactChip } from '../data/contact.js';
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

    function renderTradeItem(trade, isOwner = false, profileMap = new Map()) {
        const monster = getMonster(trade.monster_id);
        const typeLabel = trade.offer_type === 'have' ? 'DISPO' : 'WANT';
        const typeClass = trade.offer_type === 'have' ? 'trade-label--have' : 'trade-label--want';
        const profile = profileMap.get(trade.user_id);
        const playerName = profile?.display_name || 'Joueur';
        const playerContact = trade.contact || profile?.contact || 'Pas de contact';

        return `
            <div class="trade-item">
                ${monster?.img
                    ? `<img src="${monster.img}" alt="${escapeHtml(monster.name)}" width="56" height="56" loading="lazy" decoding="async">`
                    : '<div class="trade-item__placeholder"></div>'}
                <div class="trade-item__info">
                    <div class="trade-item__topline">
                        <strong>${escapeHtml(monster?.name || 'Inconnu')}</strong>
                        ${renderServerBadge(trade.server, { compact: true })}
                    </div>
                    <div class="trade-item__meta">
                        <span class="trade-player">${escapeHtml(playerName)}</span>
                        ${renderContactChip(playerContact, { compact: true })}
                        <small>${formatTradeDate(trade.created_at)}</small>
                    </div>
                </div>
                <div class="trade-item__actions">
                    <span class="trade-label ${typeClass}">${typeLabel}</span>
                    ${isOwner ? `<button class="btn-delete" data-id="${trade.id}" title="Supprimer">×</button>` : ''}
                </div>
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
            myOffersEl.innerHTML = myTrades.length > 0
                ? myTrades.map(t => renderTradeItem(t, true, profileMap)).join('')
                : '<p class="empty-msg">Aucune offre postée</p>';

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
        globalOffersEl.innerHTML = otherTrades.length > 0
            ? otherTrades.map(t => renderTradeItem(t, false, profileMap)).join('')
            : '<p class="empty-msg">Aucune offre sur ce serveur</p>';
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
