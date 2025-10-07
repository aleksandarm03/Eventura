import config from '../config.js';

const API_BASE_URL = config.API_BASE_URL;

export const eventService = {
    // Kreiranje novog događaja
    async createEvent(eventData) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(eventData)
            });

            if (!response.ok) {
                const errorData = await response.text();
                console.error('Create event error response:', errorData);
                throw new Error(errorData || 'Greška pri kreiranju događaja');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            throw error;
        }
    },

    // Dobijanje svih događaja
    async getAllEvents() {
        try {
            const response = await fetch(`${API_BASE_URL}/Event`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju događaja');
            }

            const data = await response.json();
            // Filtriraj samo nezavršene događaje (datum završetka nije prošao)
            const today = new Date();
            today.setHours(0, 0, 0, 0); // Postavi na početak dana
            
            const unfinishedEvents = data.filter(event => {
                const endDate = new Date(event.datumDo || event.DatumDo);
                endDate.setHours(23, 59, 59, 999); // Postavi na kraj dana
                return endDate >= today;
            });
            return unfinishedEvents;
        } catch (error) {
            console.error('Get all events error:', error);
            throw error;
        }
    },

    // Dobijanje događaja po ID-u
    async getEventById(eventId) {
        try {
            const response = await fetch(`${API_BASE_URL}/Event/${eventId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju događaja');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Get event by ID error:', error);
            throw error;
        }
    },

    // Dobijanje karata za određeni događaj
    async getTicketsByEventId(eventId) {
        try {
            const response = await fetch(`${API_BASE_URL}/Ticket/event-tickets/${eventId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                // Ako je 404, vrati prazan niz (nema karata)
                if (response.status === 404) {
                    return [];
                }
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju karata');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Get tickets by event ID error:', error);
            // Vrati prazan niz umesto baca grešku
            return [];
        }
    },

    // Ažuriranje događaja (PUT - kompletan objekat)
    async updateEvent(eventId, eventData) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(eventData)
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri ažuriranju događaja');
            }

            // Proveri da li ima sadržaja pre parsiranja
            const text = await response.text();
            const data = text ? JSON.parse(text) : null;
            return data;
        } catch (error) {
            console.error('Update event error:', error);
            throw error;
        }
    },

    // Delimično ažuriranje događaja (PATCH - samo promenjena polja)
    async patchEvent(eventId, updates) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updates)
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            // PATCH obično vraća 204 No Content (uspešno ažuriranje bez response body-ja)
            // ili 200 OK sa ažuriranim podacima
            if (response.status === 204) {
                return { success: true, message: 'Event updated successfully' };
            }
            
            // Ako ima response body, pokušaj da ga parsuj kao JSON
            try {
                const result = await response.json();
                return result;
            } catch (jsonError) {
                // Ako ne može da se parsuje kao JSON, vrati success
                return { success: true, message: 'Event updated successfully' };
            }
        } catch (error) {
            throw error;
        }
    },

    // Brisanje događaja
    async deleteEvent(eventId) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri brisanju događaja');
            }

            return true;
        } catch (error) {
            console.error('Delete event error:', error);
            throw error;
        }
    },

    // Dobijanje događaja organizatora
    async getOrganizerEvents() {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/organizer`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju događaja');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Get organizer events error:', error);
            throw error;
        }
    },

    // Dobijanje svih gradova
    async getAllCities() {
        try {
            const response = await fetch(`${API_BASE_URL}/Event/cities`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju gradova');
            }
            return await response.json();
        } catch (error) {
            console.error('Get all cities error:', error);
            throw error;
        }
    },

    // Dobijanje svih resursa
    async getAllResources() {
        try {
            const response = await fetch(`${API_BASE_URL}/Event/resources`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju resursa');
            }
            return await response.json();
        } catch (error) {
            console.error('Get all resources error:', error);
            throw error;
        }
    },

    // Dobijanje aktivnih dobavljača (sa resursima)
    async getActiveSuppliers() {
        try {
            const response = await fetch(`${API_BASE_URL}/User/active-suppliers`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju aktivnih dobavljača');
            }
            return await response.json();
        } catch (error) {
            console.error('Get active suppliers error:', error);
            throw error;
        }
    },

    // Dobijanje aktivnih dobavljača za određeni događaj
    async getActiveSuppliersForEvent(eventId) {
        try {
            const response = await fetch(`${API_BASE_URL}/User/active-suppliers/${eventId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju aktivnih dobavljača za događaj');
            }
            return await response.json();
        } catch (error) {
            console.error('Get active suppliers for event error:', error);
            throw error;
        }
    },

    // Zahtev za resurs od dobavljača
    async requestResourceFromSupplier(eventId, supplierId, resourceIds) {
        try {
            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/request-resource`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    supplierId: supplierId,
                    resourceIds: resourceIds
                })
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri zahtevu za resurs');
            }
            return await response.json();
        } catch (error) {
            console.error('Request resource error:', error);
            throw error;
        }
    },

    // Primena resursa na događaj
    async applyResourceToEvent(eventId, resourceId, dayIndexes) {
        try {
            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/apply-resource/${resourceId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    dayIndexes: dayIndexes
                })
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri primeni resursa');
            }
            return await response.json();
        } catch (error) {
            console.error('Apply resource error:', error);
            throw error;
        }
    },

    // Filtriranje događaja
    async filterEvents(filter) {
        try {
            const response = await fetch(`${API_BASE_URL}/Event/filter`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(filter)
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri filtriranju događaja');
            }
            const data = await response.json();
            
            // Proveri da li je data niz ili objekat
            const events = Array.isArray(data) ? data : (data.events || data.Events || []);
            
            // Filtriraj samo nezavršene događaje (datum završetka nije prošao)
            const today = new Date();
            today.setHours(0, 0, 0, 0); // Postavi na početak dana
            
            const unfinishedEvents = events.filter(event => {
                const endDate = new Date(event.datumDo || event.DatumDo);
                endDate.setHours(23, 59, 59, 999); // Postavi na kraj dana
                return endDate >= today;
            });
            return unfinishedEvents;
        } catch (error) {
            console.error('Filter events error:', error);
            throw error;
        }
    },

    // Dodavanje promo koda događaju
    async addPromoCode(eventId, promoCodeData) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            // Prvo dohvati trenutni događaj
            const currentEvent = await this.getEventById(eventId);
            
            // Dodaj novi promo kod u listu
            const updatedPromoCodes = [
                ...(currentEvent.promoKodovi || []),
                {
                    naziv: promoCodeData.naziv,
                    aktivnost: true,
                    datumDo: promoCodeData.datumDo,
                    popust: promoCodeData.popust || 0,
                    tipPopusta: promoCodeData.tipPopusta || 'percent',
                    maxIskoriscenja: promoCodeData.maxIskoriscenja || 0
                }
            ];

            // Koristi novu metodu za ažuriranje samo promo kodova
            await this.updateEventPromoCodes(eventId, updatedPromoCodes);
        } catch (error) {
            console.error('Add promo code error:', error);
            throw error;
        }
    },

    // Ažuriranje promo koda
    async updatePromoCode(eventId, promoCodeIndex, updatedPromoCode) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            // Prvo dohvati trenutni događaj
            const currentEvent = await this.getEventById(eventId);
            
            // Ažuriraj promo kod na određenom indeksu
            const updatedPromoCodes = [...(currentEvent.promoKodovi || [])];
            updatedPromoCodes[promoCodeIndex] = {
                naziv: updatedPromoCode.naziv,
                aktivnost: updatedPromoCode.aktivnost,
                datumDo: updatedPromoCode.datumDo,
                popust: updatedPromoCode.popust || 0,
                tipPopusta: updatedPromoCode.tipPopusta || 'percent',
                maxIskoriscenja: updatedPromoCode.maxIskoriscenja || 0
            };

            // Koristi novu metodu za ažuriranje samo promo kodova
            const result = await this.updateEventPromoCodes(eventId, updatedPromoCodes);
            
            return result;
        } catch (error) {
            console.error('Update promo code error:', error);
            throw error;
        }
    },

    // Brisanje promo koda
    async deletePromoCode(eventId, promoCodeIndex) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            // Prvo dohvati trenutni događaj
            const currentEvent = await this.getEventById(eventId);
            
            // Ukloni promo kod sa određenog indeksa
            const updatedPromoCodes = (currentEvent.promoKodovi || []).filter((_, index) => index !== promoCodeIndex);

            // Koristi novu metodu za ažuriranje samo promo kodova
            const result = await this.updateEventPromoCodes(eventId, updatedPromoCodes);
            
            return result;
        } catch (error) {
            console.error('Delete promo code error:', error);
            throw error;
        }
    },

    // Ažuriranje tipova ulaznica događaja
    async updateEventTicketTypes(eventId, ticketTypes) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/ticket-types`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(ticketTypes)
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri ažuriranju tipova ulaznica');
            }

            // Pokušaj da parsira JSON odgovor
            let result;
            const responseText = await response.text();
            
            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch (parseError) {
                    console.error('Error parsing JSON response:', parseError);
                    result = { success: true };
                }
            } else {
                result = { success: true };
            }
            
            return result;
        } catch (error) {
            console.error('Update ticket types error:', error);
            throw error;
        }
    },

    // Toggle status karte (aktivacija/deaktivacija)
    async toggleTicketStatus(eventId, ticketTypeId, ticketSubType, dayIndex = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/toggle-ticket`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    TicketTypeId: ticketTypeId,
                    TicketSubType: ticketSubType,
                    DayIndex: dayIndex
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri promeni statusa karte');
            }

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Toggle ticket status error:', error);
            throw error;
        }
    },

    // Deaktivacija karte (wrapper za toggleTicketStatus)
    async deactivateTicket(eventId, ticketTypeId, ticketSubType, dayIndex = null) {
        try {
            return await this.toggleTicketStatus(eventId, ticketTypeId, ticketSubType, dayIndex);
        } catch (error) {
            console.error('Deactivate ticket error:', error);
            throw error;
        }
    },

    // Aktivacija karte (wrapper za toggleTicketStatus)
    async activateTicket(eventId, ticketTypeId, ticketSubType, dayIndex = null) {
        try {
            return await this.toggleTicketStatus(eventId, ticketTypeId, ticketSubType, dayIndex);
        } catch (error) {
            console.error('Activate ticket error:', error);
            throw error;
        }
    },

    // Brisanje karte (samo ako nema prodatih karata)
    async deleteTicket(eventId, ticketTypeId, ticketSubType, dayIndex = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const queryParams = new URLSearchParams({
                ticketTypeId,
                ticketSubType
            });

            if (dayIndex !== null) {
                queryParams.append('dayIndex', dayIndex);
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/delete-ticket?${queryParams}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri brisanju karte');
            }

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Delete ticket error:', error);
            throw error;
        }
    },

    async updateEventPromoCodes(eventId, promoCodes) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/promo-codes`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(promoCodes)
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri ažuriranju promo kodova');
            }

            // Pokušaj da parsira JSON odgovor
            let result;
            const responseText = await response.text();
            
            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch (parseError) {
                    console.error('Error parsing JSON response:', parseError);
                    result = { success: true };
                }
            } else {
                result = { success: true };
            }
            
            return result;
        } catch (error) {
            console.error('Update promo codes error:', error);
            throw error;
        }
    },

    // Dohvatanje iskorišćenih promo kodova za događaj
    async getPromoCodeUsage(eventId) {
        try {
            const url = `${API_BASE_URL}/Ticket/event-promo-usage/${eventId}`;
            
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                console.log('DEBUG: Error response data:', errorData);
                throw new Error(errorData || 'Greška pri učitavanju iskorišćenih promo kodova');
            }

            const data = await response.json();

            return data;
        } catch (error) {
            console.error('Get promo code usage error:', error);
            return {};
        }
    },

    // Uklanjanje dobavljača sa dana događaja
    async removeSupplierFromEventDays(eventId, supplierId) {
        try {
            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/remove-supplier/${supplierId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri uklanjanju dobavljača sa dana događaja');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Remove supplier from event days error:', error);
            throw error;
        }
    },

    // Uklanjanje događaja sa dobavljača
    async removeEventFromSupplier(supplierId, eventId) {
        try {
            const response = await fetch(`${API_BASE_URL}/User/${supplierId}/remove-event/${eventId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri uklanjanju događaja sa dobavljača');
            }
            return await response.json();
        } catch (error) {
            console.error('Remove event from supplier error:', error);
            throw error;
        }
    },

    // Ažuriranje dana za resurs dobavljača
    async updateResourceDays(eventId, supplierId, resourceId, dayIndexes) {
        try {
            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/supplier/${supplierId}/resource/${resourceId}/days`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(dayIndexes)
            });
            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri ažuriranju dana za resurs');
            }
            return await response.json();
        } catch (error) {
            console.error('Update resource days error:', error);
            throw error;
        }
    },

    // Dodavanje dodatnih resursa od već prijavljenog dobavljača
    async addAdditionalResourcesFromSupplier(eventId, supplierId, resourceIds, dayIndexes) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/supplier/${supplierId}/add-resources`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    resourceIds: resourceIds,
                    dayIndexes: dayIndexes
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri dodavanju dodatnih resursa');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            throw error;
        }
    },

    // Ažuriranje slika događaja
    async updateEventImages(eventId, images) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/${eventId}/images`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    images: images
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri ažuriranju slika');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            throw error;
        }
    }
};