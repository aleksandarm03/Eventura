import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Modal,
  Linking,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/Navbar';
import LocationLoader from '../components/LocationLoader';
import { MaterialIcons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import stylesGuest from './guestStyles';
import TicketTypeSelectorModal from '../components/TicketTypeSelectorModal';
import apiService from '../services/apiService';
import LeafletMap from '../components/LeafletMap';
import { AntDesign } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const screenWidth = Dimensions.get('window').width;

const EventDetails = () => {
  const route = useRoute();
  const { event } = route.params;
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { t } = useTranslation();
  
  
  // Validate event parameter before accessing properties
  if (!event || !event.id || (!event.naziv && !event.Naziv && !event.title)) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Text style={{ color: theme.colors.text, fontSize: 18, textAlign: 'center', marginBottom: 20 }}>
            {t('errors.invalidEvent')}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: theme.colors.primary,
              paddingHorizontal: 20,
              paddingVertical: 10,
              borderRadius: 8
            }}
            onPress={() => navigation.goBack()}
          >
            <Text style={{ color: theme.colors.onPrimary, fontSize: 16 }}>
              {t('common.goBack')}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }
  
  const images = Array.isArray(event.slike) ? event.slike : [];
  const { isGuest, userData } = useUser();

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showGuestOverlay, setShowGuestOverlay] = useState(false);
  const [expandedDay, setExpandedDay] = useState(null);
  const [imageUris, setImageUris] = useState({});
  const [similarEvents, setSimilarEvents] = useState([]);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [ticketTypeGroups, setTicketTypeGroups] = useState([]);
  const [activeDetailTab, setActiveDetailTab] = useState('tickets'); // 'tickets' ili 'resources'
  const [eventResources, setEventResources] = useState([]);
  const [loadingResources, setLoadingResources] = useState(false);
  const [reservingResource, setReservingResource] = useState(false);
  const [reservedResources, setReservedResources] = useState([]);
  const [resourceModalVisible, setResourceModalVisible] = useState(false);
  const [selectedResources, setSelectedResources] = useState({});
  const [cartResources, setCartResources] = useState([]);
  const [mapType, setMapType] = useState('standard'); // 'standard' | 'satellite'
  const [isMapTouching, setIsMapTouching] = useState(false);

  // Ref za event ID da izbegnemo probleme sa dependency array-ima
  const eventIdRef = useRef(event.id || event._id);
  
  // Ažuriraj ref kada se promeni event
  useEffect(() => {
    eventIdRef.current = event.id || event._id;
  }, [event.id, event._id]);

  // Funkcija za otvaranje sistemskih mapa sa koordinatama
  const openSystemMaps = async (latitude, longitude, title = 'Lokacija') => {
    try {
      
      // Proveri da li su koordinate validne
      if (typeof latitude !== 'number' || typeof longitude !== 'number') {
        Alert.alert(t('eventDetails.error-text'), t('eventDetails.invalid-coordinates'));
        return;
      }
      
      // Prvo pokušaj Google Maps (ako je instaliran)
     
      
    
      // Fallback na web Google Maps
      const webGoogleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
      await Linking.openURL(webGoogleMapsUrl);
      
    } catch (error) {
      Alert.alert(t('eventDetails.error-text'), t('eventDetails.try-opening-maps-manually'));
    }
  };

  // Pomocne funkcije za prikaz custom ikonica na mapi (sada se koriste u LeafletMap komponenti)
  const hasCustomIcon = (obj) => {
    const base64 = obj?.customIcon || obj?.CustomIcon;
    return typeof base64 === 'string' && base64.length > 0;
  };

  /**
   * Konvertuje granice događaja u format pogodan za LeafletMap
   * @param {Array} boundaries - Niz granica iz backend-a
   * @returns {Array} Niz granica u formatu za mapu
   */
  const convertBoundariesToPolygons = (boundaries) => {
    if (!boundaries || !Array.isArray(boundaries)) {
      return [];
    }
    
    const result = boundaries.map((boundary, index) => {
      if (!boundary.points || !Array.isArray(boundary.points) || boundary.points.length < 3) {
        return null;
      }
      
      const coordinates = boundary.points.map(point => ({
        latitude: point.lat || point.Lat || 0,
        longitude: point.lng || point.Lng || point.lon || point.Lon || 0
      }));
      
      return {
        id: boundary.id || `boundary-${index}`,
        coordinates,
        color: boundary.color || '#ff0000',
        name: boundary.name || `Granica ${index + 1}`
      };
    }).filter(Boolean);
  
  // Loguj broj markera i granica
  const markerCount = (event?.lokacije?.[0]?.markeri?.length || 0) + 
                     (event?.resursi?.filter(res => (res.lat !== undefined && res.lng !== undefined) || 
                                                    (res.latitude !== undefined && res.longitude !== undefined) ||
                                                    (res.lat !== undefined && res.lon !== undefined)).length || 0);
  
  return result;
};

  // Funkcija za konvertovanje Base64 u file URI sa cache-om
  const convertBase64ToFileUri = async (base64Data, index) => {
    try {
      if (!base64Data) return null;
      
      const eventId = event.id || event._id || 'unknown';
      const fileName = `event_${eventId}_image_${index}.jpg`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      // Proveri da li fajl već postoji
      try {
        const fileInfo = await FileSystem.getInfoAsync(fileUri);
        if (fileInfo.exists) {
          return fileUri;
        }
      } catch (error) {
        // Ako ne može da proveri, nastavi sa pisanjem
      }
      
      // Fajl ne postoji, upiši ga
      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      return fileUri;
    } catch (error) {
      return null;
    }
  };

  // Konvertuj sve slike kada se komponenta učita ili promeni događaj
  useEffect(() => {
    const processImages = async () => {
      
      // Kreiraj promise-ove za sve slike
      const imagePromises = images.map(async (img, index) => {
        const base64Data = img.base64 || img.Base64;
        if (base64Data) {
          const fileUri = await convertBase64ToFileUri(base64Data, index);
          if (fileUri) {
            return { index, fileUri };
          }
        }
        return null;
      });
      
      // Čekaj da se sve slike obrade paralelno
      const results = await Promise.all(imagePromises);
      
      // Kreiraj mapu rezultata
      const uriMap = {};
      results.forEach(result => {
        if (result) {
          uriMap[result.index] = result.fileUri;
        }
      });
      
      setImageUris(uriMap);
    };

    if (images.length > 0) {
      processImages();
    }
  }, [images, event.id, event._id]); // Dodali smo event ID kao dependency

  // Helper funkcija za proveru da li je resurs već u korpi
  const isResourceInCart = (resourceId) => {
    return cartResources.some(cartRes => 
      (cartRes.resursId || cartRes.ResursId || cartRes.id) === resourceId
    );
  };

  // Pomoćne funkcije za resurse
  const hasReservableResources = () => {
    const resursi = eventResources;
    
    if (resursi.length === 0) {
      return false;
    }
    
    const hasReservable = resursi.some(resource => {
      // Backend vraća zaRezervaciju direktno u root objektu
      const zaRezervaciju = resource.zaRezervaciju || resource.ZaRezervaciju;
      
      // Proveri da li je resurs dostupan za rezervaciju
      if (zaRezervaciju !== true) return false;
      
      return true;
    });
    
    return hasReservable;
  };

  const getReservableResources = () => {
    const resursi = eventResources;
    if (resursi.length === 0) return [];
    
    return resursi.filter(resource => {
      // Backend vraća zaRezervaciju direktno u root objektu
      const zaRezervaciju = resource.zaRezervaciju || resource.ZaRezervaciju;
      
      // Proveri da li je resurs dostupan za rezervaciju
      if (zaRezervaciju !== true) return false;
      
      return true;
    });
  };

  // Funkcija za rezervaciju resursa direktno iz EventDetails
  const handleReserveResource = async (resource) => {
    if (!userData?.id) {
      Alert.alert(t('eventDetails.error-text'), t('eventDetails.sign-in-resources-reservation'));
      return;
    }

    try {
      setReservingResource(true);
      
      const reservationRequest = {
        UserId: userData.id,
        EventId: eventIdRef.current,
        Resources: [{
          ResursId: resource.resursId || resource.ResursId || resource.id,
          Kolicina: 1, // Uvek 1 za resurse
          Cena: resource.cena || resource.Cena || 0
        }]
      };

      const response = await apiService.fetchWithAuth('/api/resourcereservation/reserve', {
        method: 'POST',
        body: JSON.stringify(reservationRequest)
      });

      if (response) {
        // Dodaj u listu rezervisanih resursa
        setReservedResources(prev => [...prev, resource]);
        
        // Osveži listu resursa da se prikaže ažurirana dostupnost
        const eventId = eventIdRef.current;
        const url = `/api/resourcereservation/availability/${eventId}`;
        const updatedResources = await apiService.fetchWithAuth(url);
        
        if (updatedResources && Array.isArray(updatedResources)) {
          setEventResources(updatedResources);
        }

        Alert.alert(
            t('eventDetails.succesfull-reservation-v1'), 
          `${t('eventDetails.succesfull-reservation-v2')} "${resource.naziv || resource.Naziv}" ${t('eventDetails.succesfull-reservation-v3')}`
        );
      }
    } catch (error) {
      Alert.alert(
        t('eventDetails.error-text'), 
        t('eventDetails.reservation-resource-error')
      );
    } finally {
      setReservingResource(false);
    }
  };

  // Dohvati resurse za event
  useEffect(() => {
    const fetchEventResources = async () => {
      try {
        setLoadingResources(true);
        const eventId = eventIdRef.current;
        
        if (!eventId) {
          return;
        }

        const url = `/api/resourcereservation/availability/${eventId}`;
        const data = await apiService.fetchWithAuth(url);
        
        if (data && Array.isArray(data)) {
          setEventResources(data);
        } else {
          setEventResources([]);
        }
      } catch (error) {
        setEventResources([]);
      } finally {
        setLoadingResources(false);
      }
    };

    fetchEventResources();
  }, [eventIdRef.current]);

  // Dohvati već rezervisane resurse za ovaj event
  const fetchReservedResources = useCallback(async () => {
    if (!userData?.id || !eventIdRef.current) return;
    
    try {
      // Dohvati korisnikove rezervisane resurse
      const userResponse = await apiService.fetchWithAuth('/api/user/me');
      if (userResponse && userResponse.RezervisaniResursi) {
        const eventReservedResources = userResponse.RezervisaniResursi.filter(
          res => res.EventId === eventIdRef.current
        );
        
        // Mapiraj rezervisane resurse sa podacima iz eventResources
        const mappedReservedResources = eventReservedResources.map(reserved => {
          const matchingResource = eventResources.find(eventRes => 
            (eventRes.resursId || eventRes.ResursId || eventRes.id) === 
            (reserved.ResursId || reserved.resursId || reserved.id)
          );
          
          if (matchingResource) {
            return {
              ...matchingResource,
              resursId: reserved.ResursId || reserved.resursId || reserved.id,
              cena: reserved.Cena || reserved.cena || 0,
              datumRezervacije: reserved.DatumRezervacije || reserved.datumRezervacije
            };
          }
          
          return reserved;
        });
        
        setReservedResources(mappedReservedResources);
      }
    } catch (error) {
      console.error('Greška pri dohvatanju rezervisanih resursa:', error);
    }
  }, [userData?.id, eventResources]);

  useEffect(() => {
    fetchReservedResources();
  }, [fetchReservedResources]);

  // Dodatni useEffect za osvežavanje rezervisanih resursa kada se promene eventResources
  useEffect(() => {
    if (eventResources.length > 0 && userData?.id) {
      fetchReservedResources();
    }
  }, [eventResources, userData?.id, fetchReservedResources]);

  // Dohvati slične događaje
  useEffect(() => {
    const fetchSimilarEvents = async () => {
      try {
        setLoadingSimilar(true);
        const eventId = eventIdRef.current;
        
        if (!eventId) {
          return;
        }

        const url = `/api/event/similar/${eventId}`;
        const data = await apiService.fetchWithAuth(url);
        
        if (Array.isArray(data)) {
          setSimilarEvents(data);
        } else {
          setSimilarEvents([]);
        }
      } catch (error) {
        setSimilarEvents([]);
      } finally {
        setLoadingSimilar(false);
      }
    };

    fetchSimilarEvents();
  }, [eventIdRef.current]);

  const formattedDate = event.datum
    ? new Date(event.datum).toLocaleDateString('sr-RS', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '5. jul 2025';


  if (!event) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.error}>{t('eventDetails.error.noEventData')}</Text>
      </SafeAreaView>
    );
  }

  const handleGuest = ({ routeName, params }) => {
    if (isGuest) {
      setShowGuestOverlay(true);
      return;
    }
    navigation.navigate(routeName, params);
  };

  // Funkcija za renderovanje tab dugmića
  const renderDetailTabButton = (tabKey, title) => (
    <TouchableOpacity
      style={[
        styles.detailTabButton,
        activeDetailTab === tabKey && styles.activeDetailTabButton
      ]}
      onPress={() => setActiveDetailTab(tabKey)}
    >
      <Text style={[
        styles.detailTabButtonText,
        activeDetailTab === tabKey && styles.activeDetailTabButtonText
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  // Pripremi podatke za modal (event.tipoviUlaznica ili event.ticketTypes)
  const ticketTypes = event.tipoviUlaznica || event.TipoviUlaznica || event.ticketTypes || [];

  // Automatski postavi defaultni tab na osnovu dostupnih opcija
  useEffect(() => {
    // Uvek prikaži tabove, čak i ako nema tipova ulaznica ili resursa
    if (ticketTypes.length > 0) {
      setActiveDetailTab('tickets');
    } else if (eventResources.length > 0 && hasReservableResources()) {
      setActiveDetailTab('resources');
    } else {
      // Ako nema ni tipova ulaznica ni resursa, prikaži tickets tab sa porukom
      setActiveDetailTab('tickets');
    }
  }, [ticketTypes.length, eventResources]);

  // Inicijalizuj ticketTypeGroups kada se komponenta učita
  useEffect(() => {
    if (ticketTypes.length > 0) {
      const initialGroups = ticketTypes.map((tip, tipIndex) => {
        const ticketType = {
          tip: tip.Tip || tip.tip || `Tip ${tipIndex + 1}`,
          tipIndex: tipIndex,
          isExpanded: false,
          tickets: []
        };
        
        // Nova struktura - BundleKarta
        if (tip.BundleKarta) {
          const totalKolicina = tip.BundleKarta.Kolicina || 0;
          const brKupljenihKarata = tip.BundleKarta.BrKupljenihKarata || 0;
          const dostupneKarte = totalKolicina - brKupljenihKarata;
          const available = dostupneKarte > 0;
          const cena = Number(tip.BundleKarta.Cena) || 0;
          
          ticketType.tickets.push({
            tip: 'Bundle karta',
            cena: cena,
            kolicina: dostupneKarte,
            available: available,
            description: t('ticket-type-modal.whole-event')
          });
        } else if (tip.bundleKarta) {
          const totalKolicina = tip.bundleKarta.kolicina || 0;
          const brKupljenihKarata = tip.bundleKarta.brKupljenihKarata || 0;
          const dostupneKarte = totalKolicina - brKupljenihKarata;
          const available = dostupneKarte > 0;
          const cena = Number(tip.bundleKarta.cena) || 0;
          
          ticketType.tickets.push({
            tip: 'Bundle karta',
            cena: cena,
            kolicina: dostupneKarte,
            available: available,
            description: t('ticket-type-modal.whole-event')
          });
        }
        
        // DnevneKarte
        if (tip.DnevneKarte && tip.DnevneKarte.length > 0) {
          // FILTRIRAJ PROŠLE DANE
          const validDnevneKarte = tip.DnevneKarte.filter(dk => {
            const datum = dk.Datum || dk.datum;
            if (!datum) return false;
            
            // Proveri da li je datum prošao
            const danas = new Date();
            danas.setHours(0, 0, 0, 0); // Resetuj vreme na početak dana
            const datumKarte = new Date(datum);
            datumKarte.setHours(0, 0, 0, 0);
            
            return datumKarte >= danas; // Samo budući dani
          });
          
          validDnevneKarte.forEach((dk, index) => {
            const totalKolicina = dk.Kolicina || dk.kolicina || 0;
            const brKupljenihKarata = dk.BrKupljenihKarata || dk.brKupljenihKarata || 0;
            const dostupneKarte = totalKolicina - brKupljenihKarata;
            const available = dostupneKarte > 0;
            const cena = Number(dk.Cena || dk.cena) || 0;
            const datum = dk.Datum || dk.datum;
            
            ticketType.tickets.push({
              tip: `${t('ticket-type-modal.day')} ${dk.Dan || dk.dan || index + 1}`,
              cena: cena,
              kolicina: dostupneKarte,
              available: available,
              datum: datum
            });
          });
        } else if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
          // FILTRIRAJ PROŠLE DANE
          const validDnevneKarte = tip.dnevneKarte.filter(dk => {
            const datum = dk.datum || dk.Datum;
            if (!datum) return false;
            
            // Proveri da li je datum prošao
            const danas = new Date();
            danas.setHours(0, 0, 0, 0); // Resetuj vreme na početak dana
            const datumKarte = new Date(datum);
            datumKarte.setHours(0, 0, 0, 0);
            
            return datumKarte >= danas; // Samo budući dani
          });
          
          validDnevneKarte.forEach((dk, index) => {
            const totalKolicina = dk.kolicina || dk.Kolicina || 0;
            const brKupljenihKarata = dk.brKupljenihKarata || dk.BrKupljenihKarata || 0;
            const dostupneKarte = totalKolicina - brKupljenihKarata;
            const available = dostupneKarte > 0;
            const cena = Number(dk.cena || dk.Cena) || 0;
            const datum = dk.datum || dk.Datum;
            
            ticketType.tickets.push({
              tip: `${t('ticket-type-modal.day')} ${dk.dan || dk.Dan || index + 1}`,
              cena: cena,
              kolicina: dostupneKarte,
              available: available,
              datum: datum
            });
          });
        }
        
        // Stara struktura - fallback ako nema ni bundle ni daily
        if (!tip.BundleKarta && !tip.bundleKarta && !tip.DnevneKarte && !tip.dnevneKarte) {
          const totalKolicina = tip.Kolicina || tip.kolicina || 0;
          const brKupljenihKarata = tip.BrKupljenihKarata || tip.brKupljenihKarata || 0;
          const dostupneKarte = totalKolicina - brKupljenihKarata;
          const available = dostupneKarte > 0;
          const cena = Number(tip.Cena || tip.cena) || 0;
          
          ticketType.tickets.push({
            tip: 'Regular',
            cena: cena,
            kolicina: dostupneKarte,
            available: available
          });
        }
        
        return ticketType;
      }).filter(tip => tip.tickets.length > 0);
      
      setTicketTypeGroups(initialGroups);
    }
  }, [ticketTypes]);

  const isResourceReserved = (resource) => {
    return reservedResources.some(
      (reserved) => (reserved.resursId || reserved.ResursId || reserved.id) === (resource.resursId || resource.ResursId || resource.id)
    );
  };

  // Funkcija za dodavanje resursa u korpu direktno iz EventDetails
  const handleAddResourceToCart = async (resource) => {
    if (!userData?.id) {
      Alert.alert(t('eventDetails.error-text'), t('eventDetails.sign-in-resources-to-cart'));
      return;
    }

    // Proveri da li je resurs već u korpi
    const resourceId = resource.resursId || resource.ResursId || resource.id;
    if (isResourceInCart(resourceId)) {
      Alert.alert("Info", t('eventDetails.already-in-cart'));
      return;
    }

    try {
      setReservingResource(true);
      
      const resourceRequest = {
        eventId: eventIdRef.current,
        resursId: resource.resursId || resource.ResursId || resource.id,
        cena: resource.cena || resource.Cena || 0,
        naziv: resource.naziv || resource.Naziv || 'Resurs'
      };

      const response = await apiService.fetchWithAuth(`/api/cart/${userData.id}/dodaj-resurs`, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(resourceRequest)
      });

      if (response) {
        // Dodaj u listu resursa u korpi
        setCartResources(prev => [...prev, resource]);
        
        Alert.alert(
          t('eventDetails.succesfully-added'), 
          `${t('eventDetails.succesfull-reservation-v2')} "${resource.naziv || resource.Naziv}" ${t('eventDetails.succesfully-added-v2')}`
        );
      }
    } catch (error) {
      Alert.alert(
        t('eventDetails.error-text'), 
        t('eventDetails.adding-resource-error')
      );
    } finally {
      setReservingResource(false);
    }
  };



  // Funkcija za otvaranje modala za resurse
  const openResourceModal = () => {
    // Pre-selektuj resurse koji su već u korpi
    const preSelectedResources = {};
    
    cartResources.forEach(resource => {
      const resourceId = resource.resursId || resource.ResursId || resource.id;
      preSelectedResources[resourceId] = true;
    });
    
    setSelectedResources(preSelectedResources);
    setResourceModalVisible(true);
  };

  // Funkcija za zatvaranje modala za resurse
  const closeResourceModal = () => {
    setResourceModalVisible(false);
    setSelectedResources({});
  };

  // Funkcija za toggle selektovanja resursa
  const toggleResourceSelection = (resourceId) => {
    // Ne dozvoli odselektovanje resursa koji su već u korpi
    const isAlreadyInCart = cartResources.some(r => (r.resursId || r.ResursId || r.id) === resourceId);
    if (isAlreadyInCart) {
      return; // Ne radi ništa ako je resurs već u korpi
    }
    
    setSelectedResources(prev => ({
      ...prev,
      [resourceId]: !prev[resourceId]
    }));
  };

  // Funkcija za dodavanje selektovanih resursa u korpu
  const addSelectedResourcesToCart = async () => {
    const selectedResourceIds = Object.keys(selectedResources).filter(id => selectedResources[id]);
    
    if (selectedResourceIds.length === 0) {
      Alert.alert(t('eventDetails.error-text'), t('eventDetails.please-select-resources-for-cart'));
      return;
    }

    try {
      setReservingResource(true);
      
      const selectedResourceObjects = getReservableResources().filter(resource => 
        selectedResourceIds.includes(resource.resursId || resource.ResursId || resource.id)
      );

      // Filtriraj resurse koji već nisu u korpi
      const newResources = selectedResourceObjects.filter(resource => !isResourceInCart(resource.resursId || resource.ResursId || resource.id));
      
      if (newResources.length === 0) {
        Alert.alert("Info", t('eventDetails.resources-already-in-cart'));
        closeResourceModal();
        return;
      }

      for (const resource of newResources) {
        const resourceRequest = {
          eventId: eventIdRef.current,
          resursId: resource.resursId || resource.ResursId || resource.id,
          cena: resource.cena || resource.Cena || 0,
          naziv: resource.naziv || resource.Naziv || 'Resurs'
        };

        const response = await apiService.fetchWithAuth(`/api/cart/${userData.id}/dodaj-resurs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(resourceRequest)
        });

        if (!response) {
          throw new Error('Neuspešan odgovor od servera');
        }
      }

      // Dodaj u listu resursa u korpi
      setCartResources(prev => [...prev, ...newResources]);
      
      // Osveži stanje iz backend-a da se osigura konzistentnost
      await fetchCartResources();
      
      Alert.alert(
        t('eventDetails.succesfully-added'), 
        `${newResources.length} ${t('eventDetails.succesfully-added-v3')}`
      );
      
      closeResourceModal();
    } catch (error) {
      Alert.alert(
        t('eventDetails.error-text'), 
        t('eventDetails.adding-resource-error')
      );
    } finally {
      setReservingResource(false);
    }
  };

  // Dohvati resurse iz korpe za ovaj event
  const fetchCartResources = useCallback(async () => {
    if (!userData?.id || !eventIdRef.current) return;
    
    try {
      // Dohvati korisnikovu korpu
      const cartResponse = await apiService.fetchWithAuth(`/api/cart/${userData.id}`);
      
      if (cartResponse && Array.isArray(cartResponse)) {
        // cartResponse je direktno niz CartItem-ova
        const eventCartResources = cartResponse.filter(
          item => item.eventId === eventIdRef.current && item.tipKarte === 'resurs'
        );
        
        
        // Mapiraj resurse iz korpe sa podacima iz eventResources
        const mappedCartResources = eventCartResources.map(cartItem => {
          const matchingResource = eventResources.find(eventRes => 
            (eventRes.resursId || eventRes.ResursId || eventRes.id) === 
            (cartItem.resursId || cartItem.ResursId || cartItem.id)
          );
          
          if (matchingResource) {
            return {
              ...matchingResource,
              resursId: cartItem.resursId || cartItem.ResursId || cartItem.id,
              cena: cartItem.cena || cartItem.Cena || 0,
              naziv: cartItem.naziv || cartItem.Naziv || 'Resurs'
            };
          }
          
          // Ako nema matching resource, koristi podatke iz korpe
          return {
            resursId: cartItem.resursId || cartItem.ResursId || cartItem.id,
            cena: cartItem.cena || cartItem.Cena || 0,
            naziv: cartItem.naziv || cartItem.Naziv || 'Resurs',
            nazivDogadjaja: cartItem.nazivDogadjaja || cartItem.NazivDogadjaja || 'Događaj',
            opis: cartItem.opis || cartItem.Opis || '',
            dostupno: 0, // Već je u korpi
            zaRezervaciju: false // Već je u korpi
          };
        });
        
        setCartResources(mappedCartResources);
      }
    } catch (error) {
      console.error('Greška pri dohvatanju resursa iz korpe:', error);
    }
  }, [userData?.id, eventResources]);

  useEffect(() => {
    if (userData?.id && eventIdRef.current) {
      fetchCartResources();
    }
  }, [userData?.id, eventIdRef.current, fetchCartResources]);

  // Dodatni useEffect za osvežavanje resursa iz korpe kada se promene eventResources
  useEffect(() => {
    if (eventResources.length > 0 && userData?.id && eventIdRef.current) {
      fetchCartResources();
    }
  }, [eventResources, userData?.id, eventIdRef.current, fetchCartResources]);

  // Osveži resurse iz korpe svaki put kada se ekran fokusira
  useFocusEffect(
    useCallback(() => {
      if (userData?.id && eventIdRef.current) {
        fetchCartResources();
      }
    }, [userData?.id, eventIdRef.current])
  );

  // Funkcija za uklanjanje resursa iz korpe
  const removeResourceFromCart = async (resourceId) => {
    try {
      const resource = cartResources.find(r => (r.resursId || r.ResursId || r.id) === resourceId);
      if (!resource) return;

      const params = new URLSearchParams({
        eventId: eventIdRef.current,
        resursId: resourceId,
      });

      const response = await apiService.fetchWithAuth(`/api/cart/${userData.id}/obrisi-resurs?${params.toString()}`, {
        method: 'DELETE',
      });

      if (response) {
        // Ukloni iz liste resursa u korpi
        setCartResources(prev => prev.filter(r => (r.resursId || r.ResursId || r.id) !== resourceId));
        
        // Osveži stanje iz backend-a da se osigura konzistentnost
        await fetchCartResources();
        
        Alert.alert(
          t('eventDetails.succesfully-removed'), 
          `${t('eventDetails.succesfully-removed-v2')} "${resource.naziv || resource.Naziv}" ${t('eventDetails.succesfully-removed-v3')}`
        );
      }
    } catch (error) {
      Alert.alert(
        t('eventDetails.error-text'), 
        t('eventDetails.cart-removing-error')
      );
    }
  };

  return (
    <ScrollView 
      style={styles.container} 
      nestedScrollEnabled={true}
      scrollEnabled={!isMapTouching}
    >
      <LinearGradient
        colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
        style={{ flex: 1 }}
      >
        <Navbar />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 20 }}>
          <TouchableOpacity onPress={() => navigation.navigate("Events")}>
            <Ionicons name="arrow-back" size={28} color={theme.colors.text} />
          </TouchableOpacity>

          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              {event.naziv || event.Naziv || event.title || 'Naziv događaja'}
            </Text>
          </View>
        </View>

      {/* Naziv događaja */}
      <View style={[styles.titleUnderline, { backgroundColor: theme.colors.border }]} />
      {/* Opis događaja */}
      {(event.opis || event.Opis) && (
        <Text style={[styles.description, { color: theme.colors.textSecondary }]}>{event.opis || event.Opis}</Text>
      )}
      {/* Datum i vreme */}
      <View style={[styles.infoSection, { backgroundColor: theme.colors.surface }]}> 
        <View style={styles.infoRow}>
          <MaterialIcons name='date-range' size={24} color={theme.colors.primaryIcon} />
          <Text style={[styles.infoLabel, { color: theme.colors.text }]}>{t('eventDetails.info.date')}</Text>
          <Text style={[styles.infoValue, { color: theme.colors.textSecondary }]}> {
            (() => {
              const datumOd = event.datumOd || event.DatumOd;
              const datumDo = event.datumDo || event.DatumDo;
              if (!datumOd) return '-';
              const startDate = new Date(datumOd).toLocaleDateString('sr-RS');
              if (datumDo) {
                const endDate = new Date(datumDo).toLocaleDateString('sr-RS');
                return `${startDate} - ${endDate}`;
              }
              return startDate;
            })()
          }</Text>
        </View>
        {(event.vremePocetka || event.VremePocetka) && (
          <View style={styles.infoRow}>
            <MaterialIcons name='access-time' size={24} color={theme.colors.primaryIcon} />
            <Text style={[styles.infoLabel, { color: theme.colors.text }]}>{t('eventDetails.info.time')}</Text>
            <Text style={[styles.infoValue, { color: theme.colors.textSecondary }]}> {event.vremePocetka || event.VremePocetka} </Text>
          </View>
        )}
      </View>
      {/* Mapa događaja */}
      <View 
        style={{height: 220, margin: 16, borderRadius: 12, overflow: 'hidden', elevation: 2}}
        onTouchStart={() => setIsMapTouching(true)}
        onTouchEnd={() => setIsMapTouching(false)}
        onTouchCancel={() => setIsMapTouching(false)}
      >
        {/* Dugme za prebacivanje tipa mape */}
        <View style={{ position: 'absolute', top: 10, left: 10, zIndex: 1000 }}>
          <TouchableOpacity
            onPress={() => setMapType(t => t === 'standard' ? 'satellite' : 'standard')}
            style={{ 
              flexDirection: 'row', 
              alignItems: 'center', 
              backgroundColor: '#E9F0FF', 
              borderRadius: 9, 
              paddingHorizontal: 11, 
              paddingVertical: 6,
              elevation: 2
            }}
          >
            <Text style={{ fontSize: 18, color: "#486BA2" }}>
              {mapType === 'standard' ? "🛰️" : "🌍"}
            </Text>
            <Text style={{ marginLeft: 5, color: '#486BA2', fontWeight: 'bold', fontSize: 15 }}>
              {mapType === 'standard' ? t('eventDetails.satellite') : t('eventDetails.map-icon')}
            </Text>
          </TouchableOpacity>
        </View>
        {(() => {
          // Odredi centar mape na osnovu markera, resursa i granica
          let centerLat = 44.7866; // Beograd kao fallback
          let centerLng = 20.4489;
          
          // Pripremi sve markere (iz baze + resursi)
          const allMarkers = [];
          
          // Dodaj markere iz baze
          if (event.lokacije?.[0]?.markeri?.length > 0) {
            event.lokacije[0].markeri.forEach(marker => {
              const lat = marker.lat ?? marker.Lat ?? 0;
              const lng = marker.lon ?? marker.Lon ?? 0;
              
              allMarkers.push({
                lat: lat,
                lng: lng,
                naziv: marker.naziv || marker.Naziv || 'Marker',
                opis: marker.opis || marker.Opis || '',
                customIcon: marker.customIcon || marker.CustomIcon,
                iconType: marker.iconType || marker.IconType || 'default',
                boja: marker.boja || marker.Boja || 'red',
                velicina: marker.velicina || marker.Velicina || 'medium',
                oblik: marker.oblik || marker.Oblik || 'default',
                type: 'base'
              });
            });
          }
          
          // Dodaj resurse sa koordinatama
          if (event.resursi?.length > 0) {
            event.resursi
              .filter(res => (res.lat !== undefined && res.lng !== undefined) || 
                             (res.latitude !== undefined && res.longitude !== undefined) ||
                             (res.lat !== undefined && res.lon !== undefined))
              .forEach(res => {
                const lat = res.lat || res.latitude || 0;
                const lng = res.lon || res.lng || res.longitude || 0;
                
                allMarkers.push({
                  lat: lat,
                  lng: lng,
                  naziv: res.naziv || res.Naziv || res.name || 'Resurs',
                  opis: res.opis || res.Opis || res.description || '',
                  customIcon: res.customIcon || res.CustomIcon,
                  iconType: res.iconType || res.IconType || 'default',
                  boja: res.boja || res.Boja || 'red',
                  velicina: res.velicina || res.Velicina || 'medium',
                  oblik: res.oblik || res.Oblik || 'default',
                  type: 'resource'
                });
              });
          }
          
          // Konvertuj granice
          const boundaries = convertBoundariesToPolygons(event.lokacije?.[0]?.granice || event.lokacije[0]?.Granice || []);
          
          // Izračunaj centar na osnovu svih dostupnih podataka
          if (allMarkers.length > 0) {
            // Koristi prvi marker kao centar
            centerLat = allMarkers[0].lat;
            centerLng = allMarkers[0].lng;
          } else if (boundaries.length > 0 && boundaries[0].coordinates.length > 0) {
            // Koristi centar prve granice
            const coords = boundaries[0].coordinates;
            centerLat = coords.reduce((sum, coord) => sum + coord.latitude, 0) / coords.length;
            centerLng = coords.reduce((sum, coord) => sum + coord.longitude, 0) / coords.length;
          }
          
          // Fallback marker ako nema markera ni resursa
          if (allMarkers.length === 0) {
            allMarkers.push({
              lat: centerLat,
              lng: centerLng,
              naziv: event.lokacije && event.lokacije[0] && event.lokacije[0].grad ? event.lokacije[0].grad : 'Beograd',
              opis: 'Lokacija događaja',
              type: 'fallback'
            });
          }
          
          // Konvertuj markere u format za LeafletMap
          const pins = allMarkers.map(marker => {
            // Odredi emoji na osnovu tipa markera
            let emoji = '📍'; // default
            if (marker.type === 'resource') {
              emoji = '🏢'; // resurs
            } else if (marker.type === 'base') {
              emoji = '📍'; // osnovni marker
            } else if (marker.type === 'fallback') {
              emoji = '🏛️'; // fallback
            }
            
            return {
              lat: Number(marker.lat),
              lng: Number(marker.lng),
              emoji: emoji,
              title: marker.naziv || marker.title || 'Marker',
              desc: marker.opis || marker.description || '',
              tip: marker.type || 'unknown',
              // Dodaj sve potrebne formate koji LeafletMap očekuje
              Pozicija: {
                latitude: Number(marker.lat),
                longitude: Number(marker.lng)
              },
              Naziv: marker.naziv || marker.title || 'Marker',
              Opis: marker.opis || marker.description || '',
              Emoji: emoji,
              // Dodaj custom ikonice
              customIcon: marker.customIcon || marker.CustomIcon || '',
              iconType: marker.iconType || marker.IconType || 'default',
              boja: marker.boja || marker.Boja || 'red',
              velicina: marker.velicina || marker.Velicina || 'medium',
              oblik: marker.oblik || marker.Oblik || 'default'
            };
          });

          // Konvertuj granice u zone za LeafletMap
          const zones = boundaries.map(boundary => ({
            coords: boundary.coordinates.map(coord => [coord.latitude, coord.longitude]),
            stroke: boundary.color || '#ff0000',
            fill: boundary.color || '#ff0000',
            desc: boundary.name || 'Zona',
            // Dodaj sve potrebne formate koji LeafletMap očekuje
            Tacke: boundary.coordinates.map(coord => ({
              latitude: coord.latitude,
              longitude: coord.longitude
            })),
            Boja: boundary.color || '#ff0000',
            Opis: boundary.name || 'Zona'
          }));

          return (
            <View style={{ flex: 1 }}>
              <LeafletMap
                center={{ 
                  latitude: Number(centerLat) || 44.7866, 
                  longitude: Number(centerLng) || 20.4489 
                }}
                pins={pins}
                zones={zones}
                mapType={mapType}
                onPinPress={(pin) => {
                  // Prikaži informacije o markeru
                  Alert.alert(
                    pin.title || pin.Naziv || 'Marker',
                    pin.desc || pin.Opis || 'Nema opisa',
                    [
                      { text: t('eventDetails.close'), style: 'cancel' },
                      { 
                        text: t('eventDetails.show-on-map'), 
                        onPress: () => {
                          // Otvori sistemske mape sa koordinatama markera
                          const lat = pin.lat || pin.Pozicija?.latitude;
                          const lng = pin.lng || pin.Pozicija?.longitude;
                          const title = pin.title || pin.Naziv || 'Marker';
                          
                          if (lat && lng) {
                            // Konvertuj u brojeve ako nisu
                            const numLat = parseFloat(lat);
                            const numLng = parseFloat(lng);
                            
                            if (!isNaN(numLat) && !isNaN(numLng)) {
                              openSystemMaps(numLat, numLng, title);
                            } else {
                              Alert.alert(t('eventDetails.error-text'), t('eventDetails.invalid-coordinates'));
                            }
                          } else {
                            Alert.alert(t('eventDetails.error-text'), t('eventDetails.invalid-coordinates'));
                          }
                        }
                      }
                    ]
                  );
                }}
              />
            </View>
          );
        })()}
      </View>
      
      {/* Dugme za otvaranje lokacije događaja u sistemskim mapama */}
      {(() => {
        // Proveri da li događaj ima bilo kakve koordinate
        const hasEventCoordinates = event.lokacije?.[0]?.markeri?.length > 0 || 
                                   event.resursi?.some(res => (res.lat !== undefined && res.lng !== undefined) || 
                                                             (res.latitude !== undefined && res.longitude !== undefined) ||
                                                             (res.lat !== undefined && res.lon !== undefined));
        
        if (hasEventCoordinates) {
          // Uzmi prve dostupne koordinate
          let lat, lng;
          if (event.lokacije?.[0]?.markeri?.length > 0) {
            const marker = event.lokacije[0].markeri[0];
            lat = marker.lat || marker.Lat;
            lng = marker.lon || marker.Lon;
          } else if (event.resursi?.length > 0) {
            const resource = event.resursi.find(res => (res.lat !== undefined && res.lng !== undefined) || 
                                                      (res.latitude !== undefined && res.longitude !== undefined) ||
                                                      (res.lat !== undefined && res.lon !== undefined));
            if (resource) {
              lat = resource.lat || resource.latitude;
              lng = resource.lng || resource.lon || resource.longitude;
            }
          }
          
          if (lat && lng) {
            return (
              <View style={styles.locationButtonContainer}>
                <TouchableOpacity
                  style={styles.locationButton}
                  onPress={() => {
                    const title = event.naziv || event.Naziv || 'Lokacija događaja';
                    
                    // Konvertuj u brojeve ako nisu
                    const numLat = parseFloat(lat);
                    const numLng = parseFloat(lng);
                    
                    if (!isNaN(numLat) && !isNaN(numLng)) {
                      openSystemMaps(numLat, numLng, title);
                    } else {
                      Alert.alert(t('eventDetails.error-text'), t('eventDetails.invalid-coordinates'));
                    }
                  }}
                >
                  <MaterialIcons name="location-on" size={20} color="#fff" />
                  <Text style={styles.locationButtonText}>{t('eventDetails.open-in-maps')}</Text>
                </TouchableOpacity>
              </View>
            );
          }
        }
        return null;
      })()}

      {images.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.gallery}
        >
                     {images.map((img, index) => {
             const fileUri = imageUris[index];
             
             return (
               <Image
                 key={index}
                 source={fileUri ? { uri: fileUri } : null}
                 style={styles.image}
                 resizeMode="cover"
                 onError={(error) => {}}
               />
             );
           })}
        </ScrollView>
      )}

      <View style={[styles.infoSection, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.infoRow}>
          <MaterialIcons name='location-on' size={24} color={theme.colors.primaryIcon} />
          <Text style={[styles.infoLabel, { color: theme.colors.text }]}>{t('eventDetails.info.location')}</Text>
          <Text style={[styles.infoValue, { color: theme.colors.textSecondary }]} >
            {event.lokacije && event.lokacije[0] && event.lokacije[0].grad
              ? event.lokacije[0].grad
              : 'Beograd'}
          </Text>
        </View>
        {event.lokacije && event.lokacije[0] && event.lokacije[0].mapa && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <MaterialIcons name='map' size={20} color={theme.colors.primaryIcon} />
            <Text style={{ color: theme.colors.text, marginLeft: 4, fontSize: 14 }}>
              {event.lokacije[0].mapa}
            </Text>
          </View>
        )}
        
        {/* Dugme za otvaranje lokacije u mapama ako postoje koordinate */}
        {(() => {
          // Proveri da li postoje koordinate za lokaciju
          const hasLocationCoordinates = event.lokacije?.[0]?.markeri?.length > 0 || 
          event.resursi?.some(res => (res.lat !== undefined && res.lng !== undefined) || 
          (res.latitude !== undefined && res.longitude !== undefined) ||
          (res.lat !== undefined && res.lon !== undefined));
          
          if (hasLocationCoordinates) {
            // Uzmi prve dostupne koordinate
            let lat, lng;
            if (event.lokacije?.[0]?.markeri?.length > 0) {
              const marker = event.lokacije[0].markeri[0];
              lat = marker.lat || marker.Lat;
              lng = marker.lon || marker.Lon;
            } else if (event.resursi?.length > 0) {
              const resource = event.resursi.find(res => (res.lat !== undefined && res.lng !== undefined) || 
              (res.latitude !== undefined && res.longitude !== undefined) ||
              (res.lat !== undefined && res.lon !== undefined));
              if (resource) {
                lat = resource.lat || resource.latitude;
                lng = resource.lng || resource.lon || resource.longitude;
              }
            }
          }
          return null;
        })()}
      </View>

      {/* Tab sistem za ulaznice i resurse */}
      <View style={[styles.tabSection, { backgroundColor: theme.colors.surface }]}>
        {/* Tab dugmići - uvek prikaži oba taba */}
        <View style={[styles.detailTabContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <TouchableOpacity
            style={[
              styles.detailTabButton,
              activeDetailTab === 'tickets' && styles.activeDetailTabButton
            ]}
            onPress={() => setActiveDetailTab('tickets')}
          >
            <Text style={[
              styles.detailTabButtonText,
              activeDetailTab === 'tickets' && styles.activeDetailTabButtonText
            ]}>
              {t('eventDetails.ticket-types')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.detailTabButton,
              activeDetailTab === 'resources' && styles.activeDetailTabButton
            ]}
            onPress={() => setActiveDetailTab('resources')}
          >
            <Text style={[
              styles.detailTabButtonText,
              activeDetailTab === 'resources' && styles.activeDetailTabButtonText
            ]}>
              {t('eventDetails.resources')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab sadržaj */}
        {activeDetailTab === 'tickets' && (
          <View style={styles.tabContent}>
            <Text style={[styles.label, { color: theme.colors.text }]}>{t('eventDetails.tickets.title')}</Text>
            
            {ticketTypeGroups.length > 0 ? (
              // Prikaži tipove ulaznica ako postoje
              ticketTypeGroups.map((ticketType, tipIdx) => (
                <View key={tipIdx} style={styles.ticketTypeContainer}>
                  {/* Header za tip ulaznice */}
                  <TouchableOpacity
                    style={styles.ticketTypeHeader}
                    onPress={() => {
                      // Toggle expanded state
                      const newGroups = [...ticketTypeGroups];
                      newGroups[tipIdx].isExpanded = !newGroups[tipIdx].isExpanded;
                      setTicketTypeGroups(newGroups);
                    }}
                  >
                    <Text style={styles.ticketTypeTitle}>{ticketType.tip}</Text>
                    <View style={styles.ticketTypeHeaderRight}>
                      <Text style={styles.ticketTypeCount}>
                        {ticketType.tickets.length} {ticketType.tickets.length === 1 ? t('ticket-type-modal.option') : t('ticket-type-modal.options')}
                      </Text>
                      <Ionicons 
                        name={ticketType.isExpanded ? "chevron-up" : "chevron-down"} 
                        size={20} 
                        color="#0f3460" 
                      />
                    </View>
                  </TouchableOpacity>

                  {/* Expandable sadržaj */}
                  {ticketType.isExpanded && (
                    <View style={styles.ticketTypeExpandedContent}>
                      {ticketType.tickets.map((ticket, ticketIdx) => (
                        <View key={ticketIdx} style={styles.ticketCard}>
                          <View style={styles.ticketInfo}>
                            <Text style={styles.ticketType}>{ticket.tip}</Text>
                            {ticket.description && (
                              <Text style={styles.ticketDescription}>{ticket.description}</Text>
                            )}
                            {ticket.datum && (
                              <Text style={styles.ticketDate}>
                                {new Date(ticket.datum).toLocaleDateString('sr-RS', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric'
                                })}
                              </Text>
                            )}
                          </View>
                          <View style={styles.ticketDetails}>
                            {ticket.cena === 0 ? (
                              <Text style={styles.ticketQtyFree}>
                                {t('eventDetails.quantity')}: {ticket.kolicina}
                              </Text>
                            ) : (
                              <>
                                <Text style={styles.ticketPrice}>{ticket.cena} RSD</Text>
                                <Text style={styles.ticketQty}>{t('eventDetails.info.available')} {ticket.kolicina}</Text>
                              </>
                            )}
                          </View>
                          {!ticket.available && (
                            <View style={styles.soldOutBadge}>
                              <Text style={styles.soldOutText}>{t('eventDetails.info.soldOut')}</Text>
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ))
            ) : (
              // Poruka za besplatne događaje
              <View style={styles.noResourcesContainer}>
                <View style={styles.noResourcesIcon}>
                  <Ionicons name="gift-outline" size={48} color={theme.colors.textSecondary} />
                </View>
                <Text style={[styles.noResourcesTitle, { color: theme.colors.text }]}>
                  {t('eventDetails.free-event')}
                </Text>
                <Text style={[styles.noResourcesText, { color: theme.colors.textSecondary }]}>
                  {t('eventDetails.free-event-text')}
                </Text>
              </View>
            )}
          </View>
        )}

        {activeDetailTab === 'resources' && (
          <View style={styles.tabContent}>
            {loadingResources ? (
              <View style={styles.loadingContainer}>
                <LocationLoader 
                  size="small" 
                  text="Učitavanje resursa..."
                  showText={true}
                />
              </View>
            ) : hasReservableResources() ? (
              <>
                <Text style={[styles.label, { color: theme.colors.text }]}>{t('eventDetails.available-resources')}</Text>
                {getReservableResources().map((resource, resIdx) => {
                  // Proveri da li resurs ima koordinate
                  const hasCoordinates = (resource.lat !== undefined && resource.lng !== undefined) || 
                  (resource.latitude !== undefined && resource.longitude !== undefined) ||
                  (resource.lat !== undefined && resource.lon !== undefined);
                  
                  return (
                  <View key={resIdx} style={styles.resourceTypeContainer}>
                    <View style={styles.resourceCard}>
                      <View style={styles.resourceInfo}>
                        <Text style={styles.resourceName}>
                          {resource.naziv || resource.Naziv || `Resurs ${resIdx + 1}`}
                        </Text>
                        {(resource.opis || resource.Opis) && (
                          <Text style={styles.resourceDescription}>{resource.opis || resource.Opis}</Text>
                        )}
                          {/* Prikaži dugme za otvaranje mape ako resurs ima koordinate */}
                          {hasCoordinates && (
                            <TouchableOpacity
                              style={styles.mapButton}
                              onPress={() => {
                                const lat = resource.lat || resource.latitude;
                                const lng = resource.lng || resource.lon || resource.longitude;
                                const title = resource.naziv || resource.Naziv || 'Resurs';
                                
                                // Konvertuj u brojeve ako nisu
                                const numLat = parseFloat(lat);
                                const numLng = parseFloat(lng);
                                
                                if (!isNaN(numLat) && !isNaN(numLng)) {
                                  openSystemMaps(numLat, numLng, title);
                                } else {
                                  Alert.alert(t('eventDetails.error-text'), t('eventDetails.invalid-coordinates'));
                                }
                              }}
                            >
                              <MaterialIcons name="map" size={16} color={theme.colors.primaryIcon} />
                              <Text style={styles.mapButtonText}>{t('eventDetails.show-on-map')}</Text>
                            </TouchableOpacity>
                          )}
                      </View>
                      <View style={styles.resourceDetails}>
                        {(() => {
                          // Backend vraća podatke direktno u root objektu
                          const cena = resource.cena || resource.Cena || 0;
                          const dostupnaKolicina = resource.dostupno || resource.Dostupno || 0;
                          
                          if (cena === 0) {
                            return (
                              <Text style={styles.resourceQtyFree}>
                                  {t('eventDetails.available')} {dostupnaKolicina}
                              </Text>
                            );
                          } else {
                            return (
                              <>
                                <Text style={styles.resourcePrice}>{cena} RSD</Text>
                                  <Text style={styles.resourceQty}>{t('eventDetails.available')}  {dostupnaKolicina}</Text>
                              </>
                            );
                          }
                        })()}
                      </View>
                    </View>
                  </View>
                  );
                })}
                
                {/* Prikaži resurse koji su već u korpi */}
                {cartResources.length > 0 && (
                  <>
                    <Text style={[styles.label, { color: theme.colors.text, marginTop: 20, marginBottom: 10 }]}>
                      {t('eventDetails.resources-in-cart')} 
                    </Text>
                    {cartResources.map((resource, resIdx) => {
                      // Proveri da li resurs ima koordinate
                      const hasCoordinates = (resource.lat !== undefined && resource.lng !== undefined) || 
                      (resource.latitude !== undefined && resource.longitude !== undefined) ||
                      (resource.lat !== undefined && resource.lon !== undefined);
                      
                      return (
                        <View key={resIdx} style={styles.cartResourceContainer}>
                          <View style={styles.resourceCard}>
                            <View style={styles.resourceInfo}>
                              <Text style={styles.cartResourceName}>
                                {resource.naziv || resource.Naziv || `Resurs ${resIdx + 1}`}
                              </Text>
                              {(resource.opis || resource.Opis) && (
                                <Text style={styles.cartResourceDescription}>{resource.opis || resource.Opis}</Text>
                              )}
                              {/* Prikaži dugme za otvaranje mape ako resurs ima koordinate */}
                              {hasCoordinates && (
                                <TouchableOpacity
                                  style={styles.mapButton}
                                  onPress={() => {
                                    const lat = resource.lat || resource.latitude;
                                    const lng = resource.lng || resource.lon || resource.longitude;
                                    const title = resource.naziv || resource.Naziv || 'Resurs';
                                    
                                    // Konvertuj u brojeve ako nisu
                                    const numLat = parseFloat(lat);
                                    const numLng = parseFloat(lng);
                                    
                                    if (!isNaN(numLat) && !isNaN(numLng)) {
                                      openSystemMaps(numLat, numLng, title);
                                    } else {
                                      Alert.alert(t('eventDetails.error-text'), t('eventDetails.invalid-coordinates'));
                                    }
                                  }}
                                >
                                  <MaterialIcons name="map" size={16} color={theme.colors.primaryIcon} />
                                  <Text style={styles.mapButtonText}>{t('eventDetails.show-on-map')} </Text>
                                </TouchableOpacity>
                              )}
                              
                              {/* Badge da je u korpi */}
                              <View style={styles.cartResourceBadge}>
                                <MaterialIcons name="shopping-cart" size={12} color="#28a745" />
                                <Text style={styles.cartResourceBadgeText}>{t('eventDetails.in-cart')} </Text>
                              </View>
                            </View>
                            <View style={styles.resourceDetails}>
                              <Text style={styles.cartResourcePrice}>
                                {resource.cena || resource.Cena || 0} RSD
                              </Text>
                              <TouchableOpacity
                                style={styles.cartResourceRemoveBtn}
                                onPress={() => removeResourceFromCart(resource.resursId || resource.ResursId || resource.id)}
                              >
                                <MaterialIcons name="remove-shopping-cart" size={16} color="#fff" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </>
                )}
                
                {/* Dugme za dodavanje resursa u korpu - prikaži samo za besplatne događaje */}
                {ticketTypes.length === 0 && (
                  <>
                    {isGuest ? (
                      <View style={styles.guestResourceMessage}>
                        <Text style={styles.guestResourceMessageText}>
                          {t('eventDetails.sign-in-resources-to-cart')} 
                        </Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={[
                          styles.reserveResourceButton, 
                          { backgroundColor: theme.colors.primary }
                        ]}
                        onPress={() => openResourceModal()}
                      >
                        <Text style={styles.reserveResourceButtonText}>
                          {t('eventDetails.add-resources-to-cart')} 
                        </Text>
                      </TouchableOpacity>
                    )}
                  </>
                )}

              </>
            ) : (
              <View style={styles.noResourcesContainer}>
                <View style={styles.noResourcesIcon}>
                  <Ionicons name="cube-outline" size={48} color={theme.colors.textSecondary} />
                </View>
                <Text style={[styles.noResourcesTitle, { color: theme.colors.text }]}>
                  {t('eventDetails.no-available-resources')} 
                </Text>
                <Text style={[styles.noResourcesText, { color: theme.colors.textSecondary }]}>
                  {t('eventDetails.no-available-resources-text')}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Dani događaja kao accordion */}
      {(event.dani || event.Dani) && (event.dani || event.Dani).length > 0 && (
        <View style={[styles.daysSection, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.label, { color: theme.colors.text }]}>{t('eventDetails.info.eventDays')}</Text>
          {(event.dani || event.Dani).map((dan, idx) => (
            <View key={idx} style={styles.dayAccordion}>
              <TouchableOpacity
                style={styles.dayHeader}
                onPress={() => setExpandedDay(expandedDay === idx ? null : idx)}
              >
                <Text style={[styles.dayTitle, { color: theme.colors.primaryIcon }]}>{dan.Naziv || dan.naziv || `${t('eventDetails.info.day')} ${idx+1}`}</Text>
                <AntDesign name={expandedDay === idx ? 'up' : 'down'} size={18} color={theme.colors.primaryIcon} />
              </TouchableOpacity>
              {expandedDay === idx && (
                <View style={styles.dayContent}>
                  <Text style={[styles.dayInfo, { color: theme.colors.textSecondary }]}>{t('eventDetails.info.date')} {dan.Datum ? new Date(dan.Datum).toLocaleDateString('sr-RS') : dan.datum ? new Date(dan.datum).toLocaleDateString('sr-RS') : '-'}</Text>
                  <Text style={[styles.dayInfo, { color: theme.colors.textSecondary }]}>{t('eventDetails.info.time')} {dan.VremePocetka || dan.vremePocetka || '-'} - {dan.VremeZavrsetka || dan.vremeZavrsetka || '-'}</Text>
                  <Text style={[styles.dayInfo, { color: theme.colors.textSecondary }]}>{t('eventDetails.info.description')} {dan.Opis || dan.opis || '-'}</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Tooltip za goste na dugmetu Kupi kartu */}
      <View style={{position:'relative', marginBottom: 24, marginHorizontal: 16}}>
        <TouchableOpacity
          style={[styles.buyButtonFull, { backgroundColor: theme.colors.primary }]}
          onPress={() => {
            if (isGuest) setShowGuestOverlay(true);
            else setModalVisible(true);
          }}
        >
          <Text style={styles.buyText}>{t('eventDetails.buyTicket')}</Text>
        </TouchableOpacity>
        {isGuest && (
          <View style={styles.guestTooltip}>
            <Text style={styles.guestTooltipText}>{t('eventDetails.guestTooltip')}</Text>
          </View>
        )}
      </View>

      {/* Fallback slika ako nema slika */}
      {images.length === 0 && (
        <View style={{alignItems:'center', marginVertical:16}}>
          <Image source={require('../../assets/no-image.png')} style={{width:120, height:120, opacity:0.3}} />
          <Text style={{color:'#888'}}>{t('eventDetails.noImages')}</Text>
        </View>
      )}

      {/* Slični događaji */}
      {similarEvents.length > 0 && (
        <View style={[styles.similarEventsSection, { marginTop: 16 }]}>
          <Text style={styles.similarEventsTitle}>{t('eventDetails.similarEvents.title')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.similarEventsContainer}
          >
            {similarEvents.map((similarEvent, index) => (
              <TouchableOpacity
                key={similarEvent.id || similarEvent._id || index}
                style={styles.similarEventCard}
                onPress={() => navigation.navigate('EventDetails', { event: similarEvent })}
              >
                {similarEvent.slike && similarEvent.slike.length > 0 ? (
                  <Image
                    source={{ uri: `data:image/jpeg;base64,${similarEvent.slike[0].base64 || similarEvent.slike[0].Base64}` }}
                    style={styles.similarEventImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.similarEventNoImage}>
                    <MaterialIcons name="event" size={40} color="#ccc" />
                  </View>
                )}
                <View style={styles.similarEventInfo}>
                  <Text style={styles.similarEventName} numberOfLines={2}>
                    {similarEvent.naziv || similarEvent.Naziv}
                  </Text>
                  <Text style={styles.similarEventDate}>
                    {similarEvent.datumOd
                      ? new Date(similarEvent.datumOd).toLocaleDateString('sr-RS')
                      : similarEvent.DatumOd
                        ? new Date(similarEvent.DatumOd).toLocaleDateString('sr-RS')
                        : '-'}
                  </Text>
                  <Text style={styles.similarEventLocation}>
                    {similarEvent.lokacije && similarEvent.lokacije[0] && similarEvent.lokacije[0].grad
                      ? similarEvent.lokacije[0].grad
                      : similarEvent.Lokacije && similarEvent.Lokacije[0] && similarEvent.Lokacije[0].Grad
                        ? similarEvent.Lokacije[0].Grad
                        : '-'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {loadingSimilar && (
        <View style={styles.loadingContainer}>
          <LocationLoader 
            size="small" 
            text={t('eventDetails.similarEvents.loading')}
            showText={true}
          />
        </View>
      )}

      <TicketTypeSelectorModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        ticketTypes={(() => {
          const tipoviUlaznica = event.tipoviUlaznica || event.TipoviUlaznica || event.ticketTypes || [];
          
          if (!tipoviUlaznica || tipoviUlaznica.length === 0) {
            return [];
          }
          
          // Konvertuj novu strukturu u format koji očekuje TicketTypeSelectorModal
          return tipoviUlaznica.map(tip => {
            const result = {
              tip: tip.Tip || tip.tip
            };
            
            // Nova struktura - BundleKarta
            if (tip.BundleKarta) {
              result.bundle = {
                cena: Number(tip.BundleKarta.Cena) || 0,
                kolicina: tip.BundleKarta.Kolicina,
                brKupljenihKarata: tip.BundleKarta.BrKupljenihKarata || 0,
                aktivna: tip.BundleKarta.Aktivna !== false, // Default true ako nije eksplicitno false
                ticketType: 'bundle' // Dodaj ticketType
              };
            } else if (tip.bundleKarta) {
              result.bundle = {
                cena: Number(tip.bundleKarta.cena) || 0,
                kolicina: tip.bundleKarta.kolicina,
                brKupljenihKarata: tip.bundleKarta.brKupljenihKarata || 0,
                aktivna: tip.bundleKarta.aktivna !== false, // Default true ako nije eksplicitno false
                ticketType: 'bundle' // Dodaj ticketType
              };
            }
            
            // DnevneKarte - FILTRIRAJ PROŠLE DANE
            if (tip.DnevneKarte && tip.DnevneKarte.length > 0) {
              const validDnevneKarte = tip.DnevneKarte.filter(dk => {
                const datum = dk.Datum || dk.datum;
                if (!datum) return false;
                
                // Proveri da li je datum prošao
                const danas = new Date();
                danas.setHours(0, 0, 0, 0); // Resetuj vreme na početak dana
                const datumKarte = new Date(datum);
                datumKarte.setHours(0, 0, 0, 0);
                
                return datumKarte >= danas; // Samo budući dani
              });
              
              if (validDnevneKarte.length > 0) {
                result.daily = validDnevneKarte.map(dk => ({
                  cena: Number(dk.Cena || dk.cena) || 0,
                  kolicina: dk.Kolicina || dk.kolicina,
                  brKupljenihKarata: dk.BrKupljenihKarata || 0,
                  aktivna: dk.Aktivna !== false, // Default true ako nije eksplicitno false
                  dan: dk.Dan || dk.dan,
                  datum: dk.Datum || dk.datum,
                  ticketType: 'daily' // Dodaj ticketType
                }));
              }
            } else if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
              const validDnevneKarte = tip.dnevneKarte.filter(dk => {
                const datum = dk.datum || dk.Datum;
                if (!datum) return false;
                
                // Proveri da li je datum prošao
                const danas = new Date();
                danas.setHours(0, 0, 0, 0); // Resetuj vreme na početak dana
                const datumKarte = new Date(datum);
                datumKarte.setHours(0, 0, 0, 0);
                
                return datumKarte >= danas; // Samo budući dani
              });
              
              if (validDnevneKarte.length > 0) {
                result.daily = validDnevneKarte.map(dk => ({
                  cena: Number(dk.cena || dk.Cena) || 0,
                  kolicina: dk.kolicina || dk.Kolicina,
                  brKupljenihKarata: dk.brKupljenihKarata || 0,
                  aktivna: dk.aktivna !== false, // Default true ako nije eksplicitno false
                  dan: dk.dan || dk.Dan,
                  datum: dk.datum || dk.Datum,
                  ticketType: 'daily' // Dodaj ticketType
                }));
              }
            }
            
            // Stara struktura - fallback ako nema ni bundle ni daily
            if (!result.bundle && !result.daily) {
              if (tip.Cena !== undefined) {
                result.cena = Number(tip.Cena) || 0;
                result.kolicina = tip.Kolicina;
                result.brKupljenihKarata = tip.BrKupljenihKarata || 0;
                result.ticketType = 'legacy'; // Dodaj ticketType
              } else if (tip.cena !== undefined) {
                result.cena = Number(tip.cena) || 0;
                result.kolicina = tip.kolicina;
                result.brKupljenihKarata = tip.brKupljenihKarata || 0;
                result.ticketType = 'legacy'; // Dodaj ticketType
              }
            }
            
            return result;
          }).filter(tip => {
            // Filtriraj samo tipove koji imaju bilo kakve ulaznice
            return tip.bundle || tip.daily || (tip.cena !== null && tip.cena !== undefined);
          });
        })()}
        onConfirm={async ({ tip, cena, kolicina, ticketType, dan, datum }) => {
          setLoading(true);
          try {
            // Kreiraj payload za backend
            const payload = {
              eventId: eventIdRef.current,
              tipKarte: tip,
              kolicina: kolicina,
            };
            
            // Dodaj dodatne informacije ako postoje
            if (ticketType) {
              payload.ticketType = ticketType; // 'bundle', 'daily', ili 'legacy'
            }
            if (dan) {
              payload.dan = dan; // broj dana za dnevne karte
            }
            if (datum) {
              payload.datum = datum; // datum za dnevne karte
            }
            
            await apiService.fetchWithAuth(`/api/cart/${userData.id}/dodaj`, {
              method: "POST",
              body: JSON.stringify(payload),
            });
            
            setSelectedTicket({ tip, cena, kolicina, ticketType, dan, datum });
            setModalVisible(false);
            Alert.alert(t('eventDetails.succesfully-added'), t('eventDetails.succesfully-added-ticket-to-cart'));
          } catch (e) {
            Alert.alert(t('eventDetails.error-text'), t('eventDetails.adding-ticket-to-cart-error'));
          }
          setLoading(false);
        }}
      />

      {/* Modal za dodavanje resursa u korpu */}
      <Modal
        visible={resourceModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeResourceModal}
      >
        <SafeAreaView style={styles.resourcesModalContainer}>
          <View style={styles.resourcesModalHeader}>
            <TouchableOpacity
              style={styles.resourcesModalCloseButton}
              onPress={closeResourceModal}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <Text style={styles.resourcesModalTitle}>{t('eventDetails.dostupni-resursi')}</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.resourcesModalContent}>
            <View style={styles.resourcesModalEventInfo}>
              <Text style={styles.resourcesModalEventTitle}>{event.naziv || event.Naziv || 'Događaj'}</Text>
              
              {loadingResources ? (
                <View style={styles.resourcesModalLoading}>
                  <ActivityIndicator size="large" color="#00234A" />
                  <Text style={styles.resourcesModalLoadingText}>{t('eventDetails.loading-resources')}...</Text>
                </View>
              ) : hasReservableResources() ? (
                <>
                  <Text style={styles.resourcesModalSubtitle}>{t('eventDetails.select-resources-to-add-to-cart')}</Text>
                  {getReservableResources().map((resource, resIdx) => {
                    // Backend vraća podatke direktno u root objektu
                    const dostupnaKolicina = resource.dostupno || resource.Dostupno || 0;
                    const resourceId = resource.resursId || resource.ResursId || resource.id;
                    const isSelected = selectedResources[resourceId];
                    const isAlreadyInCart = isResourceInCart(resourceId);
                    
                    return (
                      <TouchableOpacity
                        key={resIdx}
                        style={[
                          styles.resourcesModalResourceCard,
                          isSelected && styles.resourcesModalResourceCardSelected,
                          isAlreadyInCart && styles.resourcesModalResourceCardDisabled
                        ]}
                        onPress={() => toggleResourceSelection(resourceId)}
                        disabled={dostupnaKolicina === 0 || isAlreadyInCart}
                      >
                        <View style={(() => {
                          if (isAlreadyInCart) {
                            return isSelected ? styles.resourcesModalResourceCheckboxInCartSelected : styles.resourcesModalResourceCheckboxInCart;
                          }
                          return isSelected ? styles.resourcesModalResourceCheckboxSelected : styles.resourcesModalResourceCheckbox;
                        })()}>
                          <Ionicons 
                            name={(() => {
                              if (isAlreadyInCart) {
                                return "checkmark-circle";
                              }
                              return isSelected ? "checkmark-circle" : "ellipse-outline";
                            })()}
                            size={24} 
                            color={(() => {
                              if (isAlreadyInCart) {
                                return isSelected ? "#28a745" : "#28a745";
                              }
                              return isSelected ? "#4CAF50" : "#ccc";
                            })()}
                          />
                        </View>
                        <View style={styles.resourcesModalResourceInfo}>
                          <Text style={(() => {
                            if (isAlreadyInCart) {
                              return styles.resourcesModalResourceNameInCart;
                            }
                            return isSelected ? styles.resourcesModalResourceNameSelected : styles.resourcesModalResourceName;
                          })()}>
                            {resource.naziv || resource.Naziv || `Resurs ${resIdx + 1}`}
                          </Text>
                          {(resource.opis || resource.Opis) && (
                            <Text style={(() => {
                              if (isAlreadyInCart) {
                                return styles.resourcesModalResourceDescriptionInCart;
                              }
                              return isSelected ? styles.resourcesModalResourceDescriptionSelected : styles.resourcesModalResourceDescription;
                            })()}>
                              {resource.opis || resource.Opis}
                            </Text>
                          )}
                          {isAlreadyInCart && (
                            <Text style={isSelected ? styles.resourcesModalResourceAlreadyInCartSelected : styles.resourcesModalResourceAlreadyInCart}>
                              {t('eventDetails.already-in-cart-short')}
                            </Text>
                          )}
                          
                          {/* Dugme za otvaranje mape ako resurs ima koordinate */}
                          {(() => {
                            const hasCoordinates = (resource.lat !== undefined && resource.lng !== undefined) || 
                            (resource.latitude !== undefined && resource.longitude !== undefined) ||
                            (resource.lat !== undefined && resource.lon !== undefined);
                            
                            if (hasCoordinates) {
                              return (
                                <TouchableOpacity
                                  style={styles.resourcesModalMapButton}
                                  onPress={() => {
                                    const lat = resource.lat || resource.latitude;
                                    const lng = resource.lng || resource.lon || resource.longitude;
                                    const title = resource.naziv || resource.Naziv || 'Resurs';
                                    
                                    // Konvertuj u brojeve ako nisu
                                    const numLat = parseFloat(lat);
                                    const numLng = parseFloat(lng);
                                    
                                    if (!isNaN(numLat) && !isNaN(numLng)) {
                                      openSystemMaps(numLat, numLng, title);
                                    } else {
                                      Alert.alert(t('eventDetails.error-text'), t('eventDetails.invalid-coordinates'));
                                    }
                                  }}
                                >
                                  <MaterialIcons name="map" size={14} color="#005D87" />
                                  <Text style={styles.resourcesModalMapButtonText}>{t('eventDetails.map')}</Text>
                                </TouchableOpacity>
                              );
                            }
                            return null;
                          })()}
                        </View>
                        <View style={styles.resourcesModalResourceDetails}>
                          {(() => {
                            const cena = resource.cena || resource.Cena || 0;
                            
                            if (cena === 0) {
                              return (
                                <Text style={(() => {
                                  if (isAlreadyInCart) {
                                    return styles.resourcesModalResourceQtyFreeInCart;
                                  }
                                  return isSelected ? styles.resourcesModalResourceQtyFreeSelected : styles.resourcesModalResourceQtyFree;
                                })()}>
                                  {t('eventDetails.available')}: {dostupnaKolicina}
                                </Text>
                              );
                            } else {
                              return (
                                <>
                                  <Text style={(() => {
                                    if (isAlreadyInCart) {
                                      return styles.resourcesModalResourcePriceInCart;
                                    }
                                    return isSelected ? styles.resourcesModalResourcePriceSelected : styles.resourcesModalResourcePrice;
                                  })()}>{cena} RSD</Text>
                                  <Text style={(() => {
                                    if (isAlreadyInCart) {
                                      return styles.resourcesModalResourceQtyInCart;
                                    }
                                    return isSelected ? styles.resourcesModalResourceQtySelected : styles.resourcesModalResourceQty;
                                  })()}>{t('eventDetails.available')}: {dostupnaKolicina}</Text>
                                </>
                              );
                            }
                          })()}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  
                  {/* Dugme za dodavanje izabranih resursa */}
                  <TouchableOpacity
                    style={[
                      styles.resourcesModalAddButton,
                      (() => {
                        const selectedResourceIds = Object.keys(selectedResources).filter(id => selectedResources[id]);
                        const currentCartResourceIds = new Set(cartResources.map(r => r.resursId || r.ResursId || r.id));
                        const hasNewResources = selectedResourceIds.some(resourceId => !currentCartResourceIds.has(resourceId));
                        return !hasNewResources && styles.resourcesModalAddButtonDisabled;
                      })() && styles.resourcesModalAddButtonDisabled
                    ]}
                    onPress={addSelectedResourcesToCart}
                    disabled={(() => {
                      const selectedResourceIds = Object.keys(selectedResources).filter(id => selectedResources[id]);
                      const currentCartResourceIds = new Set(cartResources.map(r => r.resursId || r.ResursId || r.id));
                      const hasNewResources = selectedResourceIds.some(resourceId => !currentCartResourceIds.has(resourceId));
                      return !hasNewResources;
                    })()}
                  >
                    <Text style={(() => {
                      const selectedResourceIds = Object.keys(selectedResources).filter(id => selectedResources[id]);
                      const currentCartResourceIds = new Set(cartResources.map(r => r.resursId || r.ResursId || r.id));
                      const hasNewResources = selectedResourceIds.some(resourceId => !currentCartResourceIds.has(resourceId));
                      return hasNewResources ? styles.resourcesModalAddButtonText : styles.resourcesModalAddButtonTextDisabled;
                    })()}>
                      {(() => {
                        const selectedResourceIds = Object.keys(selectedResources).filter(id => selectedResources[id]);
                        const currentCartResourceIds = new Set(cartResources.map(r => r.resursId || r.ResursId || r.id));
                        const newResourcesCount = selectedResourceIds.filter(resourceId => !currentCartResourceIds.has(resourceId)).length;
                        return newResourcesCount > 0 ? `${t('eventDetails.add-selected-resources-to-cart')} (${newResourcesCount})` : t('eventDetails.no-new-resources-to-add');
                      })()}
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={styles.resourcesModalNoResources}>
                  <Ionicons name="cube-outline" size={48} color="#ccc" />
                  <Text style={styles.resourcesModalNoResourcesText}>
                    {t('eventDetails.no-new-available-resources-to-add')}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {showGuestOverlay && (
        <View style={stylesGuest.overlay1}>
          <View style={stylesGuest.modalContent}>
            <Text style={stylesGuest.modalText}>
              {t('eventDetails.guest.title')}{'\n'}{t('eventDetails.guest.subtitle')}
            </Text>
            <View style={stylesGuest.buttonRow}>
              <TouchableOpacity style={stylesGuest.button} onPress={() => setShowGuestOverlay(false)}>
                <Text style={stylesGuest.buttonText}>{t('eventDetails.guest.close')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[stylesGuest.button, stylesGuest.primaryButton]} onPress={() => navigation.navigate('Login')}>
                <Text style={stylesGuest.buttonText}>{t('eventDetails.guest.login')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

        </LinearGradient>
      </ScrollView>
    );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  titleUnderline: {
    height: 4,
    width: 60,
    alignSelf: 'center',
    marginVertical: 10,
    borderRadius: 2,
  },
  gallery: {
    paddingHorizontal: 10,
    marginBottom: 20,
  },
  image: {
    width: screenWidth * 0.8,
    height: 220,
    borderRadius: 12,
    marginRight: 12,
  },
  infoSection: {
    padding: 16,
    marginHorizontal: 16,
    borderRadius: 10,
    marginBottom: 20,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignContent: 'center',
    marginBottom: 10,
  },
  
  infoLabel: {
    marginLeft: 8,
    fontWeight: '600',
    color: '#005D87',
    fontSize: 16,
  },
  
  infoValue: {
    marginLeft: 4,
    fontSize: 16,
    color: '#333',
  },
  buySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 40,
  },
  pickerWrapper: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  picker: {
    width: '100%',
    height: 50,
    color: '#005D87',
  },
  buyButton: {
    backgroundColor: '#005D87',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    marginLeft: 10,
  },
  buyText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  error: {
    padding: 20,
    color: 'red',
    fontSize: 16,
  },
  radioContainer: {
    marginHorizontal: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 2,
    marginBottom: 40,
  },
  label: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0B1F3A',
    marginBottom: 16,
    textAlign: 'center',
  },
  radioGroup: {
    flexDirection: 'column',
    gap: 12,
    marginBottom: 24,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  radioCircle: {
    height: 22,
    width: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#005D87',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  selectedDot: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: '#005D87',
  },
  radioText: {
    fontSize: 16,
    color: '#333',
  },
  buyButtonFull: {
    backgroundColor: '#005D87',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buyText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  description: {
    fontSize: 16,
    color: '#555',
    marginHorizontal: 16,
    marginBottom: 10,
    textAlign: 'justify',
  },
  ticketsSection: {
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  ticketTypeContainer: {
    marginBottom: 16,
    backgroundColor: '#f2f7fa',
    borderRadius: 8,
    overflow: 'hidden',
  },
  ticketTypeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#e8f4fd',
  },
  ticketTypeHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketTypeTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#005D87',
  },
  ticketTypeCount: {
    color: '#888',
    fontSize: 11,
    marginRight: 8,
    fontStyle: 'italic',
    backgroundColor: '#e0e0e0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  ticketTypeExpandedContent: {
    padding: 8,
  },
  ticketCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  ticketInfo: {
    flex: 1,
    marginRight: 8,
  },
  ticketDetails: {
    alignItems: 'flex-end',
    minWidth: 100,
  },
  ticketType: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#005D87',
  },
  ticketDescription: {
    color: '#0f3460',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  ticketDate: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
  },
  ticketPrice: {
    fontSize: 16,
    color: '#0B1F3A',
    textAlign: 'right',
  },
  ticketQty: {
    fontSize: 14,
    color: '#888',
    textAlign: 'right',
  },
  ticketQtyFree: {
    color: '#0f3460',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  soldOutBadge: {
    backgroundColor: '#e74c3c',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 10,
  },
  soldOutText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  daysSection: {
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  dayAccordion: {
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  dayTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#9CEBFF',
  },
  dayContent: {
    paddingVertical: 6,
    paddingLeft: 8,
  },
  dayInfo: {
    fontSize: 14,
    color: '#333',
    marginBottom: 2,
  },
  guestTooltip: {
    position: 'absolute',
    top: -30,
    left: 0,
    right: 0,
    backgroundColor: '#005D87',
    borderRadius: 8,
    padding: 6,
    alignItems: 'center',
    zIndex: 10,
  },
  guestTooltipText: {
    color: '#fff',
    fontSize: 13,
  },
  similarEventsSection: {
    marginHorizontal: 16,
    marginBottom: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  similarEventsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0B1F3A',
    marginBottom: 10,
    textAlign: 'center',
  },
  similarEventsContainer: {
    // Add any specific styles for the ScrollView if needed
  },
  similarEventCard: {
    width: 180,
    height: 250,
    borderRadius: 12,
    marginRight: 15,
    backgroundColor: '#f2f7fa',
    overflow: 'hidden',
    elevation: 1,
  },
  similarEventImage: {
    width: '100%',
    height: 150,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  similarEventNoImage: {
    width: '100%',
    height: 150,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#eee',
  },
  similarEventInfo: {
    padding: 10,
  },
  similarEventName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0B1F3A',
    marginBottom: 4,
  },
  similarEventDate: {
    fontSize: 14,
    color: '#888',
    marginBottom: 2,
  },
  similarEventLocation: {
    fontSize: 14,
    color: '#005D87',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  loadingText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#005D87',
  },
  // Stilovi za tab sistem
  tabSection: {
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  detailTabContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
  },
  detailTabButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDetailTabButton: {
    backgroundColor: '#005D87',
  },
  detailTabButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeDetailTabButtonText: {
    color: '#fff',
  },
  tabContent: {
    // Nema specifičnih stilova, koristi postojeće
  },
  // Stilovi za resurse
  resourceTypeContainer: {
    marginBottom: 16,
    backgroundColor: '#f2f7fa',
    borderRadius: 8,
    overflow: 'hidden',
  },
  resourceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  resourceInfo: {
    flex: 1,
    marginRight: 8,
  },
  resourceDetails: {
    alignItems: 'flex-end',
    minWidth: 120,
  },
  resourceName: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#005D87',
    marginBottom: 2,
  },
  resourceDescription: {
    color: '#0f3460',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  resourcePrice: {
    fontSize: 16,
    color: '#0B1F3A',
    textAlign: 'right',
    fontWeight: 'bold',
  },
  resourceQty: {
    fontSize: 14,
    color: '#888',
    textAlign: 'right',
  },
  resourceQtyFree: {
    color: '#0f3460',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  resourceReserved: {
    fontSize: 12,
    color: '#888',
    textAlign: 'right',
    fontStyle: 'italic',
  },
  noResourcesContainer: {
    alignItems: 'center',
    padding: 20,
  },
  noResourcesText: {
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  freeEventContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f0f7f7',
    borderRadius: 12,
    marginTop: 10,
  },
  freeEventIcon: {
    marginBottom: 10,
  },
  freeEventTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  freeEventMessage: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  reserveResourceButton: {
    marginTop: 15,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 2,
  },
  reserveResourceButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  reserveResourceButtonDisabled: {
    opacity: 0.6,
    backgroundColor: '#ccc',
  },
  reserveResourceButtonLoading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noResourcesIcon: {
    marginBottom: 10,
  },
  noResourcesTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  reservedResourceContainer: {
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#eee',
    marginTop: 10,
  },
  reservedResourceName: {
    color: '#555',
    fontStyle: 'italic',
  },
  reservedResourceDescription: {
    color: '#888',
    fontSize: 12,
  },
  reservedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  reservedBadgeText: {
    color: '#28a745',
    fontSize: 12,
    marginLeft: 4,
  },
  reservedResourcePrice: {
    color: '#28a745',
    fontWeight: 'bold',
  },
  guestResourceMessage: {
    backgroundColor: '#f0f7f7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  guestResourceMessageText: {
    color: '#333',
    fontSize: 14,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    padding: 20,
    borderRadius: 15,
    elevation: 5,
  },
  modalHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 5,
  },
  modalBody: {
    width: '100%',
    maxHeight: 400,
  },
  resourceModalItem: {
    width: '100%',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    borderRadius: 8,
    marginBottom: 5,
  },
  resourceModalItemSelected: {
    backgroundColor: '#e8f5e8',
    borderColor: '#28a745',
    borderWidth: 1,
  },
  resourceModalItemInCart: {
    backgroundColor: '#f0f0f0',
    borderColor: '#ccc',
    borderWidth: 1,
  },
  resourceModalItemContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resourceModalItemInfo: {
    flex: 1,
    marginRight: 15,
  },
  resourceModalItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#005D87',
    marginBottom: 4,
  },
  resourceModalItemNameSelected: {
    color: '#28a745',
  },
  resourceModalItemNameInCart: {
    color: '#666',
  },
  resourceModalItemDescription: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  resourceModalItemDescriptionSelected: {
    color: '#28a745',
  },
  resourceModalItemDescriptionInCart: {
    color: '#999',
  },
  resourceModalItemDetails: {
    alignItems: 'flex-end',
    minWidth: 100,
  },
  resourceModalItemQty: {
    fontSize: 14,
    color: '#666',
    textAlign: 'right',
    marginTop: 2,
  },
  resourceModalItemQtySelected: {
    color: '#28a745',
    fontWeight: 'bold',
  },
  resourceModalItemQtyInCart: {
    color: '#999',
  },
  resourceModalItemPrice: {
    fontSize: 16,
    color: '#005D87',
    textAlign: 'right',
    fontWeight: 'bold',
  },
  resourceModalItemPriceSelected: {
    color: '#28a745',
  },
  resourceModalItemPriceInCart: {
    color: '#666',
  },
  resourceModalItemCheckbox: {
    marginLeft: 10,
  },
  resourceModalItemInCartBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  resourceModalItemInCartText: {
    color: '#28a745',
    fontSize: 12,
    marginLeft: 4,
    fontWeight: 'bold',
  },
  modalFooter: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  modalCancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 100,
  },
  modalConfirmButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 100,
  },
  modalConfirmButtonDisabled: {
    opacity: 0.5,
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  
  // Stilovi za novi modal - identičan CartScreen.js
  resourcesModalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  resourcesModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#f8f9fa',
  },
  resourcesModalCloseButton: {
    padding: 8,
  },
  resourcesModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a1a2e',
  },
  resourcesModalContent: {
    flex: 1,
    padding: 16,
  },
  resourcesModalEventInfo: {
    marginBottom: 20,
  },
  resourcesModalEventTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#005D87',
    marginBottom: 16,
    textAlign: 'center',
  },
  resourcesModalSubtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0B1F3A',
    marginBottom: 16,
    textAlign: 'center',
  },
  resourcesModalLoading: {
    alignItems: 'center',
    padding: 40,
  },
  resourcesModalLoadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  resourcesModalResourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f2f7fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  resourcesModalResourceCardSelected: {
    backgroundColor: '#004797',
    borderColor: '#00234A',
  },
  resourcesModalResourceCardDisabled: {
    backgroundColor: '#f5f5f5',
    borderColor: '#ddd',
    opacity: 0.7,
  },
  resourcesModalResourceCheckbox: {
    marginRight: 16,
  },
  resourcesModalResourceCheckboxInCart: {
    marginRight: 16,
    opacity: 0.8,
  },
  resourcesModalResourceCheckboxSelected: {
    marginRight: 16,
  },
  resourcesModalResourceInfo: {
    flex: 1,
    marginRight: 16,
  },
  resourcesModalResourceDetails: {
    alignItems: 'flex-end',
    minWidth: 120,
  },
  resourcesModalResourceName: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#005D87',
    marginBottom: 4,
  },
  resourcesModalResourceDescription: {
    color: '#0f3460',
    fontSize: 14,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  resourcesModalResourceAlreadyInCart: {
    color: '#28a745',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    fontStyle: 'italic',
  },
  resourcesModalResourceAlreadyInCartSelected: {
    color: '#2c3e50',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    fontStyle: 'italic',
  },
  resourcesModalResourcePrice: {
    fontSize: 18,
    color: '#0B1F3A',
    textAlign: 'right',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  resourcesModalResourceQty: {
    fontSize: 14,
    color: '#666',
    textAlign: 'right',
    marginBottom: 2,
  },
  resourcesModalResourceQtyFree: {
    color: '#0f3460',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  resourcesModalAddButton: {
    backgroundColor: '#004797',
    borderRadius: 15,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#004797',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  resourcesModalAddButtonDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
    elevation: 0,
  },
  resourcesModalAddButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 1,
  },
  resourcesModalAddButtonTextDisabled: {
    color: '#999',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 1,
  },
  resourcesModalNoResources: {
    alignItems: 'center',
    padding: 40,
  },
  resourcesModalNoResourcesText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  
  // Stilovi za selektovane resurse - bela slova
  resourcesModalResourceNameSelected: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#ffffff',
    marginBottom: 4,
  },
  resourcesModalResourceDescriptionSelected: {
    color: '#0f3460',
    fontSize: 14,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  resourcesModalResourcePriceSelected: {
    fontSize: 18,
    color: '#ffffff',
    textAlign: 'right',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  resourcesModalResourceQtySelected: {
    fontSize: 14,
    color: '#ffffff',
    textAlign: 'right',
    marginBottom: 2,
  },
  resourcesModalResourceQtyFreeSelected: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  
  // Stilovi za resurse koji su već u korpi - vidljivi na sivoj pozadini
  resourcesModalResourceNameInCart: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#2c3e50',
    marginBottom: 4,
  },
  resourcesModalResourceDescriptionInCart: {
    color: '#34495e',
    fontSize: 14,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  resourcesModalResourcePriceInCart: {
    fontSize: 18,
    color: '#2c3e50',
    textAlign: 'right',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  resourcesModalResourceQtyInCart: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'right',
    marginBottom: 2,
  },
  resourcesModalResourceQtyFreeInCart: {
    color: '#2c3e50',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  resourcesModalResourceCheckboxInCartSelected: {
    marginRight: 16,
    opacity: 0.9,
  },
  
  // Stilovi za resurse u korpi
  cartResourceContainer: {
    backgroundColor: '#f0f8ff',
    borderWidth: 1,
    borderColor: '#e6f3ff',
    marginTop: 10,
  },
  cartResourceName: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#2c3e50',
    marginBottom: 2,
  },
  cartResourceDescription: {
    color: '#34495e',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  cartResourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  cartResourceBadgeText: {
    color: '#28a745',
    fontSize: 12,
    marginLeft: 4,
    fontWeight: 'bold',
  },
  cartResourcePrice: {
    color: '#2c3e50',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cartResourceRemoveBtn: {
    backgroundColor: '#e74c3c',
    borderRadius: 6,
    padding: 4,
    marginLeft: 10,
  },
  // Stilovi za dugme mape
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#005D87',
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  mapButtonText: {
    color: '#005D87',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  // Stilovi za dugme lokacije
  locationButtonContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#005D87',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    elevation: 2,
  },
  locationButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  // Stilovi za dugme u info sekciji
  locationInfoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#005D87',
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  locationInfoButtonText: {
    color: '#005D87',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  // Stilovi za dugme mape u modalnom prozoru
  resourcesModalMapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#005D87',
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  resourcesModalMapButtonText: {
    color: '#005D87',
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 4,
  },
  // Stilovi za resurse u korpi
  cartResourceContainer: {
    backgroundColor: '#f0f8ff',
    borderWidth: 1,
    borderColor: '#e6f3ff',
    borderRadius: 8,
    marginBottom: 8,
  },
  cartResourceName: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#2c3e50',
    marginBottom: 2,
  },
  cartResourceDescription: {
    color: '#34495e',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  cartResourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  cartResourceBadgeText: {
    color: '#28a745',
    fontSize: 12,
    marginLeft: 4,
    fontWeight: 'bold',
  },
  cartResourcePrice: {
    color: '#2c3e50',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cartResourceRemoveBtn: {
    backgroundColor: '#e74c3c',
    borderRadius: 6,
    padding: 4,
    marginLeft: 10,
  },
  // Stilovi za dugme mape u resursima
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#005D87',
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  mapButtonText: {
    color: '#005D87',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
});

export default EventDetails;
