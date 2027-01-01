import api from './api.js';

const TOKEN_KEY = 'universe_token';
const USER_KEY = 'universe_user';

export function registerAccount(payload) {
  return api.post('/auth/register', payload);
}

export function loginAccount(payload) {
  return api.post('/auth/login', payload);
}

export function loginWithGoogle(credential) {
  return api.post('/auth/google-login', { credential });
}

export function forgotPassword(email) {
  return api.post('/auth/forgot-password', { email });
}

export function verifyOtp({ email, otp }) {
  return api.post('/auth/verify-otp', { email, otp });
}

export function resetPassword({ email, otp, newPassword }) {
  return api.post('/auth/reset-password', { email, otp, newPassword });
}

export function saveAuthSession({ token, user }) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('universe:auth-change'));
}

export function getAuthUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event('universe:auth-change'));
}
