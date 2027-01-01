import api from './api.js';

export function fetchStudentProgram(userId) {
  return api.get(`/student/program/${userId}`);
}

export function seedStudentSampleData() {
  return api.post('/student/seed');
}
