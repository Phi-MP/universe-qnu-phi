import api from './api.js';

export function fetchMyProfile() {
  return api.get('/student/profile');
}

export function updateMyProfile(formData) {
  return api.put('/student/profile', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export function fetchUserProfile(userId) {
  return api.get(`/users/${userId}`);
}

export function updateUserProfileById(userId, formData) {
  return api.put(`/users/${userId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}
