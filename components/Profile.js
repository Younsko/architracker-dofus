import { DEFAULT_PROFILE, getProfile, saveProfile } from '../data/profile.js';
import { renderServerBadge } from '../data/serverMeta.js';
import { getLocalMissions, getOwnedIds, updateMissionDetails } from '../data/storage.js';
import { CONTACT_TYPES, renderContactChip } from '../data/contact.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pct(value, total) {
  return total ? Math.round((value / total) * 100) : 0;
}

function avatarSrc(value) {
  return String(value || '').startsWith('data:image/') ? value : '/logo.png';
}

function normalizeContacts(profile) {
  const contacts = Array.isArray(profile?.contacts) ? profile.contacts : [];
  const normalized = contacts
    .map(contact => ({
      type: CONTACT_TYPES.some(type => type.value === contact.type) ? contact.type : 'discord',
      value: String(contact.value || '').trim()
    }))
    .filter(contact => contact.value);

  if (normalized.length) return normalized.slice(0, 4);
  if (profile?.contact) {
    return [{ type: profile.contact_type || 'discord', value: profile.contact }];
  }
  return [{ type: 'discord', value: '' }];
}

function compressAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Image invalide.'));
      return;
    }

    const image = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      image.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const scale = Math.max(size / image.width, size / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        canvas.width = size;
        canvas.height = size;
        ctx.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
        resolve(canvas.toDataURL('image/webp', 0.78));
      };
      image.onerror = () => reject(new Error('Image illisible.'));
      image.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Lecture impossible.'));
    reader.readAsDataURL(file);
  });
}

export function setupProfileComponent(state, elements, allMonsters, servers) {
  const { profileView, profilePanel, profileSaveStatus } = elements;
  const validMonsterIds = new Set(allMonsters.map(monster => monster.id));

  function countValidOwned(ids) {
    return Array.isArray(ids)
      ? ids.map(id => Number(id)).filter(id => validMonsterIds.has(id)).length
      : state.owned.size;
  }

  function setStatus(message = '', tone = '') {
    if (profileSaveStatus) profileSaveStatus.textContent = '';
    const inline = document.getElementById('profileInlineStatus');
    if (!inline) return;
    inline.textContent = message;
    inline.dataset.tone = tone;
  }

  function renderPrompt() {
    profilePanel.innerHTML = `
      <div class="profile-empty">
        <h2>Profil</h2>
        <p>Connecte-toi pour synchroniser tes missions et publier des offres.</p>
        <button class="btn btn--primary" id="profileLoginBtn">Se connecter</button>
      </div>
    `;
    document.getElementById('profileLoginBtn')?.addEventListener('click', () => {
      document.getElementById('authModal')?.classList.add('active');
    });
  }

  function renderContactRows(contacts) {
    return contacts.map((contact, index) => `
      <div class="contact-row">
        <select name="contact_type" aria-label="Type de contact">
          ${CONTACT_TYPES.map(type => `<option value="${escapeHtml(type.value)}" ${contact.type === type.value ? 'selected' : ''}>${escapeHtml(type.label)}</option>`).join('')}
        </select>
        <input name="contact_value" maxlength="64" value="${escapeHtml(contact.value)}" placeholder="discord, pseudo jeu..." ${index === 0 ? 'required' : ''}>
        <button class="contact-row__remove" type="button" aria-label="Retirer le contact" ${contacts.length <= 1 ? 'disabled' : ''}>x</button>
      </div>
    `).join('');
  }

  function readContacts(formEl) {
    return [...formEl.querySelectorAll('.contact-row')]
      .map(row => ({
        type: row.querySelector('[name="contact_type"]')?.value || 'discord',
        value: row.querySelector('[name="contact_value"]')?.value || ''
      }))
      .map(contact => ({ ...contact, value: contact.value.trim() }))
      .filter(contact => contact.value)
      .slice(0, 4);
  }

  function renderForm(profile) {
    const merged = { ...DEFAULT_PROFILE, ...profile, is_public: false };
    const ownedCount = state.owned?.size ?? countValidOwned(profile?.owned_ids);
    const completion = pct(ownedCount, allMonsters.length);
    const mission = state.missions?.find(item => item.id === state.activeMissionId);
    const missionName = mission?.name || 'Ocre principale';
    const missionServer = mission?.server || merged.server;
    let selectedAvatar = merged.avatar || 'dofus-ocre';
    let contacts = normalizeContacts(merged);
    const setupNotice = state.profileSetupRequired
      ? `
        <div class="profile-setup-notice">
          <strong>Setup requis</strong>
          <span>Ajoute pseudo, serveur et contact.</span>
        </div>
      `
      : '';

    profilePanel.innerHTML = `
      ${setupNotice}
      <form id="profileForm" class="profile-shell">
        <section class="profile-card profile-card--editor">
          <button class="profile-avatar-button" id="profileAvatarButton" type="button" aria-label="Changer la photo">
            <img class="profile-logo" id="profileAvatarPreview" src="${escapeHtml(avatarSrc(selectedAvatar))}" alt="" width="72" height="72">
            <span>Changer</span>
          </button>
          <input class="sr-only" type="file" id="profileAvatarInput" accept="image/png,image/jpeg,image/webp">

          <div class="profile-card__main">
            <input class="profile-name-input" name="display_name" maxlength="32" value="${escapeHtml(merged.display_name || '')}" placeholder="Pseudo" required>
            <div class="profile-card__meta">
              ${missionServer ? renderServerBadge(missionServer, { compact: true }) : '<span class="profile-muted">Serveur requis</span>'}
              ${contacts.filter(contact => contact.value).map(contact => renderContactChip(contact.value, { compact: true, type: contact.type })).join('')}
            </div>
          </div>

          <div class="profile-progress">
            <span>${ownedCount}/${allMonsters.length}</span>
            <strong>${completion}%</strong>
            <div><i style="width:${completion}%"></i></div>
          </div>
        </section>

        <section class="profile-form">
          <label>
            Mission
            <input name="mission_name" maxlength="40" value="${escapeHtml(missionName)}" placeholder="Ocre principale" required>
          </label>
          <label>
            Serveur
            <select name="mission_server" required>
              <option value="">Choisir</option>
              ${servers.map(server => `<option value="${escapeHtml(server)}" ${missionServer === server ? 'selected' : ''}>${escapeHtml(server)}</option>`).join('')}
            </select>
          </label>
          <label class="profile-form__wide">
            Contacts
            <div class="contact-list" id="profileContactList">${renderContactRows(contacts)}</div>
            <button class="btn btn--secondary contact-add" id="profileContactAdd" type="button">Ajouter un contact</button>
          </label>
          <label class="profile-form__wide">
            Bio
            <textarea name="bio" maxlength="180" placeholder="Horaires, besoins, note perso...">${escapeHtml(merged.bio || '')}</textarea>
          </label>
          <div class="profile-form__footer">
            <p class="profile-form__status" id="profileInlineStatus"></p>
            <button class="btn btn--primary" type="submit">Enregistrer</button>
          </div>
        </section>
      </form>
    `;

    const formEl = document.getElementById('profileForm');
    const contactList = document.getElementById('profileContactList');

    function rerenderContacts() {
      contactList.innerHTML = renderContactRows(contacts);
    }

    document.getElementById('profileAvatarButton')?.addEventListener('click', () => {
      document.getElementById('profileAvatarInput')?.click();
    });

    document.getElementById('profileAvatarInput')?.addEventListener('change', async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      setStatus('Compression...', '');
      try {
        selectedAvatar = await compressAvatar(file);
        document.getElementById('profileAvatarPreview')?.setAttribute('src', selectedAvatar);
        setStatus('Photo prete.', 'ok');
      } catch (error) {
        setStatus(error.message, 'error');
      }
    });

    document.getElementById('profileContactAdd')?.addEventListener('click', () => {
      contacts = readContacts(formEl);
      if (contacts.length >= 4) {
        setStatus('4 contacts max.', 'error');
        return;
      }
      contacts.push({ type: 'discord', value: '' });
      rerenderContacts();
    });

    contactList?.addEventListener('click', (event) => {
      const remove = event.target.closest('.contact-row__remove');
      if (!remove || remove.disabled) return;
      const rows = [...contactList.querySelectorAll('.contact-row')];
      const index = rows.indexOf(remove.closest('.contact-row'));
      contacts = readContacts(formEl);
      contacts.splice(index, 1);
      if (!contacts.length) contacts = [{ type: 'discord', value: '' }];
      rerenderContacts();
    });

    formEl?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const contactValues = readContacts(event.currentTarget);
      if (!contactValues.length) {
        setStatus('Contact requis.', 'error');
        return;
      }

      setStatus('Enregistrement...', '');
      try {
        const mission = await updateMissionDetails(state.activeMissionId, {
          name: form.get('mission_name'),
          server: form.get('mission_server')
        }, validMonsterIds, state.user);

        if (mission) {
          state.missions = getLocalMissions(validMonsterIds);
          state.activeMissionId = mission.id;
          state.owned = getOwnedIds(validMonsterIds);
          state.server = mission.server || '';
          localStorage.setItem('dofus_server', state.server);
          window.dispatchEvent(new CustomEvent('architracker:missions-changed'));
        }

        state.profile = await saveProfile(state.user, {
          display_name: form.get('display_name'),
          server: form.get('mission_server'),
          contacts: contactValues,
          contact: contactValues[0]?.value,
          contact_type: contactValues[0]?.type,
          bio: form.get('bio'),
          avatar: selectedAvatar,
          is_public: false
        });
        state.profileSetupRequired = false;
        renderForm(state.profile);
        setStatus('Profil enregistre.', 'ok');
      } catch (error) {
        setStatus(`Erreur : ${error.message}`, 'error');
      }
    });
  }

  async function renderPublicProfiles() {
    return;
  }

  async function renderProfile() {
    if (!profileView) return;
    if (!state.user) {
      renderPrompt();
      return;
    }

    profilePanel.innerHTML = '<div class="profile-card">Chargement...</div>';
    if (profileSaveStatus) profileSaveStatus.textContent = '';
    try {
      state.profile = await getProfile(state.user.id);
      renderForm(state.profile || DEFAULT_PROFILE);
    } catch (error) {
      profilePanel.innerHTML = `<div class="profile-card">Impossible de charger le profil : ${escapeHtml(error.message)}</div>`;
    }
  }

  return { renderProfile, renderPublicProfiles };
}
