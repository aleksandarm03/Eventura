import apiService from './apiService';
import AsyncStorage from '@react-native-async-storage/async-storage';

class UserPreferencesService {
    // Proverava da li je korisnik u guest modu
    async isGuestMode() {
        try {
            const guestMode = await AsyncStorage.getItem('guestMode');
            return guestMode === 'true';
        } catch (error) {
            console.error('Greška pri proveri guest moda:', error);
            return false;
        }
    }

    // Dohvata trenutnog korisnika sa svim preferencijama
    async getCurrentUser() {
        try {
            // Proveri da li je korisnik u guest modu
            if (await this.isGuestMode()) {
                return null;
            }

            const user = await apiService.fetchWithAuth('/api/user/me');
            return user;
        } catch (error) {
            console.error('Greška pri dohvatanju korisnika:', error);
            throw error;
        }
    }

    // Ažurira korisničke preferencije
    async updatePreferences(preferences) {
        try {
            // Proveri da li je korisnik u guest modu
            if (await this.isGuestMode()) {
                return null;
            }

            const updatedUser = await apiService.fetchWithAuth('/api/user/me', {
                method: 'PATCH',
                body: JSON.stringify(preferences)
            });
            return updatedUser;
        } catch (error) {
            console.error('Greška pri ažuriranju preferencija:', error);
            throw error;
        }
    }

    // Dohvata specifične preferencije korisnika iz baze
    async getUserPreferences() {
        try {
            // Proveri da li je korisnik u guest modu
            if (await this.isGuestMode()) {
                return {
                    vrsteDogadjaja: [],
                    mestoDogadjaja: [],
                    posetaDogadjajima: '',
                    partnerNaDogadjaju: '',
                    maksimalnaCena: 'Bez ograničenja'
                };
            }

            const user = await this.getCurrentUser();
            
            // Proveri da li postoje preferencije u bazi
            const preferencije = user?.preferencijeKorisnika;
            
            // Prikaži samo broj iz baze
            let maksimalnaCena = '';
            
            if (preferencije?.MaksimalnaCena !== undefined && preferencije?.MaksimalnaCena !== null) {
                if (typeof preferencije.MaksimalnaCena === 'number') {
                    // Ako je broj, prikaži samo broj sa RSD
                    const cena = preferencije.MaksimalnaCena;
                    if (cena === 0) {
                        maksimalnaCena = 'Bez ograničenja';
                    } else {
                        maksimalnaCena = `${cena} RSD`;
                    }
                } else {
                    // Ako je već string, koristi direktno
                    maksimalnaCena = preferencije.MaksimalnaCena;
                }
            } else if (preferencije?.maksimalnaCena !== undefined && preferencije?.maksimalnaCena !== null) {
                // Proveri i malim slovima
                if (typeof preferencije.maksimalnaCena === 'number') {
                    const cena = preferencije.maksimalnaCena;
                    if (cena === 0) {
                        maksimalnaCena = 'Bez ograničenja';
                    } else {
                        maksimalnaCena = `${cena} RSD`;
                    }
                } else {
                    maksimalnaCena = preferencije.maksimalnaCena;
                }
            } else {
                // Ako nema vrednosti u bazi, prikaži "Bez ograničenja" kao default
                maksimalnaCena = 'Bez ograničenja';
            }
            
            const result = {
                vrsteDogadjaja: preferencije?.VrsteDogadjaja || preferencije?.vrsteDogadjaja || [],
                mestoDogadjaja: preferencije?.MestoDogadjaja || preferencije?.mestoDogadjaja || preferencije?.MestoDogadjaju || preferencije?.mestoDogadjaju || [],
                posetaDogadjajima: preferencije?.PosetaDogadjajima || preferencije?.posetaDogadjajima || preferencije?.PosetaDogadjaju || preferencije?.posetaDogadjaju || '',
                partnerNaDogadjaju: preferencije?.PartnerNaDogadjaju || preferencije?.partnerNaDogadjaju || '',
                maksimalnaCena: maksimalnaCena
            };
            
            return result;
        } catch (error) {
            console.error('Greška pri dohvatanju preferencija:', error);
            throw error;
        }
    }

    // Ažurira specifične preferencije
    async updateSpecificPreferences(preferenceType, key, value) {
        try {
            // Proveri da li je korisnik u guest modu
            if (await this.isGuestMode()) {
                return null;
            }

            // Za maksimalnaCena, prihvati direktno broj
            let finalValue = value;
            if (preferenceType === 'maksimalnacena') {
                if (typeof value === 'string') {
                    // Ako je string, pokušaj da konvertuješ u broj
                    if (value === 'Bez ograničenja') {
                        finalValue = 0;
                    } else {
                        // Pokušaj da izvučeš broj iz stringa (npr. "6000 RSD" -> 6000)
                        const match = value.match(/(\d+)/);
                        if (match) {
                            finalValue = parseInt(match[1]);
                        } else {
                            finalValue = 0;
                        }
                    }
                } else if (typeof value === 'number') {
                    // Ako je već broj, koristi direktno
                    finalValue = value;
                }
            }
            
            // Backend očekuje malim slovima za putanju
            // Mapiranje ključeva za backend - koristi iste ključeve kao u bazi
            let backendKey = preferenceType;
            if (preferenceType === 'vrsteDogadjaja') {
                backendKey = 'vrstedogadjaja';
            } else if (preferenceType === 'mestoDogadjaja') {
                backendKey = 'mestodogadjaja';
            } else if (preferenceType === 'posetaDogadjajima') {
                backendKey = 'posetadogadjajima';
            } else if (preferenceType === 'partnerNaDogadjaju') {
                backendKey = 'partnernadogadjaju';
            } else if (preferenceType === 'maksimalnacena') {
                backendKey = 'maksimalnacena';
            }
            
            const updateData = {
                [`preferencijekorisnika.${backendKey}`]: finalValue
            };
            
            // Updating preferences with data
            const updatedUser = await this.updatePreferences(updateData);
            return updatedUser;
        } catch (error) {
            console.error('Greška pri ažuriranju specifičnih preferencija:', error);
            throw error;
        }
    }
}

export const userPreferencesService = new UserPreferencesService();
export default userPreferencesService; 