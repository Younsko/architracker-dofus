import { signIn, signUp, signOut } from '../data/auth.js';

export function setupAuthComponent(state, elements) {
    const { btnAccount, authModal, authClose, authForms, authTitle } = elements;

    authClose.addEventListener('click', () => authModal.classList.remove('active'));
    btnAccount.addEventListener('click', () => authModal.classList.add('active'));

    function renderAuthForms() {
        if (!authForms) return;

        if (state.user) {
            authTitle.textContent = 'Mon Compte';
            authForms.innerHTML = `
            <div class="auth-info" style="text-align: center; color: var(--color-text-primary);">
                <p style="margin-bottom: 10px;">Connecté en tant que :</p>
                <p style="font-weight: bold; color: var(--color-accent-primary); margin-bottom: 20px;">${state.user.email}</p>
                <button id="btnSignOut" class="btn btn--primary" style="width: 100%;">Se déconnecter</button>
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
                <input type="email" id="authEmail" placeholder="Email" required style="width: 100%; padding: 10px; margin-bottom: 10px; background: var(--color-bg-elevated); border: 1px solid var(--color-border); border-radius: 8px; color: white;">
                <input type="password" id="authPassword" placeholder="Mot de passe" required style="width: 100%; padding: 10px; margin-bottom: 10px; background: var(--color-bg-elevated); border: 1px solid var(--color-border); border-radius: 8px; color: white;">
                <button type="submit" class="btn btn--primary" style="width: 100%;">${isLogin ? 'Se connecter' : "S'inscrire"}</button>
                <p style="font-size: 12px; color: var(--color-text-muted); text-align: center; margin-top: 15px;">
                    ${isLogin ? "Pas de compte ?" : "Déjà un compte ?"} 
                    <a href="#" id="toggleAuth" style="color: var(--color-accent-primary); text-decoration: none; font-weight: bold;">
                        ${isLogin ? "S'inscrire" : "Se connecter"}
                    </a>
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
                    alert('Compte créé ! Vérifiez votre email pour confirmer l\'inscription.');
                }
                authModal.classList.remove('active');
            } catch (err) {
                alert('Erreur: ' + err.message);
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });
    }

    return { renderAuthForms };
}
