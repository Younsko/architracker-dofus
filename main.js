// Main Application - ArchiTracker
import './styles/main.css';
import { ARCHIMONSTRES, TOTAL_ARCHIMONSTRES, STEP_INFO } from './data/archimonstres.js';
import { getOwnedIds, toggleOwned, resetAll } from './data/storage.js';

// State
let state = {
  owned: getOwnedIds(),
  search: '',
  status: 'all',
  selectedStep: null
};

// DOM Elements
const grid = document.getElementById('grid');
const searchInput = document.getElementById('searchInput');
const searchClear = document.getElementById('searchClear');
const statusPills = document.getElementById('statusPills');
const questStepsEl = document.getElementById('questSteps');
const btnReset = document.getElementById('btnReset');
const modalOverlay = document.getElementById('modalOverlay');
const modalCancel = document.getElementById('modalCancel');
const modalConfirm = document.getElementById('modalConfirm');
const progressCount = document.getElementById('progressCount');
const progressFill = document.getElementById('progressFill');

// Initialize
function init() {
  bindEvents();
  render();
  updateProgress();
  updateQuestStepsUI();
  // Mark body as loaded
  document.body.classList.add('loaded');
}

// Bind events
function bindEvents() {
  searchInput.addEventListener('input', (e) => {
    state.search = e.target.value.toLowerCase();
    render();
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    state.search = '';
    render();
  });

  statusPills.addEventListener('click', (e) => {
    const pill = e.target.closest('.status-pill');
    if (!pill) return;
    statusPills.querySelectorAll('.status-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    state.status = pill.dataset.status;
    render();
  });

  if (questStepsEl) {
    questStepsEl.addEventListener('click', (e) => {
      const stepEl = e.target.closest('.quest-step[data-step]');
      if (!stepEl) return;
      const step = parseInt(stepEl.dataset.step);
      state.selectedStep = state.selectedStep === step ? null : step;
      updateQuestStepsUI();
      render();
    });
  }

  btnReset.addEventListener('click', () => modalOverlay.classList.add('active'));
  modalCancel.addEventListener('click', () => modalOverlay.classList.remove('active'));
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.remove('active');
  });
  modalConfirm.addEventListener('click', () => {
    state.owned = resetAll();
    modalOverlay.classList.remove('active');
    render();
    updateProgress();
    updateQuestStepsUI();
  });
}

// Update quest steps UI
function updateQuestStepsUI() {
  if (!questStepsEl) return;

  questStepsEl.querySelectorAll('.quest-step[data-step]').forEach(stepEl => {
    const step = parseInt(stepEl.dataset.step);

    // Get archimonstres for this step using step property
    const stepArchis = ARCHIMONSTRES.filter(a => a.step === step);
    const ownedCount = stepArchis.filter(a => state.owned.has(a.id)).length;
    const total = stepArchis.length;

    stepEl.classList.remove('active', 'complete', 'partial');
    if (state.selectedStep === step) stepEl.classList.add('active');
    if (ownedCount === total && total > 0) stepEl.classList.add('complete');
    else if (ownedCount > 0) stepEl.classList.add('partial');

    const small = stepEl.querySelector('small');
    if (small) small.textContent = `${ownedCount}/${total}`;
  });
}

// Filter archimonstres
function getFiltered() {
  let filtered = ARCHIMONSTRES;

  // Filter by step
  if (state.selectedStep !== null) {
    filtered = ARCHIMONSTRES.filter(a => a.step === state.selectedStep);
  }

  return filtered.filter(m => {
    if (state.search && !m.name.toLowerCase().includes(state.search)) return false;
    const isOwned = state.owned.has(m.id);
    if (state.status === 'owned' && !isOwned) return false;
    if (state.status === 'missing' && isOwned) return false;
    return true;
  });
}

// Create card
function createCard(monster) {
  const isOwned = state.owned.has(monster.id);
  return `
    <article class="card ${isOwned ? 'owned' : ''}" data-id="${monster.id}">
      <div class="card__image-wrapper">
        <img class="card__image" src="${monster.img}" alt="${monster.name}" loading="lazy" 
             onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(monster.name)}&background=12121a&color=d4a853&size=128'">
        <div class="card__check">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
      </div>
      <div class="card__content">
        <h3 class="card__name" title="${monster.name}">${monster.name}</h3>
        <span class="card__step">Étape ${monster.step}</span>
      </div>
    </article>`;
}

// Render grid
function render() {
  const filtered = getFiltered();
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="grid--empty">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <p>Aucun archimonstre trouvé</p>
        </div>`;
    grid.className = 'grid grid--empty';
    return;
  }
  grid.className = 'grid';
  grid.innerHTML = filtered.map(createCard).join('');
  grid.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id);
      state.owned = toggleOwned(id);
      card.classList.toggle('owned');
      updateProgress();
      updateQuestStepsUI();
    });
  });
}

// Update progress
function updateProgress() {
  const total = TOTAL_ARCHIMONSTRES;
  const owned = state.owned.size;
  const pct = total > 0 ? (owned / total) * 100 : 0;
  progressCount.textContent = `${owned} / ${total}`;
  progressFill.style.width = `${pct}%`;
}

// Start
init();
