import api from './api.js';

export function fetchWalletBalance() {
  return api.get('/transactions/balance');
}

export function topUpUC(payload) {
  return api.post('/transactions/topup', payload);
}

export function withdrawUC(payload) {
  return api.post('/transactions/withdraw', payload);
}

export function transferUC(payload) {
  return api.post('/transactions/transfer', payload);
}

export function fetchCoinHistory(userId) {
  return api.get(`/coin/history/${userId}`);
}
