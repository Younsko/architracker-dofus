export const CONTACT_TYPES = [
  { value: 'discord', label: 'Discord' },
  { value: 'game', label: 'Pseudo jeu' },
  { value: 'mail', label: 'Mail' },
  { value: 'other', label: 'Autre' }
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeContact(value) {
  return String(value || '').trim();
}

function isKnownType(type) {
  return CONTACT_TYPES.some(item => item.value === type);
}

export function getContactMeta(value, explicitType = '') {
  const contact = normalizeContact(value);
  const lowered = contact.toLowerCase();
  const selectedType = isKnownType(explicitType) ? explicitType : '';

  if (!contact) {
    return {
      type: 'none',
      label: 'Contact non renseigné',
      value: '',
      icon: '?'
    };
  }

  if (selectedType === 'discord' || (!selectedType && (lowered.includes('discord') || lowered.includes('#') || lowered.startsWith('@')))) {
    return {
      type: 'discord',
      label: 'Discord',
      value: contact.replace(/^discord\s*[:\-]?\s*/i, ''),
      icon: 'discord'
    };
  }

  if (selectedType === 'mail' || (!selectedType && lowered.includes('@'))) {
    return {
      type: 'mail',
      label: 'Mail',
      value: contact,
      icon: '@'
    };
  }

  if (selectedType === 'other') {
    return {
      type: 'other',
      label: 'Contact',
      value: contact,
      icon: '...'
    };
  }

  return {
    type: 'game',
    label: 'Pseudo jeu',
    value: contact,
    icon: 'ig'
  };
}

export function renderContactChip(value, options = {}) {
  const meta = getContactMeta(value, options.type || '');
  const compact = options.compact ? ' contact-chip--compact' : '';
  const icon = meta.icon === 'discord'
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.7 8.8c-.7 0-1.2.6-1.2 1.4s.5 1.4 1.2 1.4 1.2-.6 1.2-1.4-.5-1.4-1.2-1.4Zm6.6 0c-.7 0-1.2.6-1.2 1.4s.5 1.4 1.2 1.4 1.2-.6 1.2-1.4-.5-1.4-1.2-1.4Z"/><path d="M18.8 5.2A15.8 15.8 0 0 0 15 4l-.2.4c1.3.4 1.9.9 1.9.9a12.5 12.5 0 0 0-9.4 0s.7-.6 2-.9L9 4a15.8 15.8 0 0 0-3.8 1.2C2.8 8.8 2.1 12.4 2.4 16c1.6 1.2 3.2 1.9 4.7 2.3l1-1.3c-.5-.2-1-.4-1.5-.7l.4-.3c2.9 1.3 6.1 1.3 9 0l.4.3c-.5.3-1 .5-1.5.7l1 1.3c1.6-.4 3.1-1.1 4.7-2.3.4-4.2-.7-7.8-2.8-10.8Zm-10 8.8c-1.5 0-2.8-1.4-2.8-3.1s1.2-3.1 2.8-3.1 2.8 1.4 2.8 3.1S10.3 14 8.8 14Zm6.4 0c-1.5 0-2.8-1.4-2.8-3.1s1.2-3.1 2.8-3.1S18 9.2 18 10.9 16.8 14 15.2 14Z"/></svg>`
    : escapeHtml(meta.icon.toUpperCase());

  return `
    <span class="contact-chip contact-chip--${escapeHtml(meta.type)}${compact}" title="${escapeHtml(meta.label)}">
      <span class="contact-chip__icon">${icon}</span>
      <span class="contact-chip__text">
        <small>${escapeHtml(meta.label)}</small>
        <strong>${escapeHtml(meta.value || meta.label)}</strong>
      </span>
    </span>
  `;
}
