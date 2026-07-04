import { DEFAULT_PROFILE, getProfile, saveProfile } from '../data/profile.js';
import { renderServerBadge } from '../data/serverMeta.js';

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

export function setupProfileComponent(state, elements, allMonsters, servers) {
  const { profileView, profilePanel, profileSaveStatus } = elements;
  const avatars = ['dofus-ocre', 'archi-hunter', 'boss-runner', 'merchant'];

  function avatarLabel(avatar) {
    return {
      'dofus-ocre': 'AT',
      'archi-hunter': 'Archi',
      'boss-runner': 'Boss',
      merchant: 'Trade'
    }[avatar] || 'AT';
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
    const ownedCount = Array.isArray(profile?.owned_ids) ? profile.owned_ids.length : state.owned.size;
    const completion = pct(ownedCount, allMonsters.length);

    profilePanel.innerHTML = `
      <div class="profile-card profile-card--editor">
        <div class="profile-card__hero">
          <div class="avatar-token avatar-token--${escapeHtml(merged.avatar)}">${escapeHtml(avatarLabel(merged.avatar))}</div>
          <div>
            <h2>${escapeHtml(merged.display_name || 'Joueur')}</h2>
            <p>${escapeHtml(merged.bio || 'Profil privé ArchiTracker')}</p>
            ${merged.server ? renderServerBadge(merged.server) : '<span class="profile-muted">Aucun serveur choisi</span>'}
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
          Pseudo
          <input name="display_name" maxlength="32" value="${escapeHtml(merged.display_name || '')}" placeholder="Ex: Younsko">
        </label>
        <label>
          Serveur principal
          <select name="server">
            <option value="">Choisir un serveur</option>
            ${servers.map(server => `<option value="${escapeHtml(server)}" ${merged.server === server ? 'selected' : ''}>${escapeHtml(server)}</option>`).join('')}
          </select>
        </label>
        <label>
          Contact échange
          <input name="contact" maxlength="64" value="${escapeHtml(merged.contact || '')}" placeholder="Discord, pseudo en jeu...">
        </label>
        <label>
          Bio courte
          <textarea name="bio" maxlength="180" placeholder="Tes horaires, ton avancée, tes besoins...">${escapeHtml(merged.bio || '')}</textarea>
        </label>
        <div class="avatar-picker" role="radiogroup" aria-label="Avatar">
          ${avatars.map(avatar => `
            <label class="avatar-choice ${merged.avatar === avatar ? 'active' : ''}">
              <input type="radio" name="avatar" value="${avatar}" ${merged.avatar === avatar ? 'checked' : ''}>
              <span class="avatar-token avatar-token--${avatar}">${escapeHtml(avatarLabel(avatar))}</span>
            </label>
          `).join('')}
        </div>
        <p class="profile-privacy-note">Profil privé : ces informations ne sont pas affichées dans un annuaire public.</p>
        <button class="btn btn--primary" type="submit">Enregistrer le profil</button>
      </form>
    `;

    document.getElementById('profileForm')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      profileSaveStatus.textContent = 'Enregistrement...';
      try {
        state.profile = await saveProfile(state.user, {
          display_name: form.get('display_name'),
          server: form.get('server'),
          contact: form.get('contact'),
          bio: form.get('bio'),
          avatar: form.get('avatar'),
          is_public: false
        });
        profileSaveStatus.textContent = 'Profil mis à jour.';
        renderForm(state.profile);
      } catch (error) {
        profileSaveStatus.textContent = `Erreur : ${error.message}`;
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
