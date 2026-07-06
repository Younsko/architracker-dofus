import { supabase } from '../data/supabase.js';
import { renderContactChip } from '../data/contact.js';
import { renderServerBadge } from '../data/serverMeta.js';

const HIDDEN_TRADES_KEY = 'architracker_hidden_trades_v1';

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

function isMissingColumn(error) {
    const message = `${error?.code || ''} ${error?.message || ''}`;
    return message.includes('42703') || message.toLowerCase().includes('column');
}

function addDays(days) {
    const date = new Date();
    date.setDate(date.getDate() + Number(days || 14));
    return date.toISOString();
}

function isTradeExpired(trade) {
    return trade.expires_at ? new Date(trade.expires_at).getTime() < Date.now() : false;
}

function formatExpiry(value) {
    if (!value) return 'Sans expiration';
    return `Expire le ${formatTradeDate(value)}`;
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
    const hiddenTrades = new Set(JSON.parse(localStorage.getItem(HIDDEN_TRADES_KEY) || '[]'));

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

        let { data, error } = await supabase
            .from('profile_cards')
            .select('id, display_name, server, contact, contact_type, avatar, owned_count, updated_at')
            .in('id', ids);

        if (error && isMissingColumn(error)) {
            const result = await supabase
                .from('profile_cards')
                .select('id, display_name, server, contact, avatar, owned_count, updated_at')
                .in('id', ids);
            data = result.data;
            error = result.error;
        }

        if (error) return new Map();
        return new Map((data || []).map(profile => [profile.id, profile]));
    }

    async function createTrade(monsterId, type, contact, contactType, durationDays) {
        if (!state.user || !state.server) return;

        const payload = {
            user_id: state.user.id,
            server: state.server,
            monster_id: monsterId,
            offer_type: type,
            contact,
            contact_type: contactType,
            expires_at: addDays(durationDays),
            updated_at: new Date().toISOString()
        };

        let { error } = await supabase.from('trades').insert(payload);

        if (error && isMissingColumn(error)) {
            const { contact_type, expires_at, updated_at, ...legacyPayload } = payload;
            const result = await supabase.from('trades').insert(legacyPayload);
            error = result.error;
        }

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

    function hideTrade(tradeId) {
        hiddenTrades.add(String(tradeId));
        localStorage.setItem(HIDDEN_TRADES_KEY, JSON.stringify([...hiddenTrades]));
        renderExchange();
    }

    function filterTrades(trades) {
        const query = filters.search.trim().toLowerCase();
        const filtered = trades.filter(trade => {
            const monster = getMonster(trade.monster_id);
            if (hiddenTrades.has(String(trade.id))) return false;
            if (isTradeExpired(trade)) return false;
            if (filters.type !== 'all' && trade.offer_type !== filters.type) return false;
            if (!query) return true;
            return [
                monster?.name,
                monster?.type,
                trade.contact,
                trade.contact_type,
                trade.server
            ].some(value => String(value || '').toLowerCase().includes(query));
        });

        return filtered.sort((a, b) => {
            if (filters.sort === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
            if (filters.sort === 'monster') {
                return (getMonster(a.monster_id)?.name || '').localeCompare(getMonster(b.monster_id)?.name || '');
            }
            return new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at);
        });
    }

    function getMatchLabel(trade, isOwner) {
        if (isOwner) return '';
        const monsterId = Number(trade.monster_id);
        if (trade.offer_type === 'have' && !state.owned.has(monsterId)) return 'Utile mission';
        if (trade.offer_type === 'want' && state.owned.has(monsterId)) return 'Tu peux aider';
        return '';
    }

    function renderEmptyState(title, message, action = '') {
        return `
            <div class="empty-state">
                <strong>${escapeHtml(title)}</strong>
                <span>${escapeHtml(message)}</span>
                ${action}
            </div>
        `;
    }

    function renderTradeItem(trade, isOwner = false, profileMap = new Map()) {
        const monster = getMonster(trade.monster_id);
        const typeLabel = trade.offer_type === 'have' ? 'DISPO' : 'WANT';
        const typeClass = trade.offer_type === 'have' ? 'trade-label--have' : 'trade-label--want';
        const profile = profileMap.get(trade.user_id);
        const playerName = profile?.display_name || 'Joueur';
        const playerContact = trade.contact || profile?.contact || 'Pas de contact';
        const contactType = trade.contact_type || profile?.contact_type || '';
        const matchLabel = getMatchLabel(trade, isOwner);
        const activeDate = trade.updated_at || trade.created_at;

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
                        ${renderContactChip(playerContact, { compact: true, type: contactType })}
                        <small>Actif ${formatTradeDate(activeDate)}</small>
                        <small>${escapeHtml(formatExpiry(trade.expires_at))}</small>
                    </div>
                </div>
                <div class="trade-item__actions">
                    ${matchLabel ? `<span class="trade-match">${escapeHtml(matchLabel)}</span>` : ''}
                    <span class="trade-label ${typeClass}">${typeLabel}</span>
                    ${!isOwner ? `<button class="btn-hide" data-id="${trade.id}" title="Masquer cette offre">Masquer</button>` : ''}
                    ${isOwner ? `<button class="btn-delete" data-id="${trade.id}" title="Supprimer">×</button>` : ''}
                </div>
            </div>
        `;
    }

    async function renderExchange() {
        if (!exchangeView) return;
        const marketTitle = exchangeView.querySelector('.exchange__column:last-child h3');
        if (marketTitle) {
            marketTitle.textContent = state.server
                ? `Marché ${state.server.replace(' (Mono)', '')}`
                : 'Marché du serveur';
        }

        if (!state.server) {
            exchangeView.classList.add('exchange--needs-server');
            const empty = renderEmptyState(
                'Choisis un serveur',
                'Le marché se charge ensuite avec les offres du serveur sélectionné.'
            );
            myOffersEl.innerHTML = empty;
            globalOffersEl.innerHTML = empty;
            return;
        }

        exchangeView.classList.remove('exchange--needs-server');
        const trades = await fetchTrades();
        const profileMap = await fetchTradeProfiles(trades);
        const userId = state.user?.id;

        if (state.user) {
            const myTrades = filterTrades(trades.filter(t => t.user_id === userId));
            myOffersEl.innerHTML = myTrades.length > 0
                ? myTrades.map(t => renderTradeItem(t, true, profileMap)).join('')
                : renderEmptyState('Aucune offre publiée', 'Ajoute une offre quand tu cherches ou proposes un archimonstre.');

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
            : renderEmptyState('Aucune offre sur ce serveur', 'Le marché est prêt, mais personne n’a encore publié ici.');

        globalOffersEl.querySelectorAll('.btn-hide').forEach(btn => {
            btn.addEventListener('click', () => hideTrade(btn.dataset.id));
        });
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
            document.getElementById('tradeContact').value,
            document.getElementById('tradeContactType').value,
            document.getElementById('tradeDuration').value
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
