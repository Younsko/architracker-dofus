import { supabase } from '../data/supabase.js';

export function setupExchangeComponent(state, elements, allMonsters) {
    const {
        exchangeView, myOffersEl, globalOffersEl, serverSelect,
        tradeModal, tradeForm, tradeClose, tradeMonsterSelect, btnAddOffer
    } = elements;

    // Populate monster list in modal once
    if (tradeMonsterSelect) {
        tradeMonsterSelect.innerHTML = allMonsters
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(m => `<option value="${m.id}">${m.name} (${m.type.toUpperCase()})</option>`)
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
            console.error("Error fetching trades:", error);
            return [];
        }
        return data;
    }

    async function createTrade(monsterId, type, contact) {
        if (!state.user || !state.server) return;

        const { error } = await supabase.from('trades').insert({
            user_id: state.user.id,
            server: state.server,
            monster_id: monsterId,
            offer_type: type,
            contact: contact
        });

        if (error) {
            alert("Erreur lors de la publication : " + error.message);
        } else {
            tradeModal.classList.remove('active');
            renderExchange();
        }
    }

    async function deleteTrade(tradeId) {
        if (!confirm("Supprimer cette offre ?")) return;

        const { error } = await supabase
            .from('trades')
            .delete()
            .eq('id', tradeId)
            .eq('user_id', state.user.id);

        if (error) {
            alert("Erreur lors de la suppression : " + error.message);
        } else {
            renderExchange();
        }
    }

    function renderTradeItem(trade, isOwner = false) {
        const monster = allMonsters.find(m => m.id === parseInt(trade.monster_id));
        const typeLabel = trade.offer_type === 'have' ? 'DISPO' : 'WANT';
        const typeClass = trade.offer_type === 'have' ? 'trade-label--have' : 'trade-label--want';

        return `
            <div class="trade-item">
                <img src="${monster?.img || ''}" width="40" height="40" loading="lazy">
                <div class="trade-item__info">
                    <strong>${monster?.name || 'Inconnu'}</strong>
                    <div class="trade-item__meta">
                        <span>${trade.contact || 'Pas de contact'}</span>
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
        const userId = state.user?.id;

        // Render My Offers
        if (state.user) {
            const myTrades = trades.filter(t => t.user_id === userId);
            myOffersEl.innerHTML = myTrades.length > 0
                ? myTrades.map(t => renderTradeItem(t, true)).join('')
                : '<p class="empty-msg">Aucune offre postée</p>';

            // Re-bind delete buttons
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

        // Render Global Offers
        const otherTrades = trades.filter(t => t.user_id !== userId);
        globalOffersEl.innerHTML = otherTrades.length > 0
            ? otherTrades.map(t => renderTradeItem(t, false)).join('')
            : '<p class="empty-msg">Aucune offre sur ce serveur</p>';
    }

    // Event Listeners
    if (btnAddOffer) {
        btnAddOffer.addEventListener('click', () => {
            if (!state.user) {
                document.getElementById('authModal').classList.add('active');
                return;
            }
            tradeModal.classList.add('active');
        });
    }

    if (tradeClose) {
        tradeClose.addEventListener('click', () => tradeModal.classList.remove('active'));
    }

    if (tradeForm) {
        tradeForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const monsterId = document.getElementById('tradeMonster').value;
            const type = document.getElementById('tradeType').value;
            const contact = document.getElementById('tradeContact').value;
            createTrade(monsterId, type, contact);
        });
    }

    return { renderExchange };
}
