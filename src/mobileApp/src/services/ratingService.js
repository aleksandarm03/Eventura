import { apiService } from './apiService';

export const ratingService = {
  async getUserRating(userId) {
    return apiService.fetchWithAuth(`/api/rating/${userId}`);
  },

  async setUserRating(userId, value) {
    return apiService.fetchWithAuth(`/api/rating`, {
      method: 'POST',
      body: JSON.stringify({ userId, value })
    });
  },

  async getAverageRating() {
    return apiService.fetchWithAuth(`/api/rating/average`);
  },

  async deleteUserRating(userId) {
    return apiService.fetchWithAuth(`/api/rating/${userId}`, {
      method: 'DELETE'
    });
  },

  async getRatingsCount() {
    return apiService.fetchWithAuth(`/api/rating/count`);
  }
};

export default ratingService;


