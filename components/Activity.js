import { createMonsterPriceEstimate, deleteMonsterPriceEstimate, fetchMonsterPriceEstimates, buildPriceStats, formatKamas, isMissingPriceTable } from '../data/marketPrices.js';
import { getAvailableMonsterSubzones, getAvailableMonsterZones, getMonsterSubzones, getMonsterZones } from '../data/monsterZones.js';
import { renderServerBadge } from '../data/serverMeta.js';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDate(value) {
    if (!value) return '';
    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    }).format(new Date(value));
}

function getActivityLabel(value) {
    if (!value) return 'Date inconnue';
    const createdAt = new Date(value).getTime();
    const diffMs = Date.now() - createdAt;
    const diffHours = Math.max(0, Math.floor(diffMs / 36e5));
    const diffDays = Math.floor(diffHours / 24);
    if (diffHours < 1) return 'À l’instant';
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    if (diffDays === 1) return 'Hier';
    if (diffDays < 30) return `Il y a ${diffDays} j`;
    return formatDate(value);
}

function getActivityTone(value) {
    if (!value) return 'old';
    const diffDays = Math.floor((Date.now() - new Date(value).getTime()) / 864e5);
    if (diffDays <= 2) return 'fresh';
    if (diffDays <= 14) return 'active';
    return 'old';
}

export function setupActivityComponent(state, elements, allMonsters, servers) {
    const archis = allMonsters.filter(monster => monster.type === 'archi');
    const zones = getAvailableMonsterZones(archis);
    const {
        activityView,
        activityStats,
        opportunityList,
        priceHistory,
        priceForm,
        priceMonster,
        priceMonsterPicker,
        priceMonsterButton,
        priceMonsterSearch,
        priceMonsterList,
        priceServer,
        priceAmount,
        priceNote,
        priceStatus,
        activitySearch,
        activityZone,
        activitySubzone,
        activitySort
    } = elements;
    const filters = {
        search: '',
        zone: 'all',
        subzone: 'all',
        sort: 'price'
    };
    let pickerQuery = '';
    let isLoading = false;
    let tableMissing = false;

    function getMonster(monsterId) {
        return allMonsters.find(monster => monster.id === Number(monsterId));
    }

    function getVisibleStats() {
        return buildPriceStats(state.priceEstimates || [], { server: state.server });
    }

    function setStatus(message, tone = '') {
        if (!priceStatus) return;
        priceStatus.textContent = message || '';
        priceStatus.dataset.tone = tone;
    }

    function populateFormOptions() {
        if (priceMonster) {
            priceMonster.innerHTML = archis
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
                .map(monster => `<option value="${monster.id}">${escapeHtml(monster.name)}</option>`)
                .join('');
        }

        if (priceServer) {
            priceServer.innerHTML = '<option value="">Tous serveurs</option>' +
                servers.map(server => `<option value="${escapeHtml(server)}">${escapeHtml(server)}</option>`).join('');
        }

        if (activityZone) {
            activityZone.innerHTML = '<option value="all">Toutes les zones</option>' +
                zones.map(zone => `<option value="${escapeHtml(zone)}">${escapeHtml(zone)}</option>`).join('') +
                '<option value="unknown">Zone inconnue</option>';
        }
        populateActivitySubzoneFilter();
        renderMonsterPicker();
    }

    function populateActivitySubzoneFilter() {
        if (!activitySubzone) return;
        const subzones = getAvailableMonsterSubzones(archis, filters.zone);
        if (filters.subzone !== 'all' && !subzones.includes(filters.subzone)) {
            filters.subzone = 'all';
        }
        activitySubzone.innerHTML = '<option value="all">Tous les secteurs</option>' +
            subzones.map(subzone => `<option value="${escapeHtml(subzone)}" ${filters.subzone === subzone ? 'selected' : ''}>${escapeHtml(subzone)}</option>`).join('');
        activitySubzone.disabled = !subzones.length;
    }

    function getSelectedPriceMonster() {
        return archis.find(monster => monster.id === Number(priceMonster?.value)) || archis[0];
    }

    function renderMonsterPicker() {
        if (!priceMonsterPicker || !priceMonsterButton || !priceMonsterList) return;
        const selected = getSelectedPriceMonster();
        if (selected && priceMonster && String(priceMonster.value) !== String(selected.id)) {
            priceMonster.value = selected.id;
        }

        priceMonsterButton.innerHTML = selected
            ? `
                ${selected.img ? `<img class="monster-picker__thumb" src="${selected.img}" alt="" loading="lazy" decoding="async">` : `<span class="monster-picker__thumb">${escapeHtml(selected.name.slice(0, 2).toUpperCase())}</span>`}
                <span class="monster-picker__label">${escapeHtml(selected.name)}</span>
            `
            : `
                <span class="monster-picker__thumb" aria-hidden="true"></span>
                <span class="monster-picker__label">Choisir un archimonstre</span>
            `;

        const query = pickerQuery.trim().toLowerCase();
        const matches = archis
            .filter(monster => !query || monster.name.toLowerCase().includes(query))
            .slice(0, 60);

        priceMonsterList.innerHTML = matches.length
            ? matches.map(monster => `
                <button class="monster-picker__option ${selected?.id === monster.id ? 'active' : ''}" type="button" data-monster-id="${monster.id}">
                    ${monster.img ? `<img src="${monster.img}" alt="" loading="lazy" decoding="async">` : `<span>${escapeHtml(monster.name.slice(0, 2).toUpperCase())}</span>`}
                    <strong>${escapeHtml(monster.name)}</strong>
                </button>
            `).join('')
            : '<div class="monster-picker__empty">Aucun archi trouvé</div>';
    }

    function setPriceMonster(monsterId, options = {}) {
        const monster = archis.find(item => item.id === Number(monsterId));
        if (!monster || !priceMonster) return;
        priceMonster.value = monster.id;
        pickerQuery = '';
        if (priceMonsterSearch) priceMonsterSearch.value = '';
        priceMonsterPicker?.classList.remove('is-open');
        renderMonsterPicker();
        if (options.focusAmount) {
            priceForm?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            window.setTimeout(() => priceAmount?.focus(), 120);
        }
    }

    function getFilteredOpportunities(stats) {
        const query = filters.search.trim().toLowerCase();
        return archis
            .map(monster => {
                const stat = stats.get(monster.id);
                const zonesForMonster = getMonsterZones(monster.id);
                const subzonesForMonster = getMonsterSubzones(monster.id);
                return {
                    monster,
                    stat,
                    zones: zonesForMonster,
                    subzones: subzonesForMonster,
                    owned: state.owned.has(monster.id)
                };
            })
            .filter(item => {
                if (item.owned) return false;
                if (!item.stat) return false;
                if (filters.zone === 'unknown' && item.zones.length) return false;
                if (filters.zone !== 'all' && filters.zone !== 'unknown' && !item.zones.includes(filters.zone)) return false;
                if (filters.subzone !== 'all' && !item.subzones.includes(filters.subzone)) return false;
                if (!query) return true;
                return item.monster.name.toLowerCase().includes(query);
            })
            .sort((a, b) => {
                if (filters.sort === 'recent') {
                    return new Date(b.stat.latest?.created_at || 0) - new Date(a.stat.latest?.created_at || 0);
                }
                if (filters.sort === 'name') return a.monster.name.localeCompare(b.monster.name, 'fr');
                return (b.stat.avg || 0) - (a.stat.avg || 0);
            })
            .slice(0, 18);
    }

    function renderStats(stats) {
        if (!activityStats) return;
        const priced = stats.size;
        const estimates = [...stats.values()].reduce((sum, stat) => sum + stat.count, 0);
        const top = [...stats.values()].sort((a, b) => b.avg - a.avg)[0];
        const serverLabel = state.server ? state.server.replace(' (Mono)', '') : 'Tous serveurs';

        activityStats.innerHTML = `
            <div class="activity-stat">
                <span>Serveur</span>
                <strong>${escapeHtml(serverLabel)}</strong>
            </div>
            <div class="activity-stat">
                <span>Archis valorisés</span>
                <strong>${priced}</strong>
            </div>
            <div class="activity-stat">
                <span>Relevés publics</span>
                <strong>${estimates}</strong>
            </div>
            <div class="activity-stat">
                <span>Plus haut moyen</span>
                <strong>${top ? formatKamas(top.avg) : 'Aucun'}</strong>
            </div>
        `;
    }

    function renderOpportunities(stats) {
        if (!opportunityList) return;
        if (tableMissing) {
            opportunityList.innerHTML = `
                <div class="empty-state">
                    <strong>Migration à lancer</strong>
                    <span>Lance data/monster_prices.sql dans Supabase pour activer les prix publics.</span>
                </div>
            `;
            return;
        }
        const items = getFilteredOpportunities(stats);
        if (!items.length) {
            opportunityList.innerHTML = `
                <div class="empty-state">
                    <strong>Aucune opportunité</strong>
                    <span>Ajoute quelques prix moyens, puis les archis manquants les plus rentables apparaîtront ici.</span>
                </div>
            `;
            return;
        }

        opportunityList.innerHTML = items.map(({ monster, stat }) => `
            <article class="opportunity-card" data-monster-id="${monster.id}">
                <div class="opportunity-card__media">
                    <img src="${monster.img}" alt="${escapeHtml(monster.name)}" loading="lazy" decoding="async">
                </div>
                <div class="opportunity-card__body">
                    <div class="opportunity-card__main">
                        <strong>${escapeHtml(monster.name)}</strong>
                        <small>Étape ${monster.step}</small>
                        <em class="activity-pill activity-pill--${getActivityTone(stat.latest?.created_at)}">${escapeHtml(getActivityLabel(stat.latest?.created_at))}</em>
                    </div>
                    <div class="opportunity-card__prices">
                        <b><span class="kamas-icon" aria-hidden="true">k</span>${formatKamas(stat.avg)}</b>
                        <small>${stat.count} relevé${stat.count > 1 ? 's' : ''}</small>
                        <small>min ${formatKamas(stat.min)}</small>
                    </div>
                </div>
            </article>
        `).join('');
    }

    function renderHistory() {
        if (!priceHistory) return;
        if (tableMissing) {
            priceHistory.innerHTML = '<div class="empty-state"><strong>Historique indisponible</strong><span>La table des prix n’existe pas encore.</span></div>';
            return;
        }
        const rows = (state.priceEstimates || []).slice(0, 40);
        if (!rows.length) {
            priceHistory.innerHTML = '<div class="empty-state"><strong>Aucun prix public</strong><span>Le premier relevé créera l’historique.</span></div>';
            return;
        }

        priceHistory.innerHTML = rows.map(row => {
            const monster = getMonster(row.monster_id);
            const isOwner = state.user?.id && row.user_id === state.user.id;
            const activityTone = getActivityTone(row.created_at);
            return `
                <article class="price-row" data-price-id="${row.id}">
                    ${monster?.img ? `<img src="${monster.img}" alt="${escapeHtml(monster.name)}" loading="lazy" decoding="async">` : '<span class="price-row__image"></span>'}
                    <div class="price-row__main">
                        <strong>${escapeHtml(monster?.name || 'Monstre inconnu')}</strong>
                        <div class="price-row__meta">
                            <span>${escapeHtml(row.author_name || 'Joueur')}</span>
                            <span class="activity-pill activity-pill--${activityTone}">${escapeHtml(getActivityLabel(row.created_at))}</span>
                        </div>
                        ${row.note ? `<small>${escapeHtml(row.note)}</small>` : ''}
                    </div>
                    <div class="price-row__side">
                        <b><span class="kamas-icon" aria-hidden="true">k</span>${formatKamas(row.price_kamas)}</b>
                        ${row.server ? renderServerBadge(row.server, { compact: true }) : '<small>Tous serveurs</small>'}
                        ${isOwner ? `<button class="price-delete" type="button" data-id="${row.id}" title="Supprimer ce prix">Supprimer</button>` : ''}
                    </div>
                </article>
            `;
        }).join('');

        priceHistory.querySelectorAll('.price-delete').forEach(button => {
            button.addEventListener('click', () => deletePrice(button.dataset.id));
        });
    }

    async function deletePrice(priceId) {
        if (!state.user || !priceId) return;
        if (!window.confirm('Supprimer ce prix de l’historique ?')) return;
        isLoading = true;
        renderFormState();
        try {
            await deleteMonsterPriceEstimate(priceId, state.user.id);
            setStatus('Prix supprimé.', 'ok');
            await refreshPrices();
        } catch (error) {
            setStatus(error.message || 'Impossible de supprimer ce prix.', 'error');
        } finally {
            isLoading = false;
            renderFormState();
        }
    }

    function renderFormState() {
        if (!priceForm) return;
        const disabled = !state.user || tableMissing;
        priceForm.querySelectorAll('input, select, textarea, button').forEach(field => {
            field.disabled = disabled || isLoading;
        });
        if (priceServer && state.server) priceServer.value = state.server;
        if (!state.user) setStatus('Connecte-toi pour ajouter un prix moyen.', '');
        else if (tableMissing) setStatus('Lance la migration Supabase data/monster_prices.sql.', 'error');
        else if (!priceStatus?.textContent) setStatus('', '');
    }

    function renderActivity() {
        if (!activityView) return;
        const stats = getVisibleStats();
        state.priceStats = stats;
        renderStats(stats);
        renderOpportunities(stats);
        renderHistory();
        renderFormState();
    }

    async function refreshPrices() {
        isLoading = true;
        tableMissing = false;
        renderActivity();
        try {
            state.priceEstimates = await fetchMonsterPriceEstimates();
        } catch (error) {
            if (isMissingPriceTable(error)) {
                tableMissing = true;
                state.priceEstimates = [];
            } else {
                console.error('Error fetching price estimates:', error);
                setStatus('Impossible de charger les prix.', 'error');
            }
        } finally {
            isLoading = false;
            renderActivity();
            window.dispatchEvent(new CustomEvent('architracker:prices-changed'));
        }
    }

    populateFormOptions();

    priceMonsterButton?.addEventListener('click', () => {
        if (priceMonsterButton.disabled) return;
        priceMonsterPicker?.classList.toggle('is-open');
        if (priceMonsterPicker?.classList.contains('is-open')) {
            priceMonsterSearch?.focus();
        }
    });

    priceMonsterSearch?.addEventListener('input', (event) => {
        pickerQuery = event.target.value;
        renderMonsterPicker();
    });

    priceMonsterList?.addEventListener('click', (event) => {
        const option = event.target.closest('.monster-picker__option');
        if (!option) return;
        setPriceMonster(option.dataset.monsterId);
    });

    priceMonster?.addEventListener('change', renderMonsterPicker);

    document.addEventListener('click', (event) => {
        if (!priceMonsterPicker || priceMonsterPicker.contains(event.target)) return;
        priceMonsterPicker.classList.remove('is-open');
    });

    priceForm?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!state.user) return;
        const price = Number(priceAmount.value);
        if (!Number.isFinite(price) || price <= 0) {
            setStatus('Prix invalide.', 'error');
            return;
        }
        isLoading = true;
        renderFormState();
        try {
            await createMonsterPriceEstimate({
                userId: state.user.id,
                monsterId: priceMonster.value,
                server: priceServer.value,
                priceKamas: price,
                note: priceNote.value.trim(),
                authorName: state.profile?.display_name || 'Joueur'
            });
            priceAmount.value = '';
            priceNote.value = '';
            setStatus('Prix ajouté à l’historique.', 'ok');
            await refreshPrices();
        } catch (error) {
            setStatus(error.message || 'Impossible d’ajouter le prix.', 'error');
        } finally {
            isLoading = false;
            renderFormState();
        }
    });

    activitySearch?.addEventListener('input', (event) => {
        filters.search = event.target.value;
        renderActivity();
    });

    activityZone?.addEventListener('change', (event) => {
        filters.zone = event.target.value;
        filters.subzone = 'all';
        populateActivitySubzoneFilter();
        renderActivity();
    });

    activitySubzone?.addEventListener('change', (event) => {
        filters.subzone = event.target.value;
        renderActivity();
    });

    activitySort?.addEventListener('change', (event) => {
        filters.sort = event.target.value;
        renderActivity();
    });

    return {
        renderActivity,
        refreshPrices,
        openPriceForm(monsterId) {
            setPriceMonster(monsterId, { focusAmount: true });
        }
    };
}
