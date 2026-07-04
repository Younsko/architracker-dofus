import { DEFAULT_PROFILE, getProfile, getPublicProfiles, saveProfile } from '../data/profile.js';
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
  const { profileView, profilePanel, publicProfiles, profileSaveStatus } = elements;
  const avatars = ['dofus-ocre', 'archi-hunter', 'boss-runner', 'merchant'];

  function avatarLabel(avatar) {
    return {
      'dofus-ocre': 'Ocre',
      'archi-hunter': 'Archi',
      'boss-runner': 'Boss',
      merchant: 'Marchand'
    }[avatar] || 'Ocre';
  }

  function renderPrompt() {
    profilePanel.innerHTML = `
      <div class="profile-empty">
        <h2>Ton profil joueur</h2>
        <p>Connecte-toi pour afficher ton pseudo, ton serveur, ton contact et ta progression proprement.</p>
        <button class="btn btn--primary" id="profileLoginBtn">Se connecter</button>
      </div>
    `;
    document.getElementById('profileLoginBtn')?.addEventListener('click', () => {
      document.getElementById('authModal')?.classList.add('active');
    });
  }

  function renderForm(profile) {
    const merged = { ...DEFAULT_PROFILE, ...profile };
    const ownedCount = Array.isArray(profile?.owned_ids) ? profile.owned_ids.length : state.owned.size;
    const completion = pct(ownedCount, allMonsters.length);

    profilePanel.innerHTML = `
      <div class="profile-card profile-card--editor">
        <div class="profile-card__hero">
          <div class="avatar-token avatar-token--${escapeHtml(merged.avatar)}">${escapeHtml(avatarLabel(merged.avatar))}</div>
          <div>
            <h2>${escapeHtml(merged.display_name || state.user.email?.split('@')[0] || 'Joueur')}</h2>
            <p>${escapeHtml(merged.bio || 'Chasseur de Dofus Ocre')}</p>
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
          Pseudo public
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
          <textarea name="bio" maxlength="180" placeholder="Ce que tu recherches, tes horaires, ton avancée...">${escapeHtml(merged.bio || '')}</textarea>
        </label>
        <div class="avatar-picker" role="radiogroup" aria-label="Avatar">
          ${avatars.map(avatar => `
            <label class="avatar-choice ${merged.avatar === avatar ? 'active' : ''}">
              <input type="radio" name="avatar" value="${avatar}" ${merged.avatar === avatar ? 'checked' : ''}>
              <span class="avatar-token avatar-token--${avatar}">${escapeHtml(avatarLabel(avatar))}</span>
            </label>
          `).join('')}
        </div>
        <label class="profile-toggle">
          <input type="checkbox" name="is_public" ${merged.is_public !== false ? 'checked' : ''}>
          Profil visible dans l'annuaire joueurs
        </label>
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
          is_public: form.get('is_public') === 'on'
        });
        profileSaveStatus.textContent = 'Profil mis à jour.';
        renderForm(state.profile);
        renderPublicProfiles();
      } catch (error) {
        profileSaveStatus.textContent = `Erreur : ${error.message}`;
      }
    });
  }

  async function renderPublicProfiles() {
    if (!publicProfiles) return;
    const profiles = await getPublicProfiles(state.server);
    publicProfiles.innerHTML = profiles.length
      ? profiles.map(profile => {
        const completion = pct(profile.owned_count || 0, allMonsters.length);
        return `
          <article class="player-card">
            <div class="avatar-token avatar-token--${escapeHtml(profile.avatar || 'dofus-ocre')}">${escapeHtml(avatarLabel(profile.avatar))}</div>
            <div class="player-card__body">
              <strong>${escapeHtml(profile.display_name || 'Joueur')}</strong>
              ${profile.server ? renderServerBadge(profile.server, { compact: true }) : ''}
              <p>${escapeHtml(profile.bio || 'Profil public ArchiTracker')}</p>
              <div class="player-card__meta">
                <span>${profile.owned_count || 0}/${allMonsters.length}</span>
                <span>${completion}%</span>
                ${profile.contact ? `<span>${escapeHtml(profile.contact)}</span>` : ''}
              </div>
            </div>
          </article>
        `;
      }).join('')
      : '<p class="empty-msg">Aucun profil public pour ce serveur.</p>';
  }

  async function renderProfile() {
    if (!profileView) return;
    if (!state.user) {
      renderPrompt();
      publicProfiles.innerHTML = '<p class="empty-msg">Connecte-toi pour voir les joueurs actifs.</p>';
      return;
    }

    profilePanel.innerHTML = '<div class="profile-card">Chargement du profil...</div>';
    try {
      state.profile = await getProfile(state.user.id);
      renderForm(state.profile || DEFAULT_PROFILE);
      await renderPublicProfiles();
    } catch (error) {
      profilePanel.innerHTML = `<div class="profile-card">Impossible de charger le profil : ${escapeHtml(error.message)}</div>`;
    }
  }

  return { renderProfile, renderPublicProfiles };
}
