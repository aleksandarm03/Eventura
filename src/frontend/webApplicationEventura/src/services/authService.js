import config from '../config.js';

const API_BASE_URL = config.API_BASE_URL;
const FRONTEND_BASE_URL = config.FRONTEND_BASE_URL

export const authService = {
    // Login funkcija
    async login(email, lozinka) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    Email: email,
                    Lozinka: lozinka
                })
            });

            if (!response.ok) {
                // Pročitaj response body samo jednom
                let errorMessage = 'Greška pri prijavi';
                try {
                    const errorData = await response.json();
                    errorMessage = errorData?.message || errorData?.error || 'Greška pri prijavi';
                } catch (parseError) {
                    // Ako ne može da se parsuje JSON, koristi default poruku
                    console.log('Could not parse error response:', parseError);
                    errorMessage = 'Pogrešan email ili lozinka';
                }
                throw new Error(errorMessage);
            }

            const data = await response.json();
            console.log('Login API Response:', data); // Debug log
            return data;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    },

    // Register funkcija
    async register(userData) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Greška pri registraciji');
            }

            return data;
        } catch (error) {
            console.error('Register error:', error);
            throw error;
        }
    },

    // Čuvanje token-a u localStorage
    saveToken(token) {
        localStorage.setItem('authToken', token);
    },

    // Uzimanje token-a iz localStorage
    getToken() {
        return localStorage.getItem('authToken');
    },

    // Brisanje token-a (logout)
    removeToken() {
        localStorage.removeItem('authToken');
    },

    // Logout funkcija
    logout() {
        localStorage.removeItem('authToken');
        // Dodatno čišćenje ako je potrebno
        localStorage.removeItem('profileEdited');
        // Možete dodati i druge localStorage ključeve koji treba da se obrišu
    },

    // Provera da li je korisnik ulogovan
    isLoggedIn() {
        return !!this.getToken();
    },

    // Verify email funkcija
    async verifyEmail(token) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/verify-email?token=${token}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Greška pri verifikaciji email-a');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Verify email error:', error);
            throw error;
        }
    },

    // Dekodiranje JWT token-a (osnovna implementacija)
    decodeToken(token) {
        try {
            if (!token) {
                console.warn('No token provided to decodeToken');
                return null;
            }
            
            const base64Url = token.split('.')[1];
            if (!base64Url) {
                console.warn('Invalid token format');
                return null;
            }
            
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));

            return JSON.parse(jsonPayload);
        } catch (error) {
            console.error('Token decode error:', error);
            return null;
        }
    },

    // Forgot password funkcija
    async forgotPassword(email) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    Email: email
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri slanju email-a');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Forgot password error:', error);
            throw error;
        }
    },

    // Reset password funkcija
    async resetPassword(email, newPassword, token = null) {
        try {
            const requestBody = {
                Email: email,
                NewPassword: newPassword
            };
            
            if (token) {
                requestBody.Token = token;
            }

            const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri promeni lozinke');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Reset password error:', error);
            throw error;
        }
    },

    // Change password funkcija
    async changePassword(currentPassword, newPassword) {
        try {
            const token = this.getToken();
            if (!token) {
                throw new Error('Nema token-a za autentifikaciju');
            }

            const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    CurrentPassword: currentPassword,
                    NewPassword: newPassword
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri promeni lozinke');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Change password error:', error);
            throw error;
        }
    },

    // Request email change
    async requestEmailChange(newEmail) {
        try {
            const token = this.getToken();
            if (!token) throw new Error('Nema token-a za autentifikaciju');
            const response = await fetch(`${API_BASE_URL}/user/request-email-change`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ NewEmail: newEmail })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.message || 'Greška pri slanju potvrde za promenu email-a');
            }
            return data;
        } catch (error) {
            console.error('Request email change error:', error);
            throw error;
        }
    },

    // Confirm email change
    async confirmEmailChange(tokenValue) {
        try {
            console.log('Calling confirmEmailChange with token:', tokenValue);
            console.log('URL:', `${API_BASE_URL}/user/confirm-email-change`);
            const response = await fetch(`${API_BASE_URL}/user/confirm-email-change`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Token: tokenValue })
            });
            console.log('Response status:', response.status);
            
            let data;
            try {
                data = await response.json();
            } catch (jsonError) {
                console.log('Failed to parse JSON response:', jsonError);
                data = {};
            }
            
            console.log('Response data:', data);
            
            if (!response.ok) {
                throw new Error(data.message || 'Greška pri potvrdi promene email-a');
            }
            
            return data;
        } catch (error) {
            console.error('Confirm email change error:', error);
            throw error;
        }
    },

    // Direct email change (bez tokena)
    async changeEmailDirect(newEmail) {
        try {
            const token = this.getToken();
            if (!token) throw new Error('Nema token-a za autentifikaciju');
            const response = await fetch(`${API_BASE_URL}/user/change-email-direct`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ NewEmail: newEmail })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.message || 'Greška pri promeni email-a');
            }
            return data;
        } catch (error) {
            console.error('Change email error:', error);
            throw error;
        }
    },

    async getResourceTypes(userId) {
      const res = await fetch(`${API_BASE_URL}/User/${userId}/resource-types`);
      if (!res.ok) throw new Error('Greška pri dohvatanju tipova resursa');
      return await res.json();
    }
};