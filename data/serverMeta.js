export const SERVER_META = {
  'Draconiros (Mono)': {
    shortName: 'Draconiros',
    tag: 'MONO',
    icon: 'DR',
    tone: 'emerald',
    description: 'Mono-compte international'
  },
  'Tal Kasha': {
    shortName: 'Tal Kasha',
    tag: 'INT',
    icon: 'TK',
    tone: 'sand',
    description: 'International multi-compte'
  },
  Imagiro: {
    shortName: 'Imagiro',
    tag: 'FR',
    icon: 'IM',
    tone: 'sky',
    description: 'Serveur francophone'
  },
  Orukam: {
    shortName: 'Orukam',
    tag: 'FR',
    icon: 'OR',
    tone: 'ruby',
    description: 'Serveur francophone'
  },
  Tylezia: {
    shortName: 'Tylezia',
    tag: 'FR',
    icon: 'TY',
    tone: 'violet',
    description: 'Serveur francophone'
  },
  Lukino: {
    shortName: 'Lukino',
    tag: 'TEMP',
    icon: 'LU',
    tone: 'amber',
    description: 'Serveur aventure'
  },
  'Ombre (Epique)': {
    shortName: 'Ombre',
    tag: 'EPIQUE',
    icon: 'OM',
    tone: 'obsidian',
    description: 'Serveur epique'
  },
  Oshimo: {
    shortName: 'Oshimo',
    tag: 'TOUCH',
    icon: 'OS',
    tone: 'teal',
    description: 'Serveur Touch'
  },
  Herdegrize: {
    shortName: 'Herdegrize',
    tag: 'TOUCH',
    icon: 'HE',
    tone: 'iron',
    description: 'Serveur Touch'
  },
  'Terra Cogita': {
    shortName: 'Terra Cogita',
    tag: 'TOUCH',
    icon: 'TC',
    tone: 'leaf',
    description: 'Serveur Touch'
  }
};

export function getServerMeta(server) {
  return SERVER_META[server] || {
    shortName: server || 'Serveur',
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
