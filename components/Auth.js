import { signIn, signUp, signOut } from '../data/auth.js';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function setupAuthComponent(state, elements) {
    const { btnAccount, authModal, authClose, authForms, authTitle } = elements;

    authClose.addEventListener('click', () => authModal.classList.remove('active'));
    btnAccount.addEventListener('click', () => authModal.classList.add('active'));

    function renderAuthForms() {
        if (!authForms) return;

        if (state.user) {
            authTitle.textContent = 'Mon Compte';
            authForms.innerHTML = `
                <div class="auth-info">
                    <p>Connecté en tant que</p>
                    <strong>${escapeHtml(state.user.email)}</strong>
                    <button id="btnSignOut" class="btn btn--primary" type="button">Se déconnecter</button>
                </div>
            `;
            document.getElementById('btnSignOut').addEventListener('click', async () => {
                await signOut();
                authModal.classList.remove('active');
            });
            return;
        }

        const isLogin = !state.showSignUp;
        authTitle.textContent = isLogin ? 'Connexion' : 'Créer un compte';

        authForms.innerHTML = `
            <form id="authForm" class="auth-form">
                <input type="email" id="authEmail" placeholder="Email" required>
                <input type="password" id="authPassword" placeholder="Mot de passe" required>
                <button type="submit" class="btn btn--primary">${isLogin ? 'Se connecter' : "S'inscrire"}</button>
                <p class="auth-switch">
                    ${isLogin ? "Pas de compte ?" : "Déjà un compte ?"}
                    <a href="#" id="toggleAuth">${isLogin ? "S'inscrire" : "Se connecter"}</a>
                </p>
            </form>
        `;

        document.getElementById('toggleAuth').addEventListener('click', (e) => {
            e.preventDefault();
            state.showSignUp = !state.showSignUp;
            renderAuthForms();
        });

        document.getElementById('authForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('authEmail').value;
            const password = document.getElementById('authPassword').value;
            const btn = e.target.querySelector('button');
            const originalText = btn.textContent;
            btn.disabled = true;
            btn.textContent = 'Chargement...';

            try {
                if (isLogin) {
                    await signIn(email, password);
                } else {
                    await signUp(email, password);
                    alert("Compte créé. Vérifie ton email pour confirmer l'inscription.");
                }
                authModal.classList.remove('active');
            } catch (err) {
                alert('Erreur : ' + err.message);
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });
    }

    return { renderAuthForms };
}
