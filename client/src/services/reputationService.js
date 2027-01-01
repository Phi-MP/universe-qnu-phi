import api from './api.js';

export function checkInGPS({ latitude, longitude }) {
  return api.post('/users/checkin', { latitude, longitude });
}

export function rateUser({ targetUsername, score, comment }) {
  return api.post('/users/rate', { targetUsername, score, comment });
}

export function fetchReputation(userId) {
  return api.get(`/users/reputation/${userId}`);
}
