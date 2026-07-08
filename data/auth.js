import { supabase } from './supabase.js';

const DEFAULT_SITE_URL = 'https://architracker.netlify.app';
const PASSWORD_RESET_PATH = '/auth/reset-password';

function getAuthRedirectUrl() {
    const configuredUrl = import.meta.env.VITE_SITE_URL;
    const hostname = window.location.hostname;
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
    const siteUrl = configuredUrl || (isLocalhost ? DEFAULT_SITE_URL : window.location.origin);

    return `${siteUrl.replace(/\/+$/, '')}${PASSWORD_RESET_PATH}`;
}

export async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
    });
    if (error) throw error;
    return data;
}

export async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });
    if (error) throw error;
    return data;
}

export async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
}

export async function resetPassword(email) {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getAuthRedirectUrl()
    });
    if (error) throw error;
    return data;
}

export async function updatePassword(password) {
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    return data;
}

export async function getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
}

export function onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange((event, session) => {
        callback(event, session?.user || null);
    });
}
