import { DEFAULT_PROFILE, getProfile, saveProfile } from '../data/profile.js';
import { renderServerBadge } from '../data/serverMeta.js';
import { getLocalMissions, getOwnedIds, updateMissionDetails } from '../data/storage.js';
import { CONTACT_TYPES } from '../data/contact.js';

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

function compressAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Choisis une image valide.'));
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
      image.onerror = () => reject(new Error('Image impossible a charger.'));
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

  function renderPrompt() {
    profilePanel.innerHTML = `
      <div class="profile-empty">
        <h2>Ton profil joueur</h2>
        <p>Connecte-toi pour régler ton pseudo, ton serveur et ton contact.</p>
        <button class="btn btn--primary" id="profileLoginBtn">Se connecter</button>
      </div>
    `;
    document.getElementById('profileLoginBtn')?.addEventListener('click', () => {
      document.getElementById('authModal')?.classList.add('active');
    });
  }

  function renderForm(profile) {
    const merged = { ...DEFAULT_PROFILE, ...profile, is_public: false };
    const ownedCount = state.owned?.size ?? countValidOwned(profile?.owned_ids);
    const completion = pct(ownedCount, allMonsters.length);
    const mission = state.missions?.find(item => item.id === state.activeMissionId);
    const missionName = mission?.name || 'Ocre principale';
    const missionServer = mission?.server || merged.server;
    let selectedAvatar = merged.avatar || 'dofus-ocre';
    const setupNotice = state.profileSetupRequired
      ? `
        <div class="profile-setup-notice">
          <strong>Finalise ton profil</strong>
          <span>Ta progression est conservee. Ajoute ton pseudo, ton serveur et ton contact pour activer proprement les missions et les echanges.</span>
        </div>
      `
      : '';

    profilePanel.innerHTML = `
      ${setupNotice}
      <div class="profile-card profile-card--editor">
        <div class="profile-card__hero">
          <img class="profile-logo" id="profileAvatarPreview" src="${escapeHtml(avatarSrc(selectedAvatar))}" alt="" width="56" height="56">
          <div>
            <h2>${escapeHtml(merged.display_name || 'Joueur')}</h2>
            <p>${escapeHtml(missionName)}${merged.bio ? ` - ${escapeHtml(merged.bio)}` : ''}</p>
            ${missionServer ? renderServerBadge(missionServer) : '<span class="profile-muted">Aucun serveur choisi</span>'}
          </div>
        </div>
        <div class="profile-progress">
          <span>${ownedCount}/${allMonsters.length} captures</span>
          <strong>${completion}%</strong>
          <div><i style="width:${completion}%"></i></div>
        </div>
      </div>

      <form id="profileForm" class="profile-form">
        <label>
          Mission Ocre
          <input name="mission_name" maxlength="40" value="${escapeHtml(missionName)}" placeholder="Ex: Ocre Hbib, Ocre Panda..." required>
        </label>
        <label>
          Serveur de cette mission
          <select name="mission_server" required>
            <option value="">Choisir un serveur</option>
            ${servers.map(server => `<option value="${escapeHtml(server)}" ${missionServer === server ? 'selected' : ''}>${escapeHtml(server)}</option>`).join('')}
          </select>
        </label>
        <label>
          Pseudo
          <input name="display_name" maxlength="32" value="${escapeHtml(merged.display_name || '')}" placeholder="Ex: Younsko" required>
        </label>
        <label>
          Type de contact
          <select name="contact_type">
            ${CONTACT_TYPES.map(type => `<option value="${escapeHtml(type.value)}" ${merged.contact_type === type.value ? 'selected' : ''}>${escapeHtml(type.label)}</option>`).join('')}
          </select>
        </label>
        <label>
          Contact échange
          <input name="contact" maxlength="64" value="${escapeHtml(merged.contact || '')}" placeholder="Discord, pseudo en jeu..." required>
        </label>
        <label class="profile-form__avatar">
          Photo de profil
          <span class="avatar-picker">
            <input type="file" id="profileAvatarInput" accept="image/png,image/jpeg,image/webp">
            <button class="btn btn--secondary" id="profileAvatarReset" type="button">Retirer</button>
          </span>
          <small>Image recadree en 256px et compressee avant sauvegarde.</small>
        </label>
        <label class="profile-form__wide">
          Bio courte
          <textarea name="bio" maxlength="180" placeholder="Tes horaires, ton avancée, tes besoins...">${escapeHtml(merged.bio || '')}</textarea>
        </label>
        <button class="btn btn--primary" type="submit">Enregistrer le profil</button>
      </form>
    `;

    document.getElementById('profileForm')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      profileSaveStatus.textContent = 'Enregistrement...';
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
          contact: form.get('contact'),
          contact_type: form.get('contact_type'),
          bio: form.get('bio'),
          avatar: selectedAvatar,
          is_public: false
        });
        state.profileSetupRequired = false;
        profileSaveStatus.textContent = 'Profil mis à jour.';
        renderForm(state.profile);
      } catch (error) {
        profileSaveStatus.textContent = `Erreur : ${error.message}`;
      }
    });

    document.getElementById('profileAvatarInput')?.addEventListener('change', async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      profileSaveStatus.textContent = 'Compression de la photo...';
      try {
        selectedAvatar = await compressAvatar(file);
        document.getElementById('profileAvatarPreview')?.setAttribute('src', selectedAvatar);
        profileSaveStatus.textContent = 'Photo prete a enregistrer.';
      } catch (error) {
        profileSaveStatus.textContent = `Erreur photo : ${error.message}`;
      }
    });

    document.getElementById('profileAvatarReset')?.addEventListener('click', () => {
      selectedAvatar = 'dofus-ocre';
      document.getElementById('profileAvatarPreview')?.setAttribute('src', '/logo.png');
      const input = document.getElementById('profileAvatarInput');
      if (input) input.value = '';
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

    profilePanel.innerHTML = '<div class="profile-card">Chargement du profil...</div>';
    try {
      state.profile = await getProfile(state.user.id);
      renderForm(state.profile || DEFAULT_PROFILE);
    } catch (error) {
      profilePanel.innerHTML = `<div class="profile-card">Impossible de charger le profil : ${escapeHtml(error.message)}</div>`;
    }
  }

  return { renderProfile, renderPublicProfiles };
}
