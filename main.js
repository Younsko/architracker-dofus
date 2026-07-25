// Main Application - ArchiTracker
import './styles/main.css';
import {
  CircleHelp,
  createIcons,
  Download,
  Gauge,
  LogOut,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Upload,
  UserRound
} from 'lucide';
import { ALL_DATA, SERVERS, TOTAL_STEPS } from './data/monsters.js';
import {
  createMission,
  deleteMission,
  getActiveMission,
  getActiveMissionId,
  toggleOwned,
  resetAll,
  exportToJson,
  importFromJson,
  syncWithCloud,
  pushToCloud,
  selectMission
} from './data/storage.js';
import { signIn, signUp, signOut, onAuthStateChange, getCurrentUser } from './data/auth.js';
import { setupAuthComponent } from './components/Auth.js';
import { setupExchangeComponent } from './components/Exchange.js';
import { isAdminUser, setupAdminComponent } from './components/Admin.js';
import { setupProfileComponent } from './components/Profile.js';
import { setupActivityComponent } from './components/Activity.js';
import { getServerGroup, renderServerCard, SERVER_GROUPS } from './data/serverMeta.js';
import { getProfile } from './data/profile.js';
import { formatKamas } from './data/marketPrices.js';
import {
  getAvailableMonsterSubzones,
  getAvailableMonsterZones,
  getMonsterPrimarySubzone,
  getMonsterPrimaryZone,
  getMonsterSubzones,
  getMonsterZoneMeta,
  getMonsterZones
} from './data/monsterZones.js';

// Consolidate all monsters for tracking
const ALL_MONSTERS = [...(ALL_DATA || [])];
const TOTAL_COUNT = ALL_MONSTERS.length;
const BOSS_COUNT = ALL_MONSTERS.filter(monster => monster.type === 'boss').length;
const ARCHI_COUNT = ALL_MONSTERS.filter(monster => monster.type === 'archi').length;
const VALID_MONSTER_IDS = new Set(ALL_MONSTERS.map(monster => monster.id));
const LUCIDE_ICONS = {
  CircleHelp,
  Download,
  Gauge,
  LogOut,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Upload,
  UserRound
};

const storedTheme = localStorage.getItem('architracker_theme');
const systemTheme = window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
const GUEST_MISSION = {
  id: 'guest-preview',
  name: 'Ocre principale',
  server: '',
  owned_ids: [],
  updated_at: new Date().toISOString()
};

// State
let state = {
  owned: new Set(),
  missions: [GUEST_MISSION],
  activeMissionId: GUEST_MISSION.id,
  search: '',
  status: 'all',
  type: 'all',
  zone: 'all',
  subzone: 'all',
  selectedStep: null,

  currentTab: 'list',
  user: null,
  profile: null,
  profileSetupRequired: false,
  theme: storedTheme || systemTheme,
  performanceMode: localStorage.getItem('architracker_performance') === 'on',
  server: ''
};

// DOM Elements
const header = document.querySelector('.header');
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
const progressBreakdown = document.getElementById('progressBreakdown');
const progressFill = document.getElementById('progressFill');
const missionSelect = document.getElementById('missionSelect');
const btnMissionNew = document.getElementById('btnMissionNew');
const btnMissionDelete = document.getElementById('btnMissionDelete');

// New Elements
const btnExport = document.getElementById('btnExport');
const btnImport = document.getElementById('btnImport');
const btnAccount = document.getElementById('btnAccount');
const btnGuide = document.getElementById('btnGuide');
const btnTheme = document.getElementById('btnTheme');
const btnPerformance = document.getElementById('btnPerformance');
const authModal = document.getElementById('authModal');
const authClose = document.getElementById('authClose');
const filterType = document.getElementById('filterType');
const filterZone = document.getElementById('filterZone');
const filterSubzone = document.getElementById('filterSubzone');
const smartObjectives = document.getElementById('smartObjectives');

const serverSelect = document.getElementById('serverSelect');
const serverCards = document.getElementById('serverCards');
const tabButtons = document.querySelectorAll('.tab-btn');
const listView = document.getElementById('listView');
const exchangeView = document.getElementById('exchangeView');
const activityView = document.getElementById('activityView');
const profileView = document.getElementById('profileView');
const adminView = document.getElementById('adminView');
const adminTab = document.getElementById('adminTab');
const profileTab = document.getElementById('profileTab');
const myOffersEl = document.getElementById('exchangeOffers');
const globalOffersEl = document.getElementById('globalOffers');
const welcomePanel = document.getElementById('welcomePanel');
const welcomeAccount = document.getElementById('welcomeAccount');
const welcomeGuide = document.getElementById('welcomeGuide');
const welcomeDismiss = document.getElementById('welcomeDismiss');
const guideOverlay = document.getElementById('guideOverlay');
const guideSpotlight = document.getElementById('guideSpotlight');
const guideCard = document.getElementById('guideCard');
const guideStepCount = document.getElementById('guideStepCount');
const guideTitle = document.getElementById('guideTitle');
const guideText = document.getElementById('guideText');
const guideSkip = document.getElementById('guideSkip');
const guidePrev = document.getElementById('guidePrev');
const guideNext = document.getElementById('guideNext');

let authComp, exchangeComp, profileComp, adminComp;
let activityComp;
let currentGuideStep = 0;
let guideResizeHandler = null;
let activeGuideSteps = [];
let headerResizeObserver = null;

function focusMarketList() {
  if (state.currentTab !== 'exchange') return;
  window.setTimeout(() => {
    globalOffersEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 80);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const PUBLIC_GUIDE_STEPS = [
  {
    selector: '#welcomePanel',
    title: 'Commencer vite',
    text: 'La liste reste accessible sans compte. Le compte sert surtout a synchroniser, gerer plusieurs missions et publier des offres.'
  },
  {
    selector: '#questSteps',
    title: 'Suivre les etapes',
    text: 'Chaque numero correspond a une etape Ocre. Clique dessus pour isoler les captures de cette etape.'
  },
  {
    selector: '.controls',
    title: 'Filtrer sans perdre de temps',
    text: 'Recherche un monstre, limite aux boss ou archimonstres, puis affiche uniquement les captures possedees ou manquantes.'
  },
  {
    selector: '#grid .card',
    title: 'Cocher une capture',
    text: 'Clique une carte pour la marquer comme capturee. La progression de la mission active se met a jour tout de suite.'
  },
  {
    selector: '#missionSwitcher',
    title: 'Plusieurs missions',
    text: 'Cree une mission par compte/personnage. Chaque mission garde son serveur et sa progression.'
  },
  {
    selector: '.tab-btn[data-tab="exchange"]',
    title: 'Marché et contacts',
    text: 'Le marche sert a publier ce que tu as ou recherches, avec un contact structure comme Discord, pseudo jeu ou mail.',
    before: () => switchTab('exchange')
  },
  {
    selector: '#welcomeAccount',
    title: 'Creer le compte',
    text: 'Le compte sert a garder tes missions, ton serveur et tes offres synchronises.'
  }
];

const ONBOARDING_GUIDE_STEPS = [
  {
    selector: '.profile-setup-notice',
    title: 'Finalise ton setup',
    text: 'Ta progression est deja gardee. Il manque juste les infos joueur pour que le marche, les missions et ladmin soient propres.',
    before: () => switchTab('profile')
  },
  {
    selector: 'select[name="mission_server"]',
    title: 'Choisis le serveur',
    text: 'Le serveur est lie a la mission active. Cest ce qui permet dafficher les bonnes offres et de filtrer le marche.',
    before: () => switchTab('profile')
  },
  {
    selector: '.profile-name-input',
    title: 'Ajoute ton pseudo',
    text: 'Mets ton pseudo joueur, pas ton email. Les autres joueurs verront seulement les infos utiles aux echanges.',
    before: () => switchTab('profile')
  },
  {
    selector: '.contact-list',
    title: 'Renseigne ton contact',
    text: 'Choisis dabord le type de contact, puis ajoute Discord, pseudo jeu, mail ou autre. Il sera affiche proprement sur les offres.',
    before: () => switchTab('profile')
  },
  {
    selector: '.profile-avatar-button',
    title: 'Personnalise ton profil',
    text: 'Tu peux ajouter une photo. Elle est recadree et compressee dans le navigateur avant sauvegarde.',
    before: () => switchTab('profile')
  },
  {
    selector: '#profileForm .btn--primary',
    title: 'Enregistre',
    text: 'Une fois le profil sauve, tu peux suivre plusieurs missions et publier tes offres sans perdre ta progression.',
    before: () => switchTab('profile')
  }
];

[
  ['Commencer vite', 'La liste reste accessible sans compte. Connecte-toi pour synchroniser tes missions et publier des offres.'],
  ['Suivre les étapes', 'Chaque numéro correspond à une étape Ocre. Clique dessus pour isoler les captures de cette étape.'],
  ['Filtrer sans perdre de temps', 'Recherche un monstre, limite aux boss ou archimonstres, puis affiche uniquement les captures possédées ou manquantes.'],
  ['Cocher une capture', 'Clique une carte pour la marquer comme capturée. La progression de la mission active se met à jour tout de suite.'],
  ['Plusieurs missions', 'Crée une mission par compte ou personnage. Chaque mission garde son serveur et sa progression.'],
  ['Marché et contacts', 'Le marché sert à publier ce que tu as ou recherches, avec un contact clair comme Discord, pseudo jeu ou mail.'],
  ['Créer le compte', 'Le compte garde tes missions, ton serveur et tes offres synchronisés.']
].forEach(([title, text], index) => {
  PUBLIC_GUIDE_STEPS[index].title = title;
  PUBLIC_GUIDE_STEPS[index].text = text;
});

[
  ['Finalise ton setup', 'Ta progression est déjà gardée. Ajoute tes infos joueur pour rendre le marché, les missions et l’admin exploitables.'],
  ['Choisis le serveur', 'Le serveur est lié à la mission active. Il permet d’afficher les bonnes offres et de filtrer le marché.'],
  ['Ajoute ton pseudo', 'Mets ton pseudo joueur, pas ton email. Les autres joueurs verront seulement les infos utiles aux échanges.'],
  ['Renseigne ton contact', 'Choisis d’abord le type de contact, puis ajoute Discord, pseudo jeu, mail ou autre. Il sera affiché proprement sur les offres.'],
  ['Personnalise ton profil', 'Clique sur l’avatar pour ajouter une photo. Elle est recadrée et compressée avant sauvegarde.'],
  ['Enregistre', 'Une fois le profil sauvé, tu peux suivre plusieurs missions et publier tes offres.']
].forEach(([title, text], index) => {
  ONBOARDING_GUIDE_STEPS[index].title = title;
  ONBOARDING_GUIDE_STEPS[index].text = text;
});

// Initialize
function init() {
  createIcons({
    icons: LUCIDE_ICONS,
    attrs: {
      'stroke-width': 2.15,
      width: 20,
      height: 20
    }
  });
  applyTheme();
  applyPerformanceMode();
  setupStickyOffsets();
  populateFilters();
  bindEvents();
  setupAuth();
  applyGuestState();
  renderMissionSwitcher();
  renderQuestSteps();
  render();
  updateProgress();
  renderWelcomePanel();
  document.body.classList.add('loaded');
}

function updateStickyOffsets() {
  const headerHeight = Math.ceil(header?.getBoundingClientRect().height || 80);
  document.documentElement.style.setProperty('--sticky-header-offset', `${headerHeight}px`);
}

function setupStickyOffsets() {
  updateStickyOffsets();
  window.addEventListener('resize', updateStickyOffsets, { passive: true });
  if ('ResizeObserver' in window && header) {
    headerResizeObserver = new ResizeObserver(updateStickyOffsets);
    headerResizeObserver.observe(header);
  }
}

function setupAuth() {
  authComp = setupAuthComponent(state, {
    btnAccount,
    authModal,
    authClose,
    authForms: document.getElementById('authForms'),
    authTitle: document.getElementById('authTitle')
  });

  exchangeComp = setupExchangeComponent(state, {
    exchangeView,
    myOffersEl,
    globalOffersEl,
    serverSelect,
    tradeModal: document.getElementById('tradeModal'),
    tradeForm: document.getElementById('tradeForm'),
    tradeClose: document.getElementById('tradeClose'),
    tradeMonsterSelect: document.getElementById('tradeMonster'),
    btnAddOffer: document.getElementById('btnAddOffer'),
    exchangeSearch: document.getElementById('exchangeSearch'),
    exchangeTypeFilter: document.getElementById('exchangeTypeFilter'),
    exchangeMissingOnly: document.getElementById('exchangeMissingOnly'),
    exchangeSort: document.getElementById('exchangeSort')
  }, ALL_MONSTERS);

  profileComp = setupProfileComponent(state, {
    profileView,
    profilePanel: document.getElementById('profilePanel'),
    publicProfiles: document.getElementById('publicProfiles'),
    profileSaveStatus: document.getElementById('profileSaveStatus')
  }, ALL_MONSTERS, SERVERS);

  adminComp = setupAdminComponent(state, {
    adminStats: document.getElementById('adminStats'),
    adminServerStats: document.getElementById('adminServerStats'),
    adminRecentTrades: document.getElementById('adminRecentTrades'),
    adminProfiles: document.getElementById('adminProfiles'),
    btnRefreshAdmin: document.getElementById('btnRefreshAdmin')
  }, ALL_MONSTERS);

  activityComp = setupActivityComponent(state, {
    activityView,
    activityStats: document.getElementById('activityStats'),
    opportunityList: document.getElementById('opportunityList'),
    priceHistory: document.getElementById('priceHistory'),
    priceForm: document.getElementById('priceForm'),
    priceMonster: document.getElementById('priceMonster'),
    priceMonsterPicker: document.getElementById('priceMonsterPicker'),
    priceMonsterButton: document.getElementById('priceMonsterButton'),
    priceMonsterSearch: document.getElementById('priceMonsterSearch'),
    priceMonsterList: document.getElementById('priceMonsterList'),
    priceServer: document.getElementById('priceServer'),
    priceAmount: document.getElementById('priceAmount'),
    priceNote: document.getElementById('priceNote'),
    priceStatus: document.getElementById('priceStatus'),
    activitySearch: document.getElementById('activitySearch'),
    activityZone: document.getElementById('activityZone'),
    activitySubzone: document.getElementById('activitySubzone'),
    activitySort: document.getElementById('activitySort')
  }, ALL_MONSTERS, SERVERS);
  activityComp.refreshPrices();

  serverSelect.addEventListener('change', (e) => {
    state.server = e.target.value;
    localStorage.setItem('dofus_server', state.server);
    renderServerCards();
    if (state.currentTab === 'exchange') {
      exchangeComp.renderExchange();
      focusMarketList();
    }
    if (state.currentTab === 'activity') activityComp.renderActivity();
    if (state.currentTab === 'profile') profileComp.renderPublicProfiles();
  });

  onAuthStateChange(async (event, user) => {
    state.user = user;
    state.passwordRecovery = event === 'PASSWORD_RECOVERY';
    if (user) {
      btnAccount.classList.remove('btn--primary');
      btnAccount.classList.add('btn--danger');
      btnAccount.setAttribute('aria-label', 'Deconnexion');
      btnAccount.setAttribute('title', 'Deconnexion');
      applyMissionSync(await syncWithCloud(user, VALID_MONSTER_IDS));
      state.profile = await getProfile(user.id);
      state.profileSetupRequired = needsProfileSetup(state.profile);
      render();
      updateProgress();
      renderQuestSteps();
      renderMissionSwitcher();
    } else {
      btnAccount.classList.remove('btn--danger');
      btnAccount.classList.add('btn--primary');
      btnAccount.setAttribute('aria-label', 'Mon compte');
      btnAccount.setAttribute('title', 'Mon compte');
      state.profile = null;
      state.profileSetupRequired = false;
      applyGuestState();
      render();
      updateProgress();
      renderQuestSteps();
      renderMissionSwitcher();
    }
    const isAdmin = isAdminUser(user);
    adminTab.classList.toggle('hidden', !isAdmin);
    profileTab.classList.toggle('hidden', !user);
    if (!isAdmin && state.currentTab === 'admin') switchTab('list');
    if (!user && state.currentTab === 'profile') switchTab('list');
    if (user && state.profileSetupRequired) {
      switchTab('profile');
      scheduleOnboardingGuide(user.id);
    }
    if (state.passwordRecovery) {
      authModal.classList.add('active');
    }
    authComp.renderAuthForms();
    if (state.currentTab === 'exchange') exchangeComp.renderExchange();
    if (state.currentTab === 'activity') activityComp.renderActivity();
    if (state.currentTab === 'profile') profileComp.renderProfile();
    if (state.currentTab === 'admin') adminComp.renderAdmin();
    renderWelcomePanel();
  });
}

function shouldShowWelcome() {
  return !state.user && localStorage.getItem('architracker_welcome_dismissed') !== 'yes';
}

function renderWelcomePanel() {
  welcomePanel?.classList.toggle('hidden', !shouldShowWelcome());
}

function applyGuestState(options = {}) {
  state.owned = options.preserveProgress ? new Set(state.owned || []) : new Set();
  state.missions = [{ ...GUEST_MISSION }];
  state.activeMissionId = GUEST_MISSION.id;
  state.server = '';
  if (serverSelect) serverSelect.value = '';
}

function toggleGuestOwned(id) {
  const next = new Set(state.owned);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  state.owned = next;
}

function importGuestProgress(jsonString) {
  const ids = JSON.parse(jsonString);
  if (!Array.isArray(ids)) throw new Error('Invalid format');
  state.owned = new Set(ids.map(Number).filter(id => VALID_MONSTER_IDS.has(id)));
}

function needsProfileSetup(profile) {
  if (!state.user) return false;
  const mission = activeMission();
  const hasName = Boolean(String(profile?.display_name || '').trim());
  const hasContact = Boolean(String(profile?.contact || '').trim());
  const hasServer = Boolean(String(profile?.server || mission?.server || '').trim());
  return !hasName || !hasContact || !hasServer;
}

function onboardingGuideKey(userId) {
  return `architracker_onboarding_guide_seen_${userId}`;
}

function scheduleOnboardingGuide(userId) {
  if (!userId || localStorage.getItem(onboardingGuideKey(userId)) === 'yes') return;
  window.setTimeout(() => {
    if (!state.user || !state.profileSetupRequired) return;
    localStorage.setItem(onboardingGuideKey(userId), 'yes');
    openGuide({ type: 'onboarding' });
  }, 650);
}

function activeMission() {
  return state.missions.find(mission => mission.id === state.activeMissionId) || state.missions[0];
}

function applyMissionSync(syncResult) {
  if (!syncResult) return;
  state.missions = syncResult.missions || [{ ...GUEST_MISSION }];
  state.activeMissionId = syncResult.activeMissionId || getActiveMissionId(state.missions);
  state.owned = syncResult.owned || new Set();
  applyActiveMission();
}

function applyActiveMission() {
  if (!state.user) {
    state.missions = [{ ...GUEST_MISSION }];
    state.activeMissionId = GUEST_MISSION.id;
    state.server = '';
    if (serverSelect) serverSelect.value = '';
    return;
  }

  const mission = activeMission() || state.missions[0] || getActiveMission(VALID_MONSTER_IDS);
  state.activeMissionId = mission?.id || state.activeMissionId;
  state.owned = new Set((mission?.owned_ids || []).map(Number).filter(id => VALID_MONSTER_IDS.has(id)));
  if (mission?.server) {
    state.server = mission.server;
    localStorage.setItem('dofus_server', state.server);
    if (serverSelect) serverSelect.value = state.server;
  } else {
    state.server = '';
    if (serverSelect) serverSelect.value = '';
  }
}

function renderMissionSwitcher() {
  if (!missionSelect) return;
  const missions = state.missions.length ? state.missions : [{ ...GUEST_MISSION }];
  missionSelect.innerHTML = missions.map(mission => {
    const count = state.user ? (mission.owned_ids?.length || 0) : state.owned.size;
    const server = mission.server ? ` - ${mission.server.replace(' (Mono)', '')}` : '';
    const label = state.user ? `${mission.name}${server} (${count}/${TOTAL_COUNT})` : `Essai sans compte (${count}/${TOTAL_COUNT})`;
    return `<option value="${mission.id}" ${mission.id === state.activeMissionId ? 'selected' : ''}>${label}</option>`;
  }).join('');
  missionSelect.disabled = !state.user;
  if (btnMissionNew) btnMissionNew.disabled = !state.user;
  if (btnMissionDelete) btnMissionDelete.disabled = !state.user || missions.length <= 1;
}

function refreshAfterMissionChange() {
  applyActiveMission();
  populateFilters();
  renderMissionSwitcher();
  renderQuestSteps();
  render();
  updateProgress();
  if (state.currentTab === 'exchange') exchangeComp.renderExchange();
  if (state.currentTab === 'profile') profileComp.renderProfile();
}

function populateFilters() {

  if (serverSelect) {
    serverSelect.innerHTML = '<option value="">Sélectionner un serveur</option>' +
      SERVERS.map(s => `<option value="${s}" ${state.server === s ? 'selected' : ''}>${s}</option>`).join('');
  }
  if (filterZone) {
    const zones = getAvailableMonsterZones(ALL_MONSTERS.filter(monster => monster.type === 'archi'));
    filterZone.innerHTML = '<option value="all">Toutes les zones</option>' +
      zones.map(zone => `<option value="${escapeHtml(zone)}" ${state.zone === zone ? 'selected' : ''}>${escapeHtml(zone)}</option>`).join('') +
      `<option value="unknown" ${state.zone === 'unknown' ? 'selected' : ''}>Zone inconnue</option>`;
  }
  populateSubzoneFilter();
  renderServerCards();
}

function populateSubzoneFilter() {
  if (!filterSubzone) return;
  const archis = ALL_MONSTERS.filter(monster => monster.type === 'archi');
  const subzones = getAvailableMonsterSubzones(archis, state.zone);
  if (state.subzone !== 'all' && !subzones.includes(state.subzone)) {
    state.subzone = 'all';
  }
  filterSubzone.innerHTML = '<option value="all">Tous les secteurs</option>' +
    subzones.map(subzone => `<option value="${escapeHtml(subzone)}" ${state.subzone === subzone ? 'selected' : ''}>${escapeHtml(subzone)}</option>`).join('');
  filterSubzone.disabled = !subzones.length;
}

function renderServerCards() {
  if (!serverCards) return;
  const serversByGroup = SERVERS.reduce((groups, server) => {
    const groupId = getServerGroup(server);
    groups[groupId] = groups[groupId] || [];
    groups[groupId].push(server);
    return groups;
  }, {});

  serverCards.innerHTML = SERVER_GROUPS.map(group => {
    const servers = serversByGroup[group.id] || [];
    if (!servers.length) return '';
    const countLabel = `${servers.length} serveur${servers.length > 1 ? 's' : ''}`;
    return `
      <section class="server-group server-group--${group.id}" aria-label="${group.label}">
        <div class="server-group__title">
          <span>${group.label}</span>
          <small>${countLabel}</small>
        </div>
        <div class="server-group__cards">
          ${servers.map(server => renderServerCard(server, state.server)).join('')}
        </div>
      </section>
    `;
  }).join('');
}

function renderQuestSteps() {
  if (!questStepsEl) return;
  let html = '';
  for (let i = 1; i <= TOTAL_STEPS; i++) {
    const stepMonsters = ALL_MONSTERS.filter(m => m.step === i);
    const ownedInStep = stepMonsters.filter(m => state.owned.has(m.id)).length;
    const totalInStep = stepMonsters.length;

    let statusClass = '';
    if (ownedInStep === totalInStep && totalInStep > 0) statusClass = 'complete';
    else if (ownedInStep > 0) statusClass = 'partial';
    if (state.selectedStep === i) statusClass += ' active';

    html += `
      <div class="quest-step ${statusClass}" data-step="${i}">
        <span>${i}</span>
        <small>${ownedInStep}/${totalInStep}</small>
      </div>
    `;
  }
  questStepsEl.innerHTML = html;
}

// Bind events
function bindEvents() {
  searchInput.addEventListener('input', (e) => {
    switchTab('list');
    state.search = e.target.value.toLowerCase();
    render();
  });

  searchClear.addEventListener('click', () => {
    switchTab('list');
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
    switchTab('list');
    render();
  });

  filterType.addEventListener('change', (e) => {
    state.type = e.target.value;
    switchTab('list');
    render();
  });

  filterZone?.addEventListener('change', (e) => {
    state.zone = e.target.value;
    state.subzone = 'all';
    populateSubzoneFilter();
    switchTab('list');
    render();
  });

  filterSubzone?.addEventListener('change', (e) => {
    state.subzone = e.target.value;
    switchTab('list');
    render();
  });

  smartObjectives?.addEventListener('click', (e) => {
    const objective = e.target.closest('.smart-objective');
    if (!objective) return;
    if (objective.dataset.step) {
      setListFilters({
        selectedStep: Number(objective.dataset.step),
        status: 'missing',
        type: 'all',
        zone: 'all',
        subzone: 'all'
      });
      return;
    }
    if (objective.dataset.zone) {
      setListFilters({
        selectedStep: null,
        status: 'missing',
        type: 'archi',
        zone: objective.dataset.zone,
        subzone: objective.dataset.subzone || 'all'
      });
      return;
    }
    if (objective.dataset.monster) {
      state.search = '';
      if (searchInput) searchInput.value = '';
      switchTab('activity');
      window.setTimeout(() => activityComp?.openPriceForm?.(Number(objective.dataset.monster)), 40);
      return;
    }
    if (objective.dataset.market) {
      switchTab('exchange');
      exchangeComp?.setMissingOnly?.(true);
    }
  });



  questStepsEl.addEventListener('click', (e) => {
    const stepEl = e.target.closest('.quest-step');
    if (!stepEl) return;
    const step = parseInt(stepEl.dataset.step);
    state.selectedStep = state.selectedStep === step ? null : step;
    switchTab('list');
    renderQuestSteps();
    render();
  });

  // Tab switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  serverCards?.addEventListener('click', (e) => {
    const card = e.target.closest('.server-card');
    if (!card) return;
    state.server = card.dataset.server || '';
    localStorage.setItem('dofus_server', state.server);
    if (serverSelect) serverSelect.value = state.server;
    renderServerCards();
    if (state.currentTab === 'exchange') {
      exchangeComp.renderExchange();
      focusMarketList();
    }
    if (state.currentTab === 'activity') activityComp.renderActivity();
    if (state.currentTab === 'profile') profileComp.renderPublicProfiles();
  });

  missionSelect?.addEventListener('change', () => {
    if (!state.user) return;
    const mission = selectMission(missionSelect.value, VALID_MONSTER_IDS);
    if (mission?.server) state.server = mission.server;
    refreshAfterMissionChange();
  });

  btnMissionNew?.addEventListener('click', async () => {
    if (!state.user) {
      authModal.classList.add('active');
      return;
    }
    const defaultName = `Ocre ${state.missions.length + 1}`;
    const name = window.prompt('Nom de la mission Ocre', defaultName);
    if (!name || !name.trim()) return;
    await createMission(name, state.server, VALID_MONSTER_IDS, state.user);
    refreshAfterMissionChange();
  });

  btnMissionDelete?.addEventListener('click', async () => {
    if (!state.user) {
      authModal.classList.add('active');
      return;
    }
    const mission = activeMission();
    if (!mission || state.missions.length <= 1) return;
    if (!window.confirm(`Supprimer la mission "${mission.name}" ?`)) return;
    await deleteMission(mission.id, VALID_MONSTER_IDS, state.user);
    refreshAfterMissionChange();
  });

  window.addEventListener('architracker:missions-changed', refreshAfterMissionChange);
  window.addEventListener('architracker:prices-changed', () => {
    render();
    if (state.currentTab === 'activity') activityComp.renderActivity();
  });

  // Export/Import
  btnExport.addEventListener('click', () => {
    exportToJson(state.owned);
  });
  btnImport.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (re) => {
        try {
          if (state.user) {
            state.owned = importFromJson(re.target.result, VALID_MONSTER_IDS);
            pushToCloud(state.user, state.owned, VALID_MONSTER_IDS);
          } else {
            importGuestProgress(re.target.result);
          }
          refreshAfterMissionChange();
          alert('Import réussi !');
        } catch (err) {
          alert('Erreur lors de l\'import');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  });

  // Auth
  btnAccount.addEventListener('click', () => authModal.classList.add('active'));
  authClose.addEventListener('click', () => authModal.classList.remove('active'));

  // Reset
  btnReset.addEventListener('click', () => {
    modalOverlay.classList.add('active');
  });
  modalCancel.addEventListener('click', () => modalOverlay.classList.remove('active'));
  modalConfirm.addEventListener('click', () => {
    if (!state.user) {
      state.owned = new Set();
      modalOverlay.classList.remove('active');
      switchTab('list');
      render();
      updateProgress();
      renderQuestSteps();
      renderMissionSwitcher();
      return;
    }
    state.owned = resetAll(VALID_MONSTER_IDS);
    modalOverlay.classList.remove('active');
    switchTab('list');
    render();
    updateProgress();
    renderQuestSteps();
    renderMissionSwitcher();
    pushToCloud(state.user, state.owned, VALID_MONSTER_IDS);
  });

  btnTheme?.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('architracker_theme', state.theme);
    applyTheme();
  });

  btnPerformance?.addEventListener('click', () => {
    state.performanceMode = !state.performanceMode;
    localStorage.setItem('architracker_performance', state.performanceMode ? 'on' : 'off');
    applyPerformanceMode();
  });

  btnGuide?.addEventListener('click', () => openGuide({ type: state.profileSetupRequired ? 'onboarding' : 'public' }));
  welcomeGuide?.addEventListener('click', () => openGuide({ type: 'public' }));
  welcomeAccount?.addEventListener('click', () => authModal.classList.add('active'));
  welcomeDismiss?.addEventListener('click', () => {
    localStorage.setItem('architracker_welcome_dismissed', 'yes');
    renderWelcomePanel();
  });

  guideSkip?.addEventListener('click', closeGuide);
  guidePrev?.addEventListener('click', () => showGuideStep(currentGuideStep - 1));
  guideNext?.addEventListener('click', () => {
    if (currentGuideStep >= activeGuideSteps.length - 1) closeGuide();
    else showGuideStep(currentGuideStep + 1);
  });
  guideOverlay?.addEventListener('click', (event) => {
    if (event.target === guideOverlay) closeGuide();
  });
  document.addEventListener('keydown', (event) => {
    if (!guideOverlay?.classList.contains('active')) return;
    if (event.key === 'Escape') closeGuide();
    if (event.key === 'ArrowRight') guideNext?.click();
    if (event.key === 'ArrowLeft') guidePrev?.click();
  });
}

function getGuideTarget(step) {
  const target = document.querySelector(step.selector);
  if (target && target.getClientRects().length && target.offsetParent !== null) return target;
  const fallback = step.fallbackSelector ? document.querySelector(step.fallbackSelector) : null;
  if (fallback && fallback.getClientRects().length && fallback.offsetParent !== null) return fallback;
  return null;
}

function isGuideStepVisible(step) {
  return Boolean(getGuideTarget(step));
}

function placeGuideCard(targetRect) {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const cardWidth = Math.min(360, viewportWidth - 32);
  const measuredHeight = guideCard?.getBoundingClientRect().height || 250;
  const cardHeight = Math.min(measuredHeight, viewportHeight - 32);
  const below = targetRect.bottom + 18;
  const above = targetRect.top - cardHeight - 18;
  const right = targetRect.right + 18;
  const leftSide = targetRect.left - cardWidth - 18;
  let left = Math.max(16, Math.min(viewportWidth - cardWidth - 16, targetRect.left + targetRect.width / 2 - cardWidth / 2));
  let top = below;

  if (below + cardHeight > viewportHeight - 16 && above > 16) {
    top = above;
  } else if (below + cardHeight > viewportHeight - 16 && right + cardWidth < viewportWidth - 16) {
    left = right;
    top = Math.max(16, Math.min(viewportHeight - cardHeight - 16, targetRect.top));
  } else if (below + cardHeight > viewportHeight - 16 && leftSide > 16) {
    left = leftSide;
    top = Math.max(16, Math.min(viewportHeight - cardHeight - 16, targetRect.top));
  }

  guideCard.style.width = `${cardWidth}px`;
  guideCard.style.left = `${left}px`;
  guideCard.style.top = `${top}px`;
}

function updateGuidePosition() {
  if (!guideOverlay?.classList.contains('active')) return;
  const step = activeGuideSteps[currentGuideStep];
  if (!step) {
    closeGuide();
    return;
  }
  const target = getGuideTarget(step);
  if (!target) {
    closeGuide();
    return;
  }
  const rect = target.getBoundingClientRect();
  const padding = 10;
  const width = Math.max(72, rect.width + padding * 2);
  const height = Math.max(48, rect.height + padding * 2);
  guideSpotlight.style.left = `${Math.max(8, Math.min(window.innerWidth - 80, rect.left - padding))}px`;
  guideSpotlight.style.top = `${Math.max(8, Math.min(window.innerHeight - 56, rect.top - padding))}px`;
  guideSpotlight.style.width = `${Math.min(window.innerWidth - 16, width)}px`;
  guideSpotlight.style.height = `${Math.min(window.innerHeight - 16, height)}px`;
  placeGuideCard(rect);
}

function showGuideStep(index) {
  currentGuideStep = Math.max(0, Math.min(index, activeGuideSteps.length - 1));
  const step = activeGuideSteps[currentGuideStep];
  if (!step) {
    closeGuide();
    return;
  }
  step.before?.();
  guideStepCount.textContent = `${currentGuideStep + 1} / ${activeGuideSteps.length}`;
  guideTitle.textContent = step.title;
  guideText.textContent = step.text;
  guidePrev.disabled = currentGuideStep === 0;
  guideNext.textContent = currentGuideStep === activeGuideSteps.length - 1 ? 'Terminer' : 'Suivant';
  requestAnimationFrame(() => {
    const target = getGuideTarget(step);
    if (!target) {
      closeGuide();
      return;
    }
    target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
    requestAnimationFrame(updateGuidePosition);
  });
}

function getGuideSteps(type) {
  if (type === 'onboarding') return ONBOARDING_GUIDE_STEPS;
  const welcomeVisible = welcomePanel && !welcomePanel.classList.contains('hidden') && welcomePanel.offsetParent !== null;
  const steps = welcomeVisible ? PUBLIC_GUIDE_STEPS : PUBLIC_GUIDE_STEPS.slice(1);
  return steps
    .map(step => {
      if (step.selector !== '#welcomeAccount') return step;
      if (state.user) return null;
      return welcomeVisible
        ? step
        : {
            ...step,
            selector: '#btnAccount',
            title: 'Créer ton compte',
            text: 'Ouvre le compte pour sauvegarder tes missions, ton serveur et tes offres.'
          };
    })
    .filter(Boolean)
    .filter(isGuideStepVisible);
}

function openGuide(options = {}) {
  const type = typeof options === 'string' ? options : options.type;
  const startIndex = typeof options === 'number' ? options : options.startIndex || 0;
  activeGuideSteps = getGuideSteps(type);
  if (!activeGuideSteps.length) return;
  guideOverlay?.classList.add('active');
  guideOverlay?.setAttribute('aria-hidden', 'false');
  closeGuideListeners();
  guideResizeHandler = () => updateGuidePosition();
  window.addEventListener('resize', guideResizeHandler);
  window.addEventListener('scroll', guideResizeHandler, true);
  showGuideStep(startIndex);
}

function closeGuide() {
  guideOverlay?.classList.remove('active');
  guideOverlay?.setAttribute('aria-hidden', 'true');
  closeGuideListeners();
}

function closeGuideListeners() {
  if (guideResizeHandler) {
    window.removeEventListener('resize', guideResizeHandler);
    window.removeEventListener('scroll', guideResizeHandler, true);
    guideResizeHandler = null;
  }
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  if (btnTheme) {
    const label = state.theme === 'light' ? 'Mode sombre' : 'Mode clair';
    btnTheme.setAttribute('aria-label', label);
    btnTheme.setAttribute('title', label);
    btnTheme.dataset.state = state.theme;
  }
}

function applyPerformanceMode() {
  document.documentElement.classList.toggle('performance-mode', state.performanceMode);
  if (btnPerformance) {
    const label = state.performanceMode ? 'Mode visuel' : 'Mode fluide';
    btnPerformance.setAttribute('aria-label', label);
    btnPerformance.setAttribute('title', label);
    btnPerformance.dataset.state = state.performanceMode ? 'fluid' : 'visual';
  }
}

function switchTab(tabName) {
  if (tabName === 'admin' && !isAdminUser(state.user)) return;
  if (tabName === 'profile' && !state.user) return;

  tabButtons.forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  state.currentTab = tabName;

  listView.classList.toggle('hidden', tabName !== 'list');
  smartObjectives?.classList.toggle('hidden', tabName !== 'list');
  exchangeView.classList.toggle('hidden', tabName !== 'exchange');
  activityView.classList.toggle('hidden', tabName !== 'activity');
  profileView.classList.toggle('hidden', tabName !== 'profile');
  adminView.classList.toggle('hidden', tabName !== 'admin');

  if (tabName === 'exchange') exchangeComp.renderExchange();
  if (tabName === 'activity') activityComp.renderActivity();
  if (tabName === 'profile') profileComp.renderProfile();
  if (tabName === 'admin') adminComp.renderAdmin();
}

function setListFilters(updates = {}) {
  state.selectedStep = updates.selectedStep ?? null;
  state.zone = updates.zone ?? 'all';
  state.subzone = updates.subzone ?? 'all';
  state.status = updates.status ?? state.status;
  state.type = updates.type ?? state.type;
  if (filterType) filterType.value = state.type;
  if (filterZone) filterZone.value = state.zone;
  populateSubzoneFilter();
  if (filterSubzone) filterSubzone.value = state.subzone;
  statusPills.querySelectorAll('.status-pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.status === state.status);
  });
  switchTab('list');
  renderQuestSteps();
  render();
  smartObjectives?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function getSmartObjectives() {
  const missing = ALL_MONSTERS.filter(monster => !state.owned.has(monster.id));
  const missingArchis = missing.filter(monster => monster.type === 'archi');
  const objectives = [];

  const stepTargets = Array.from({ length: TOTAL_STEPS }, (_, index) => {
    const step = index + 1;
    const monsters = ALL_MONSTERS.filter(monster => monster.step === step);
    const owned = monsters.filter(monster => state.owned.has(monster.id)).length;
    const remaining = monsters.length - owned;
    return {
      step,
      total: monsters.length,
      owned,
      remaining,
      pct: monsters.length ? owned / monsters.length : 0
    };
  })
    .filter(item => item.total && item.remaining > 0)
    .sort((a, b) => b.pct - a.pct || a.remaining - b.remaining)[0];

  if (stepTargets) {
    objectives.push({
      type: 'step',
      eyebrow: 'Étape proche',
      title: `Finir l'étape ${stepTargets.step}`,
      detail: `${stepTargets.remaining} capture${stepTargets.remaining > 1 ? 's' : ''} restante${stepTargets.remaining > 1 ? 's' : ''}`,
      action: 'Voir',
      dataset: { step: stepTargets.step }
    });
  }

  const sectors = new Map();
  missingArchis.forEach(monster => {
    const zones = getMonsterZones(monster.id);
    const subzones = getMonsterSubzones(monster.id);
    const zone = zones[0] || 'Zone inconnue';
    const subzone = subzones[0] || '';
    const key = `${zone}:::${subzone}`;
    const current = sectors.get(key) || { zone, subzone, count: 0 };
    current.count += 1;
    sectors.set(key, current);
  });
  const bestSector = [...sectors.values()].sort((a, b) => b.count - a.count || a.zone.localeCompare(b.zone, 'fr'))[0];
  if (bestSector) {
    objectives.push({
      type: 'sector',
      eyebrow: 'Route de farm',
      title: bestSector.subzone || bestSector.zone,
      detail: `${bestSector.count} archi${bestSector.count > 1 ? 's' : ''} manquant${bestSector.count > 1 ? 's' : ''}`,
      action: 'Filtrer',
      dataset: { zone: bestSector.zone, subzone: bestSector.subzone }
    });
  }

  const priceTargets = missingArchis
    .map(monster => ({ monster, stat: state.priceStats?.get(monster.id) }))
    .filter(item => item.stat?.avg)
    .sort((a, b) => b.stat.avg - a.stat.avg)[0];
  if (priceTargets) {
    objectives.push({
      type: 'price',
      eyebrow: 'Opportunité',
      title: priceTargets.monster.name,
      detail: `${formatKamas(priceTargets.stat.avg)} moyen`,
      action: 'Prix',
      dataset: { monster: priceTargets.monster.id }
    });
  }

  if (state.server) {
    objectives.push({
      type: 'market',
      eyebrow: 'Marché',
      title: 'Offres utiles',
      detail: 'Afficher les offres liées à tes manquants',
      action: 'Ouvrir',
      dataset: { market: 'missing' }
    });
  }

  return objectives.slice(0, 4);
}

function renderSmartObjectives() {
  if (!smartObjectives) return;
  if (state.currentTab !== 'list') {
    smartObjectives.classList.add('hidden');
    return;
  }
  const objectives = getSmartObjectives();
  if (!objectives.length) {
    smartObjectives.innerHTML = '';
    smartObjectives.classList.add('hidden');
    return;
  }
  smartObjectives.classList.remove('hidden');
  smartObjectives.innerHTML = `
    <div class="container smart-objectives__inner">
      <div class="smart-objectives__title">
        <span>Objectifs</span>
        <strong>À faire maintenant</strong>
      </div>
      <div class="smart-objectives__list">
        ${objectives.map(objective => `
          <button class="smart-objective smart-objective--${objective.type}" type="button"
            ${objective.dataset.step ? `data-step="${objective.dataset.step}"` : ''}
            ${objective.dataset.zone ? `data-zone="${escapeHtml(objective.dataset.zone)}"` : ''}
            ${objective.dataset.subzone ? `data-subzone="${escapeHtml(objective.dataset.subzone)}"` : ''}
            ${objective.dataset.monster ? `data-monster="${objective.dataset.monster}"` : ''}
            ${objective.dataset.market ? `data-market="${objective.dataset.market}"` : ''}>
            <span>${escapeHtml(objective.eyebrow)}</span>
            <strong>${escapeHtml(objective.title)}</strong>
            <small>${escapeHtml(objective.detail)}</small>
            <em>${escapeHtml(objective.action)}</em>
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

// Filter logic
function getFiltered() {
  return ALL_MONSTERS.filter(m => {
    if (state.selectedStep && m.step !== state.selectedStep) return false;
    if (state.type !== 'all' && m.type !== state.type) return false;
    if (state.zone === 'unknown' && getMonsterZones(m.id).length) return false;
    if (state.zone && state.zone !== 'all' && state.zone !== 'unknown' && !getMonsterZones(m.id).includes(state.zone)) return false;
    if (state.subzone && state.subzone !== 'all' && !getMonsterSubzones(m.id).includes(state.subzone)) return false;
    if (state.search && !m.name.toLowerCase().includes(state.search)) return false;
    const isOwned = state.owned.has(m.id);
    if (state.status === 'owned' && !isOwned) return false;
    if (state.status === 'missing' && isOwned) return false;
    return true;
  });
}

// Render grid
function render() {
  renderSmartObjectives();
  const filtered = getFiltered();
  if (filtered.length === 0) {
    grid.innerHTML = '<div class="grid--empty"><p>Aucun résultat</p></div>';
    return;
  }
  grid.innerHTML = filtered.map(m => {
    const priceStat = state.priceStats?.get(Number(m.id));
    const zoneMeta = getMonsterZoneMeta(m.id);
    const primaryZone = getMonsterPrimaryZone(m.id);
    const primarySubzone = getMonsterPrimarySubzone(m.id);
    const locationLabel = primarySubzone ? `${primaryZone} · ${primarySubzone}` : primaryZone;
    const sourceLabel = zoneMeta?.dofusdbId ? `DofusDB #${zoneMeta.dofusdbId}` : 'Donnée locale';
    return `
    <article class="card ${state.owned.has(m.id) ? 'owned' : ''} card--${m.type}" data-id="${m.id}">
      <div class="card__image-wrapper">
${m.img ? `<img class="card__image" src="${m.img}" alt="${escapeHtml(m.name)}" onerror="this.src='/assets/placeholder.png'" loading="lazy">` : `<div class="card__image placeholder"><span>${escapeHtml(m.name.substring(0, 2).toUpperCase())}</span></div>`}
        <div class="card__type-badge">${escapeHtml(m.type.toUpperCase())}</div>
        ${priceStat ? `<div class="card__price-badge" title="Prix moyen communautaire"><span class="kamas-icon" aria-hidden="true">k</span>${formatKamas(priceStat.avg)}</div>` : ''}
        ${m.type === 'archi' ? `
          <button class="card__price-action" type="button" data-monster-id="${m.id}" aria-label="Ajouter un prix moyen pour ${escapeHtml(m.name)}" title="Ajouter un prix moyen">
            <i data-lucide="plus" aria-hidden="true"></i>
          </button>
        ` : ''}
      </div>
      <div class="card__check">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>
      <div class="card__content">
        <h3 class="card__name" title="${escapeHtml(m.name)}">${escapeHtml(m.name)}</h3>
        <span class="card__step">Étape ${m.step}</span>
        <span class="card__zone" title="${escapeHtml(locationLabel)}">${escapeHtml(locationLabel)}</span>
        <span class="card__source" title="Donnée de zone vérifiée">${escapeHtml(sourceLabel)}</span>
      </div>
    </article>
  `;
  }).join('');

  createIcons({
    icons: LUCIDE_ICONS,
    attrs: {
      'stroke-width': 2.25,
      width: 18,
      height: 18
    }
  });

  grid.querySelectorAll('.card__price-action').forEach(button => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openPriceFormForMonster(Number(button.dataset.monsterId));
    });
  });

  grid.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id);
      if (state.user) {
        state.owned = toggleOwned(id, VALID_MONSTER_IDS);
      } else {
        toggleGuestOwned(id);
      }
      card.classList.toggle('owned');
      updateProgress();
      renderQuestSteps();
      renderMissionSwitcher();
      if (state.user) pushToCloud(state.user, state.owned, VALID_MONSTER_IDS);
    });
  });
}

function openPriceFormForMonster(monsterId) {
  switchTab('activity');
  window.setTimeout(() => {
    activityComp?.openPriceForm?.(monsterId);
  }, 40);
}

// Auth and Exchange rendering logic moved to components

function updateProgress() {
  const owned = state.owned.size;
  const ownedBosses = ALL_MONSTERS.filter(monster => monster.type === 'boss' && state.owned.has(monster.id)).length;
  const ownedArchis = ALL_MONSTERS.filter(monster => monster.type === 'archi' && state.owned.has(monster.id)).length;
  const pct = TOTAL_COUNT > 0 ? (owned / TOTAL_COUNT) * 100 : 0;
  progressCount.textContent = `${owned} / ${TOTAL_COUNT}`;
  if (progressBreakdown) {
    progressBreakdown.innerHTML = `
      <span>Boss <strong>${ownedBosses} / ${BOSS_COUNT}</strong></span>
      <span>Archis <strong>${ownedArchis} / ${ARCHI_COUNT}</strong></span>
    `;
  }
  progressFill.style.width = `${pct}%`;
  renderMissionSwitcher();
}

init();
