import { resetPassword, signIn, signUp, signOut, updatePassword } from '../data/auth.js';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function setButtonLoading(button, isLoading, label) {
    if (!button) return '';
    const original = button.textContent;
    button.disabled = isLoading;
    if (label) button.textContent = label;
    return original;
}

export function setupAuthComponent(state, elements) {
    const { btnAccount, authModal, authClose, authForms, authTitle } = elements;

    authClose.addEventListener('click', () => authModal.classList.remove('active'));
    btnAccount.addEventListener('click', () => authModal.classList.add('active'));

    function renderSignedIn() {
        authTitle.textContent = 'Mon compte';
        authForms.innerHTML = `
            <div class="auth-info">
                <p>Connecté en tant que</p>
                <strong>${escapeHtml(state.user.email)}</strong>
                <button id="btnSignOut" class="btn btn--danger" type="button">Se déconnecter</button>
            </div>
        `;

        document.getElementById('btnSignOut').addEventListener('click', async () => {
            await signOut();
            authModal.classList.remove('active');
        });
    }

    function renderPasswordUpdateForm() {
        authTitle.textContent = 'Nouveau mot de passe';
        authForms.innerHTML = `
            <form id="passwordUpdateForm" class="auth-form">
                <p class="auth-help">Choisis un nouveau mot de passe pour ton compte ArchiTracker.</p>
                <input type="password" id="newPassword" placeholder="Nouveau mot de passe" minlength="8" required>
                <button type="submit" class="btn btn--primary">Mettre à jour</button>
                <p class="auth-feedback" id="authFeedback" aria-live="polite"></p>
            </form>
        `;

        document.getElementById('passwordUpdateForm').addEventListener('submit', async (event) => {
            event.preventDefault();
            const password = document.getElementById('newPassword').value;
            const feedback = document.getElementById('authFeedback');
            const button = event.currentTarget.querySelector('button');
            const original = setButtonLoading(button, true, 'Mise à jour...');

            try {
                await updatePassword(password);
                state.passwordRecovery = false;
                feedback.textContent = 'Mot de passe mis à jour. Tu peux continuer.';
                window.setTimeout(() => {
                    authModal.classList.remove('active');
                    renderAuthForms();
                }, 900);
            } catch (error) {
                feedback.textContent = error.message || 'Impossible de modifier le mot de passe.';
            } finally {
                button.disabled = false;
                button.textContent = original;
            }
        });
    }

    function renderPasswordResetForm() {
        authTitle.textContent = 'Mot de passe oublié';
        authForms.innerHTML = `
            <form id="passwordResetForm" class="auth-form">
                <p class="auth-help">Entre ton email. On t’envoie un lien sécurisé pour réinitialiser ton mot de passe.</p>
                <input type="email" id="resetEmail" placeholder="Email" required>
                <button type="submit" class="btn btn--primary">Envoyer le lien</button>
                <button type="button" class="auth-link-button" id="backToLogin">Retour à la connexion</button>
                <p class="auth-feedback" id="authFeedback" aria-live="polite"></p>
            </form>
        `;

        document.getElementById('backToLogin').addEventListener('click', () => {
            state.showPasswordReset = false;
            renderAuthForms();
        });

        document.getElementById('passwordResetForm').addEventListener('submit', async (event) => {
            event.preventDefault();
            const email = document.getElementById('resetEmail').value;
            const feedback = document.getElementById('authFeedback');
            const button = event.currentTarget.querySelector('button[type="submit"]');
            const original = setButtonLoading(button, true, 'Envoi...');

            try {
                await resetPassword(email);
                feedback.textContent = 'Email envoyé. Vérifie ta boîte mail et suis le lien reçu.';
            } catch (error) {
                feedback.textContent = error.message || 'Impossible d’envoyer le mail.';
            } finally {
                button.disabled = false;
                button.textContent = original;
            }
        });
    }

    function renderSignInOrSignUp() {
        const isLogin = !state.showSignUp;
        authTitle.textContent = isLogin ? 'Connexion' : 'Créer un compte';

        authForms.innerHTML = `
            <form id="authForm" class="auth-form">
                <input type="email" id="authEmail" placeholder="Email" required>
                <input type="password" id="authPassword" placeholder="Mot de passe" required>
                <button type="submit" class="btn btn--primary">${isLogin ? 'Se connecter' : "S'inscrire"}</button>
                ${isLogin ? '<button type="button" class="auth-link-button" id="forgotPassword">Mot de passe oublié ?</button>' : ''}
                <p class="auth-switch">
                    ${isLogin ? 'Pas de compte ?' : 'Déjà un compte ?'}
                    <a href="#" id="toggleAuth">${isLogin ? "S'inscrire" : 'Se connecter'}</a>
                </p>
            </form>
        `;

        document.getElementById('toggleAuth').addEventListener('click', (event) => {
            event.preventDefault();
            state.showSignUp = !state.showSignUp;
            state.showPasswordReset = false;
            renderAuthForms();
        });

        document.getElementById('forgotPassword')?.addEventListener('click', () => {
            state.showPasswordReset = true;
            renderAuthForms();
        });

        document.getElementById('authForm').addEventListener('submit', async (event) => {
            event.preventDefault();
            const email = document.getElementById('authEmail').value;
            const password = document.getElementById('authPassword').value;
            const button = event.currentTarget.querySelector('button');
            const original = setButtonLoading(button, true, 'Chargement...');

            try {
                if (isLogin) {
                    await signIn(email, password);
                } else {
                    await signUp(email, password);
                    alert("Compte créé. Vérifie ton email pour confirmer l'inscription.");
                }
                authModal.classList.remove('active');
            } catch (error) {
                alert(`Erreur : ${error.message}`);
            } finally {
                button.disabled = false;
                button.textContent = original;
            }
        });
    }

    function renderAuthForms() {
        if (!authForms) return;

        if (state.passwordRecovery) {
            renderPasswordUpdateForm();
            return;
        }

        if (state.user) {
            renderSignedIn();
            return;
        }

        if (state.showPasswordReset) {
            renderPasswordResetForm();
            return;
        }

        renderSignInOrSignUp();
    }

    return { renderAuthForms };
}
