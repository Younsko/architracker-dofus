export const SERVER_META = {
  'Draconiros (Mono)': {
    shortName: 'Draconiros',
    title: 'DRACONIROS',
    tag: 'CLASSIQUE MONOCOMPTE',
    icon: 'DR',
    tone: 'emerald',
    description: 'Serveur monocompte permanent',
    family: 'Permanent',
    population: 'Recommandé'
  },
  Dakal: {
    shortName: 'Dakal',
    title: 'DAKAL',
    tag: 'PIONNIER MONOCOMPTE',
    icon: 'DA',
    tone: 'leaf',
    description: 'Serveur pionnier monocompte',
    family: 'Pionnier',
    population: 'Recommandé'
  },
  Mikhal: {
    shortName: 'Mikhal',
    title: 'MIKHAL',
    tag: 'PIONNIER MONOCOMPTE',
    icon: 'MI',
    tone: 'ruby',
    description: 'Serveur pionnier monocompte',
    family: 'Pionnier',
    population: 'Actif'
  },
  Kourial: {
    shortName: 'Kourial',
    title: 'KOURIAL',
    tag: 'PIONNIER MONOCOMPTE',
    icon: 'KO',
    tone: 'amber',
    description: 'Serveur pionnier monocompte',
    family: 'Pionnier',
    population: 'Actif'
  },
  'Tal Kasha': {
    shortName: 'Tal Kasha',
    title: 'TAL KASHA',
    tag: 'INT',
    icon: 'TK',
    tone: 'sand',
    description: 'International multi-compte'
  },
  Imagiro: {
    shortName: 'Imagiro',
    title: 'IMAGIRO',
    tag: 'FR',
    icon: 'IM',
    tone: 'sky',
    description: 'Serveur francophone'
  },
  Orukam: {
    shortName: 'Orukam',
    title: 'ORUKAM',
    tag: 'FR',
    icon: 'OR',
    tone: 'ruby',
    description: 'Serveur francophone'
  },
  'Hell Mina': {
    shortName: 'Hell Mina',
    title: 'HELL MINA',
    tag: 'FR',
    icon: 'HM',
    tone: 'obsidian',
    description: 'Serveur francophone',
    family: 'Classique',
    population: 'Actif'
  },
  Brial: {
    shortName: 'Brial',
    title: 'BRIAL',
    tag: 'FR',
    icon: 'BR',
    tone: 'iron',
    description: 'Serveur francophone',
    family: 'Classique',
    population: 'Actif'
  },
  Salar: {
    shortName: 'Salar',
    title: 'SALAR',
    tag: 'FR',
    icon: 'SA',
    tone: 'teal',
    description: 'Serveur francophone',
    family: 'Classique',
    population: 'Actif'
  },
  Rafal: {
    shortName: 'Rafal',
    title: 'RAFAL',
    tag: 'FR',
    icon: 'RA',
    tone: 'sky',
    description: 'Serveur francophone',
    family: 'Classique',
    population: 'Actif'
  },
  Tylezia: {
    shortName: 'Tylezia',
    title: 'TYLEZIA',
    tag: 'FR',
    icon: 'TY',
    tone: 'violet',
    description: 'Serveur francophone'
  },
  Lukino: {
    shortName: 'Lukino',
    title: 'LUKINO',
    tag: 'TEMP',
    icon: 'LU',
    tone: 'amber',
    description: 'Serveur aventure'
  },
  'Ombre (Epique)': {
    shortName: 'Ombre',
    title: 'OMBRE',
    tag: 'ÉPIQUE',
    icon: 'OM',
    tone: 'obsidian',
    description: 'Serveur epique'
  },
  Oshimo: {
    shortName: 'Oshimo',
    title: 'OSHIMO',
    tag: 'TOUCH',
    icon: 'OS',
    tone: 'teal',
    description: 'Serveur Touch'
  },
  Herdegrize: {
    shortName: 'Herdegrize',
    title: 'HERDEGRIZE',
    tag: 'TOUCH',
    icon: 'HE',
    tone: 'iron',
    description: 'Serveur Touch'
  },
  'Terra Cogita': {
    shortName: 'Terra Cogita',
    title: 'TERRA COGITA',
    tag: 'TOUCH',
    icon: 'TC',
    tone: 'leaf',
    description: 'Serveur Touch'
  }
};

export function getServerMeta(server) {
  return SERVER_META[server] || {
    shortName: server || 'Serveur',
    title: String(server || 'Serveur').toUpperCase(),
    tag: 'DOFUS',
    icon: String(server || '?').slice(0, 2).toUpperCase(),
    tone: 'sand',
    description: 'Serveur Dofus'
  };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderServerBadge(server, options = {}) {
  const meta = getServerMeta(server);
  const compact = options.compact ? ' server-badge--compact' : '';
  return `
    <span class="server-badge server-badge--${escapeHtml(meta.tone)}${compact}" title="${escapeHtml(meta.description)}">
      <span class="server-badge__crest">${escapeHtml(meta.icon)}</span>
      <span class="server-badge__text">
        <strong>${escapeHtml(meta.shortName)}</strong>
        <small>${escapeHtml(meta.tag)}</small>
      </span>
    </span>
  `;
}

export function renderServerCard(server, selectedServer = '') {
  const meta = getServerMeta(server);
  const selected = server === selectedServer ? ' active' : '';
  const recommended = meta.population === 'Recommandé' ? '<span class="server-card__recommended">Recommandé</span>' : '';
  return `
    <button class="server-card server-card--${escapeHtml(meta.tone)}${selected}" type="button" data-server="${escapeHtml(server)}" title="${escapeHtml(meta.description)}">
      ${recommended}
      <span class="server-card__top">
        <span class="server-card__crest">${escapeHtml(meta.icon)}</span>
        <span>
          <strong>${escapeHtml(meta.title || meta.shortName)}</strong>
          <small>${escapeHtml(meta.tag)}</small>
        </span>
      </span>
      <span class="server-card__art" aria-hidden="true"></span>
      <span class="server-card__footer">
        <span>${escapeHtml(meta.family || 'DOFUS')}</span>
        <span>${escapeHtml(meta.population || 'Actif')}</span>
      </span>
    </button>
  `;
}
