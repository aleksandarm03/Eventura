import apiService from './apiService';

class FavoriteService {
  // Brzo dohvatanje samo ID-jeva favorita (jeftinije i brže)
  async getFavoriteIds() {
    const ids = await apiService.fetchWithAuth('/api/user/me/favorites');
    return Array.isArray(ids) ? ids : [];
  }

  async getFavorites() {
    const ids = await apiService.fetchWithAuth('/api/user/me/favorites');
    const list = Array.isArray(ids) ? ids : [];
    try {
      const events = await apiService.getEventsByIds(list);
      return events || [];
    } catch {
      return [];
    }
  }

  async addToFavorites(eventId) {
    await apiService.fetchWithAuth(`/api/user/me/favorites/${eventId}`, { method: 'POST' });
    return true;
  }

  async removeFromFavorites(eventId) {
    await apiService.fetchWithAuth(`/api/user/me/favorites/${eventId}`, { method: 'DELETE' });
    return true;
  }

  async toggleFavorite(eventId, isCurrentlyFavorite) {
    if (isCurrentlyFavorite) {
      await this.removeFromFavorites(eventId);
      return false;
    } else {
      await this.addToFavorites(eventId);
      return true;
    }
  }
}

export default new FavoriteService();
