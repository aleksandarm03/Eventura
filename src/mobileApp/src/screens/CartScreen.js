import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system';
import { Swipeable } from 'react-native-gesture-handler';
import Navbar from '../components/Navbar';
import MeniFooter from '../components/MeniFooter';
import LocationLoader from '../components/LocationLoader';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import ForbiddenScreen from './ForbiddenScreen';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import apiService from '../services/apiService';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { useTranslation } from 'react-i18next';
import { UserContext } from '../context/UserContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function CartScreen({ navigation }) {
  const { theme } = useTheme();
  const { isGuest, userData, reloadUserData } = useUser();
  const [cartItems, setCartItems] = useState([]);
  const [eventDetailsMap, setEventDetailsMap] = useState({});
  const [promoInput, setPromoInput] = useState('');
  const [promoItemId, setPromoItemId] = useState(null);
  const [appliedPromoCodes, setAppliedPromoCodes] = useState({});
  const [promoValidationLoading, setPromoValidationLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [userBalance, setUserBalance] = useState(0);
  const [lottieRef, setLottieRef] = useState(null);
  const [createdTickets, setCreatedTickets] = useState(null);
  const [cartImageUris, setCartImageUris] = useState({});
  const [similarEvents, setSimilarEvents] = useState([]);
  const [similarEventsLoading, setSimilarEventsLoading] = useState(false);
  const [similarEventsImageUris, setSimilarEventsImageUris] = useState({});
  const [expandedCards, setExpandedCards] = useState({});
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [resourcesModalVisible, setResourcesModalVisible] = useState(false);
  const [selectedEventForResources, setSelectedEventForResources] = useState(null);
  const [eventResources, setEventResources] = useState({});
  const [loadingResources, setLoadingResources] = useState({});
  const [selectedResources, setSelectedResources] = useState({}); // { eventId: { resourceId: boolean } }
  const [cartResources, setCartResources] = useState({}); // { eventId: [resource] }

  // Funkcija za konvertovanje Base64 u file URI sa cache-om
  const convertBase64ToFileUri = async (base64Data, eventId) => {
    try {
      if (!base64Data) return null;
      
      const fileName = `cart_event_${eventId}.jpg`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      // Proveri da li fajl već postoji
      try {
        const fileInfo = await FileSystem.getInfoAsync(fileUri);
        if (fileInfo.exists) {
          return fileUri;
        }
      } catch (error) {
        // Ako ne može da proveri, nastavi sa pisanjem
        console.log(`Cache check failed for cart event ${eventId}, will write new file`);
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

  // Povuci podatke iz korpe
  const fetchCart = async () => {
    if (!userData?.id) return;
    setLoading(true);
    try {
      const data = await apiService.fetchWithAuth(`/api/cart/${userData.id}`);
      setCartItems(data || []);
    } catch (e) {
      setCartItems([]);
      Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.fetching-cart'));
    }
    setLoading(false);
  };

  // Dohvati resurse iz korpe za sve događaje
  const fetchCartResources = async () => {
    if (!userData?.id) return;
    
    try {
      // Dohvati korisnikovu korpu
      const cartResponse = await apiService.fetchWithAuth(`/api/cart/${userData.id}`);
      
      if (cartResponse && Array.isArray(cartResponse)) {
        // Grupiši resurse po eventId
        const resourcesByEvent = {};
        
        cartResponse.forEach(item => {
          if (item.tipKarte === 'resurs') {
            const eventId = item.eventId;
            if (!resourcesByEvent[eventId]) {
              resourcesByEvent[eventId] = [];
            }
            
            // Mapiraj resurs iz korpe
            const mappedResource = {
              resursId: item.resursId || item.ResursId || item.id,
              cena: item.cena || item.Cena || 0,
              naziv: item.naziv || item.Naziv || 'Resurs',
              nazivDogadjaja: item.nazivDogadjaja || item.NazivDogadjaja || 'Događaj',
              opis: item.opis || item.Opis || '',
              dostupno: 0, // Već je u korpi
              zaRezervaciju: false // Već je u korpi
            };
            
            resourcesByEvent[eventId].push(mappedResource);
          }
        });
        
        setCartResources(resourcesByEvent);
      }
    } catch (error) {
      console.error('Greška pri dohvatanju resursa iz korpe:', error);
    }
  };

  // Grupiši kartice po događajima
  const groupCartItemsByEvent = () => {
    const grouped = {};
    
    // Prvo grupiši karte po događajima
    cartItems.forEach(item => {
      // Razlikuj između karti i resursa
      if (item.tipKarte === 'resurs') {
        // Resursi se ne prikazuju kao karte, već se prikazuju u cartResources
        return;
      }
      
      const eventId = item.eventId;
      if (!grouped[eventId]) {
        grouped[eventId] = [];
      }
      grouped[eventId].push(item);
    });
    
    // Dodaj događaje koji imaju samo resurse (besplatne događaje)
    Object.keys(cartResources).forEach(eventId => {
      if (!grouped[eventId]) {
        grouped[eventId] = []; // Prazan niz za događaje bez karti
      }
    });
    
    return grouped;
  };

  // Izračunaj ukupnu cenu za događaj (karte + resursi)
  const getEventTotal = (eventItems, eventId) => {
    const ticketsTotal = eventItems.reduce((total, item) => {
      return total + getItemTotalWithDiscount(item);
    }, 0);
    
    // Dodaj cenu resursa za ovaj događaj
    const resourcesTotal = calculateEventResourcesTotal(eventId);
    
    return ticketsTotal + resourcesTotal;
  };

  // Izračunaj ukupan popust za događaj
  const getEventDiscount = (eventItems) => {
    return eventItems.reduce((total, item) => {
      return total + getItemDiscount(item);
    }, 0);
  };

  // Izračunaj originalnu cenu za događaj (karte + resursi)
  const getEventOriginalTotal = (eventItems, eventId) => {
    const ticketsTotal = eventItems.reduce((total, item) => {
      return total + getItemTotal(item);
    }, 0);
    
    // Dodaj cenu resursa za ovaj događaj
    const resourcesTotal = calculateEventResourcesTotal(eventId);
    
    return ticketsTotal + resourcesTotal;
  };

  // Dohvati resurse za event
  const fetchEventResources = async (eventId) => {
    try {
      setLoadingResources(prev => ({ ...prev, [eventId]: true }));
      
      if (!eventId) {
        return;
      }

      const url = `/api/resourcereservation/availability/${eventId}`;
      const data = await apiService.fetchWithAuth(url);
      
      if (data && Array.isArray(data)) {
        setEventResources(prev => ({ ...prev, [eventId]: data }));
      } else {
        setEventResources(prev => ({ ...prev, [eventId]: [] }));
      }
    } catch (error) {
      console.error(`Greška pri dohvatanju resursa za event ${eventId}:`, error);
      setEventResources(prev => ({ ...prev, [eventId]: [] }));
    } finally {
      setLoadingResources(prev => ({ ...prev, [eventId]: false }));
    }
  };

  // Povuci slične događaje na osnovu korpe
  const fetchSimilarEvents = async () => {
    if (!userData?.id || cartItems.length === 0) {
      setSimilarEvents([]);
      return;
    }
    
    setSimilarEventsLoading(true);
    try {
      const data = await apiService.fetchWithAuth(`/api/event/similar-to-cart/${userData.id}`);
      
      // Filtriraj samo validne događaje koji imaju potrebna svojstva
      const validEvents = (data || []).filter(event => 
        event && 
        event.id && 
        (event.naziv || event.Naziv) && 
        (event.kategorija || event.Kategorija)
      );
      
      // Filtriraj događaje koji nisu završeni (datum završetka je u budućnosti)
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Postavi na početak dana
      
      const unfinishedEvents = validEvents.filter(event => {
        const endDate = event.datumDo || event.DatumDo;
        if (!endDate) return true; // Ako nema datum završetka, prikaži događaj
        
        const eventEndDate = new Date(endDate);
        eventEndDate.setHours(23, 59, 59, 999); // Postavi na kraj dana
        
        return eventEndDate >= today;
      });
      
      setSimilarEvents(unfinishedEvents);
      
      
      const imagePromises = validEvents.map(async (event) => {
        // Provera da li event ima slike svojstvo
        if (!event.slike || !Array.isArray(event.slike)) {
          return null;
        }
        
        const bannerObj = event.slike.find((s) => s.Banner === true || s.banner === true);
        if (bannerObj && (bannerObj.Base64 || bannerObj.base64)) {
          const base64Data = bannerObj.Base64 || bannerObj.base64;
          const fileUri = await convertBase64ToFileUri(base64Data, event.id);
          if (fileUri) {
            return { eventId: event.id, fileUri };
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
          uriMap[result.eventId] = result.fileUri;
        }
      });
      
      setSimilarEventsImageUris(uriMap);
    } catch (error) {
      setSimilarEvents([]);
      // Ne prikazujemo Alert ovde jer nije kritična greška
    } finally {
      setSimilarEventsLoading(false);
    }
  };

  // Povuci detalje eventa za svaki eventId iz korpe
  useEffect(() => {
    const fetchEvents = async () => {
      const ids = [...new Set(cartItems.map(item => item.eventId))];
      
      // Kreiraj promise-ove za sve događaje
      const eventPromises = ids.map(async (id) => {
        if (!id) return null;
        
        try {
          const event = await apiService.getEventById(id);
          
          if (!event) return null;
          
          // Konvertuj banner sliku za ovaj događaj
          if (!event.slike || !Array.isArray(event.slike)) {
            return { id, event, fileUri: null };
          }
          
          const bannerObj = event.slike.find((s) => s.Banner === true || s.banner === true);
          if (bannerObj && (bannerObj.Base64 || bannerObj.base64)) {
            const base64Data = bannerObj.Base64 || bannerObj.base64;
            const fileUri = await convertBase64ToFileUri(base64Data, id);
            if (fileUri) {
              return { id, event, fileUri };
            }
          } else {
          }
          
          return { id, event, fileUri: null };
        } catch (error) {
          return null;
        }
      });
      
      // Čekaj da se svi događaji obrade paralelno
      const results = await Promise.all(eventPromises);
      
      // Kreiraj mape rezultata
      const details = {};
      const uriMap = {};
      
      results.forEach(result => {
        if (result) {
          details[result.id] = result.event;
          if (result.fileUri) {
            uriMap[result.id] = result.fileUri;
          }
        }
      });
      
      setEventDetailsMap(details);
      setCartImageUris(uriMap);
    };
    
    if (cartItems.length > 0) fetchEvents();
  }, [cartItems]);

  useEffect(() => {
    fetchCart();
    fetchCartResources(); // Uvek dohvati resurse iz korpe
    // Uklanjam poziv za resurse
    // fetchUserResourceReservations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userData?.id]);

  // Dohvati resurse iz korpe kada se promeni korpa
  useEffect(() => {
    fetchCartResources();
  }, [cartItems, userData?.id]);

  // Dohvati slične događaje kada se promeni korpa
  useEffect(() => {
    fetchSimilarEvents();
  }, [cartItems, userData?.id]);

  // Dohvati dostupne resurse za sve događaje u korpi
  useEffect(() => {
    if (cartItems.length > 0 || Object.keys(cartResources).length > 0) {
      // Dohvati dostupne resurse za sve događaje u korpi
      const eventIds = [...new Set(cartItems.map(item => item.eventId))];
      eventIds.forEach(eventId => {
        if (eventId && !eventResources[eventId]) {
          fetchEventResources(eventId);
        }
      });
      
      // Dohvati dostupne resurse i za događaje koji imaju samo resurse
      Object.keys(cartResources).forEach(eventId => {
        if (eventId && !eventResources[eventId]) {
          fetchEventResources(eventId);
        }
      });
    }
  }, [cartItems, cartResources, eventResources]);

  

  // Lottie animacija se automatski pokreće kada se showSuccess postavi na true
  useEffect(() => {
    if (showSuccess && lottieRef) {
      lottieRef.play();
    }
  }, [showSuccess, lottieRef]);

  // Povuci balans korisnika
  const fetchUserBalance = async () => {
    if (!userData?.id) return;
    
    // Proveri da li je korisnik u guest modu
    try {
      const guestMode = await AsyncStorage.getItem('guestMode');
      if (guestMode === 'true') {
        setUserBalance(0);
        return;
      }
    } catch (error) {
      console.error('Greška pri proveri guest moda:', error);
    }
    
    try {
      const user = await apiService.fetchWithAuth(`/api/user/me`);
      setUserBalance(user.balans || 0);
    } catch (e) {
      console.error('Greška pri dohvatanju balansa:', e);
      setUserBalance(0);
      // Ne prikazujemo Alert ovde jer nije kritična greška
    }
  };

  useEffect(() => {
    fetchUserBalance();
  }, [userData?.id]);

  // Sinhronizuj korpu kada se ekran fokusira
  useFocusEffect(
    useCallback(() => {
      if (userData?.id) {
        fetchCart();
        fetchCartResources();
      }
    }, [userData?.id])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchCart();
      await fetchCartResources();
    } catch (error) {
      console.error('Greška pri osvežavanju korpe:', error);
      // Ne prikazujemo Alert ovde jer fetchCart već ima svoj error handling
    } finally {
      setRefreshing(false);
    }
  };

  if (isGuest) {
    return <ForbiddenScreen />;
  }

  const { t } = useTranslation();

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <Navbar navigation={navigation} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <LocationLoader 
            size="large" 
            text="Učitavanje korpe..."
            showText={true}
          />
        </View>
        <MeniFooter activeIndex={3} />
      </SafeAreaView>
    );
  }

  if (cartItems.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <Navbar navigation={navigation} />
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>{t('cart.empty')}</Text>
        </View>
        <MeniFooter activeIndex={3} />
      </SafeAreaView>
    );
  }

  const handleRemove = async (item) => {
    try {
      // Ukloni promo kod kada se karta potpuno ukloni
      removePromoCode(item.eventId, item.tipKarte, item.ticketType, item.dan);
      
      const params = new URLSearchParams({
        eventId: item.eventId,
        tipKarte: item.tipKarte,
      });
      if (item.ticketType) params.append('ticketCategory', item.ticketType);
      if (item.dan) params.append('dan', item.dan);
      if (item.datum) params.append('datum', item.datum);

      await apiService.fetchWithAuth(`/api/cart/${userData.id}/obrisi?${params.toString()}`, {
        method: 'DELETE',
      });
      fetchCart();
    } catch (e) {
      console.error('Greška pri uklanjanju karte:', e);
      Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.error-removing-ticket'));
    }
  };

  const handlePromo = async (eventId, tipKarte, code) => {
    
    if (!code.trim()) {
      Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.enter-promo-code'));
      return;
    }



    setPromoValidationLoading(true);
    
    try {
      // Pronađi specifičnu karticu za koju se primenjuje promo kod
      // Koristi promoItemId da se pronađe tačna kartica
      if (!promoItemId) {
        Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.cannot-find-ticket'));
        return;
      }
      
      // promoItemId je u formatu: `${item.eventId}-${cartItemKey}`
      const [targetEventId, cartItemKey] = promoItemId.split('-', 2);
      
      if (targetEventId !== eventId) {
        Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.error-auth-ticket'));
        return;
      }
      
      // Pronađi karticu po cartItemKey
      const specificCartItem = cartItems.find(item => {
        const itemKey = item.ticketType === 'daily' && item.dan 
          ? `${item.tipKarte}_${item.ticketType}_${item.dan}`
          : `${item.tipKarte}_${item.ticketType || 'legacy'}`;
        return itemKey === cartItemKey;
      });
      
      if (!specificCartItem) {
        Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.cannot-find-ticket'));
        return;
      }
      
      // GLOBALNA VALIDACIJA: Prvo dohvati limit iz backend-a
      const checkLimitRequestData = {
        promoCode: code.trim(),
        eventId: eventId,
        tipKarte: tipKarte,
        ticketType: specificCartItem.ticketType,
        dan: specificCartItem.dan,
        datum: specificCartItem.datum,
        cartItems: [],  // Pošaljemo prazan niz da samo dohvatimo limit
        userId: userData.id
      };
      
      const limitResponse = await apiService.fetchWithAuth('/api/cart/validate-promo-code', {
        method: 'POST',
        body: JSON.stringify(checkLimitRequestData)
      });
      
      if (!limitResponse.isValid) {
        Alert.alert(t('cart.ticket-card.error'), limitResponse.message);
        return;
      }
      
      // Sada proveri ukupan broj karata sa primenjenim promo kodom
      const eventPromos = appliedPromoCodes[eventId];
      if (eventPromos) {
        // Prebroj ukupan broj karata sa primenjenim promo kodom za ovaj događaj
        const totalTicketsWithPromoCode = Object.values(eventPromos).reduce((total, promo) => {
          // Proveri da li je isti promo kod
          if (promo.code && promo.code.toLowerCase() === code.trim().toLowerCase()) {
            // Pronađi količinu karata za ovaj promo kod
            const cartItemsForPromo = cartItems.filter(item => 
              item.eventId === eventId && 
              item.tipKarte === promo.tipKarte &&
              item.ticketType === promo.ticketType &&
              item.dan === promo.dan &&
              item.datum === promo.datum
            );
            return total + cartItemsForPromo.reduce((sum, item) => sum + item.kolicina, 0);
          }
          return total;
        }, 0);
        
        const newTotalWithPromo = totalTicketsWithPromoCode + specificCartItem.kolicina;
        
        // Koristi limit iz backend-a
        if (newTotalWithPromo > limitResponse.maxUsages) {
          Alert.alert(t('cart.ticket-card.error'), `${t('cart.ticket-card.promo-alert-1')} ${limitResponse.maxUsages} ${t('cart.ticket-card.promo-alert-2')}: ${totalTicketsWithPromoCode}, ${t('cart.ticket-card.promo-alert-3')}: +${specificCartItem.kolicina}`);
          return;
        }
      }
      
      const requestData = {
        promoCode: code.trim(),
        eventId: eventId,
        tipKarte: tipKarte,
        ticketType: specificCartItem.ticketType,
        dan: specificCartItem.dan,
        datum: specificCartItem.datum,
        cartItems: [specificCartItem],
        userId: userData.id
      };
      
      const response = await apiService.fetchWithAuth('/api/cart/validate-promo-code', {
        method: 'POST',
        body: JSON.stringify(requestData)
      });

      if (response.isValid) {
        // Ažuriraj primenjene promo kodove koristeći jedinstveni ključ
        setAppliedPromoCodes(prev => {
          const newState = {
            ...prev,
            [eventId]: {
              ...prev[eventId],
              [cartItemKey]: {
                code: code.trim(),
                discount: response.discountAmount,
                originalTotal: response.originalTotal,
                finalTotal: response.finalTotal,
                message: t('cart.promo.successMessage'),
                // Dodaj informacije o kartici za kasnije provere
                tipKarte: tipKarte,
                ticketType: specificCartItem.ticketType,
                dan: specificCartItem.dan,
                datum: specificCartItem.datum
              }
            }
          };
          return newState;
        });
        
        Alert.alert(t('cart.ticket-card.success'), t('cart.promo.successMessage'));
        setPromoItemId(null);
        setPromoInput('');
      } else {
        // Mapiraj backend poruke na translation ključeve
        let errorMessage = response.message;
        if (response.message.includes('nije pronađen')) {
          errorMessage = t('cart.promo.eventNotFound');
        } else if (response.message.includes('Promo kod nije pronađen')) {
          errorMessage = t('cart.promo.codeNotFound');
        } else if (response.message.includes('nije aktivan')) {
          errorMessage = t('cart.promo.codeInactive');
        } else if (response.message.includes('istekao')) {
          errorMessage = t('cart.promo.codeExpired');
        } else if (response.message.includes('iskorišćen maksimalan broj puta')) {
          errorMessage = t('cart.promo.codeMaxUsage');
        } else if (response.message.includes('Tip ulaznice nije pronađen')) {
          errorMessage = t('cart.promo.ticketTypeNotFound');
        } else if (response.message.includes('besplatne karte')) {
          errorMessage = t('cart.promo.cannotApplyToFreeTickets');
        } else if (response.message.includes('već primenjen na')) {
          errorMessage = t('cart.promo.codeAlreadyApplied');
        } else if (response.message.includes('Nije moguće primeniti')) {
          errorMessage = t('cart.promo.cannotApplyToManyTickets');
        }
        
        Alert.alert(t('cart.ticket-card.error'), errorMessage);
      }
    } catch (error) {
      console.error('Error validating promo code:', error);
      Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.promo-alert-4'));
    } finally {
      setPromoValidationLoading(false);
    }
  };

  // Funkcija za uklanjanje promo koda za specifičnu karticu
  const removePromoCode = (eventId, tipKarte, ticketType, dan) => {
    const cartItemKey = ticketType === 'daily' && dan 
      ? `${tipKarte}_${ticketType}_${dan}`
      : `${tipKarte}_${ticketType || 'legacy'}`;
    
    setAppliedPromoCodes(prev => {
      const newState = { ...prev };
      if (newState[eventId] && newState[eventId][cartItemKey]) {
        delete newState[eventId][cartItemKey];
        // Ako nema više promo kodova za ovaj event, ukloni event
        if (Object.keys(newState[eventId]).length === 0) {
          delete newState[eventId];
        }
      }
      return newState;
    });
  };
 
  const handleQuantity = async (item, delta) => {
    const novaKolicina = item.kolicina + delta;
  
    try {
      // Ukloni promo kod kada se promeni količina
      removePromoCode(item.eventId, item.tipKarte, item.ticketType, item.dan);
      
      if (novaKolicina < 1) {
        const params = new URLSearchParams({
          eventId: item.eventId,
          tipKarte: item.tipKarte,
        });
        if (item.ticketType) params.append('ticketCategory', item.ticketType);
        if (item.dan) params.append('dan', item.dan);
        if (item.datum) params.append('datum', item.datum);

        await apiService.fetchWithAuth(
          `/api/cart/${userData.id}/obrisi?${params.toString()}`,
          { method: 'DELETE' }
        );
      } else if (delta > 0) {
        // Dodavanje u korpu
        const payload = {
          EventId: item.eventId,
          TipKarte: item.tipKarte,
          Kolicina: 1
        };
        
        // Dodaj dodatne informacije ako postoje
        if (item.ticketType) {
          payload.ticketType = item.ticketType;
        }
        if (item.dan) {
          payload.dan = item.dan;
        }
        if (item.datum) {
          payload.datum = item.datum;
        }
        
        await apiService.fetchWithAuth(`/api/cart/${userData.id}/dodaj`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        // Smanjivanje količine
        const params = new URLSearchParams({
          eventId: item.eventId,
          tipKarte: item.tipKarte,
          kolicina: 1,
        });
        if (item.ticketType) params.append('ticketCategory', item.ticketType);
        if (item.dan) params.append('dan', item.dan);
        if (item.datum) params.append('datum', item.datum);

        await apiService.fetchWithAuth(
          `/api/cart/${userData.id}/smanji?${params.toString()}`,
          { method: 'PUT' }
        );
      }
  
      await fetchCart();
    } catch (e) {
      console.error('Greška pri menjanju količine:', e);
      
      // Prikaži korisniku lepu poruku umesto greške u konzoli
      let errorMessage = t('cart.ticket-card.error-changing-quantity');
      
      // Proveri da li je greška vezana za nedostupnost karata
      if (e.message && e.message.includes('400')) {
        if (delta > 0) {
          // Pokušaj povećanja količine
          errorMessage = t('cart.ticket-card.error-no-tickets-available');
        } else {
          // Pokušaj smanjenja količine
          errorMessage = t('cart.ticket-card.error-decreasing-quantity');
        }
      } else if (e.message && e.message.includes('Nema dovoljno')) {
        errorMessage = t('cart.ticket-card.error-no-tickets-available');
      }
      
      Alert.alert(t('cart.ticket-card.error'), errorMessage);
    }
  };
  
  

  const toggleExpandedCard = (eventId, tipKarte, ticketType, dan) => {
    // Kreiraj jedinstveni ključ za kartu koji uključuje ticketType, dan i datum
    const cartItemKey = ticketType === 'daily' && dan 
      ? `${tipKarte}_${ticketType}_${dan}`
      : `${tipKarte}_${ticketType || 'legacy'}`;
    const cardKey = `${eventId}-${cartItemKey}`;
    setExpandedCards(prev => ({
      ...prev,
      [cardKey]: !prev[cardKey]
    }));
  };

  const renderRightActions = (item) => (
    <TouchableOpacity
      style={styles.deleteButton}
      onPress={() => handleRemove(item)}
    >
              <Ionicons name="trash" size={28} color={theme.colors.onPrimary} />
      <Text style={styles.deleteText}>{t('cart.swipeActions.delete')}</Text>
    </TouchableOpacity>
  );

  const getItemTotal = (item) => {
    const event = eventDetailsMap[item.eventId];
    let cena = item.cena;
    if (!cena && event) {
      // Pronađi cenu za tip karte
      const tip = event.tipoviUlaznica?.find(t => t.tip === item.tipKarte || t.Tip === item.tipKarte);
      cena = tip?.cena || tip?.Cena || 0;
    }
    let total = (item.kolicina || 1) * (cena || 0);
    return Math.round(total);
  };

  // Funkcija za izračunavanje popusta po karti
  const getItemDiscount = (item) => {
    const eventPromos = appliedPromoCodes[item.eventId];
    if (!eventPromos) return 0;
    
    // Kreiraj jedinstveni ključ za kartu koji uključuje ticketType, dan i datum
    const cartItemKey = item.ticketType === 'daily' && item.dan 
      ? `${item.tipKarte}_${item.ticketType}_${item.dan}`
      : `${item.tipKarte}_${item.ticketType || 'legacy'}`;
    
    const appliedPromo = eventPromos[cartItemKey];
    if (!appliedPromo) return 0;
    
    const event = eventDetailsMap[item.eventId];
    let originalPrice = item.cena;
    if (!originalPrice && event) {
      const tip = event.tipoviUlaznica?.find(t => t.tip === item.tipKarte || t.Tip === item.tipKarte);
      originalPrice = tip?.cena || tip?.Cena || 0;
    }
    
    // Izračunaj popust po karti (ukupan popust podeljen sa brojem karata za ovaj tip)
    const totalTicketsForTicketType = cartItems
      .filter(cartItem => cartItem.eventId === item.eventId && 
                          cartItem.tipKarte === item.tipKarte &&
                          cartItem.ticketType === item.ticketType &&
                          cartItem.dan === item.dan &&
                          cartItem.datum === item.datum)
      .reduce((sum, cartItem) => sum + cartItem.kolicina, 0);
    
    if (totalTicketsForTicketType === 0) return 0;
    
    const discountPerTicket = appliedPromo.discount / totalTicketsForTicketType;
    return Math.round(discountPerTicket);
  };

  // Funkcija za izračunavanje nove cene po karti
  const getItemNewPrice = (item) => {
    const event = eventDetailsMap[item.eventId];
    let originalPrice = item.cena;
    if (!originalPrice && event) {
      const tip = event.tipoviUlaznica?.find(t => t.tip === item.tipKarte || t.Tip === item.tipKarte);
      originalPrice = tip?.cena || tip?.Cena || 0;
    }
    
    const discount = getItemDiscount(item);
    const newPrice = Math.max(0, originalPrice - discount);
    return Math.round(newPrice);
  };

  // Funkcija za izračunavanje ukupne cene sa popustom
  const getItemTotalWithDiscount = (item) => {
    const newPrice = getItemNewPrice(item);
    const total = (item.kolicina || 1) * newPrice;
    return Math.round(total);
  };

  // Izračunaj ukupan popust
  const totalDiscount = Object.values(appliedPromoCodes).reduce((acc, eventPromos) => {
      return acc + Object.values(eventPromos).reduce((eventAcc, promo) => {
        return eventAcc + (promo.discount || 0);
      }, 0);
    }, 0);

  // Izračunaj originalnu cenu pre popusta (karte + resursi)
  const originalTotalSum = cartItems.reduce((acc, item) => {
    // Ako je item resurs, ne računaj ga ovde jer se računa u cartResources
    if (item.tipKarte === 'resurs') {
      return acc;
    }
    return acc + getItemTotal(item);
  }, 0) + 
    Object.values(cartResources).reduce((acc, eventResources) => 
      acc + eventResources.reduce((eventAcc, resource) => eventAcc + (resource.cena || resource.Cena || 0), 0), 0
    );

  // Izračunaj ukupan iznos sa popustom (karte + resursi)
  const totalSum = cartItems.reduce((acc, item) => {
    // Ako je item resurs, ne računaj ga ovde jer se računa u cartResources
    if (item.tipKarte === 'resurs') {
      return acc;
    }
    return acc + getItemTotalWithDiscount(item);
  }, 0) + 
    Object.values(cartResources).reduce((acc, eventResources) => 
      acc + eventResources.reduce((eventAcc, resource) => eventAcc + (resource.cena || resource.Cena || 0), 0), 0
    );
  const finalTotal = Math.max(0, totalSum);

  const handlePayment = async () => {
    try {
    // Prvo proveri balans
    await fetchUserBalance();
    setModalVisible(true);
    } catch (error) {
      console.error('Greška pri proveri balansa:', error);
      // Ne prikazujemo Alert ovde jer fetchUserBalance već ima svoj error handling
      setModalVisible(true);
    }
  };

  const handleConfirmPayment = async () => {
    setPaying(true);
    setModalVisible(false);
    try {
      // Proveri dostupnost resursa pre plaćanja
      const resourceValidationResult = await validateResourceAvailability();
      if (!resourceValidationResult.isValid) {
        setPaying(false);
        Alert.alert(t('cart.ticket-card.error'), resourceValidationResult.errorMessage);
        return;
      }

      // Pripremi primenjene promo kodove za slanje sa informacijom o tipu karte
      const appliedPromoCodesList = [];
      Object.entries(appliedPromoCodes).forEach(([eventId, eventPromos]) => {
        Object.entries(eventPromos).forEach(([cartItemKey, promo]) => {
          // Pronađi količinu karata za ovaj tip u korpi
          const cartItemsForPromo = cartItems.filter(item => 
            item.eventId === eventId && 
            item.tipKarte === promo.tipKarte &&
            item.ticketType === promo.ticketType &&
            item.dan === promo.dan &&
            item.datum === promo.datum
          );
          const totalQuantity = cartItemsForPromo.reduce((sum, item) => sum + item.kolicina, 0);
          
          appliedPromoCodesList.push({
            promoCode: promo.code,
            tipKarte: promo.tipKarte,
            ticketType: promo.ticketType,
            dan: promo.dan,
            datum: promo.datum,
            quantity: totalQuantity
          });
        });
      });

      const result = await apiService.fetchWithAuth(`/api/user/pay`, {
        method: 'POST',
        body: JSON.stringify({ 
          amount: finalTotal,
          appliedPromoCodes: appliedPromoCodesList
        })
      });
      
      setPaying(false);
      if (result.message === 'Plaćanje uspešno.') {
        
        // Rezerviši resurse nakon uspešnog plaćanja
        if (Object.keys(cartResources).length > 0) {
          try {
            await reserveResourcesAfterPayment();
          } catch (error) {
            console.error('Greška pri rezervaciji resursa:', error);
            // Ne prekidamo proces ako rezervacija resursa ne uspe
          }
        }
        
        setShowSuccess(true);
        setModalVisible(true);
        fetchCart(); // Očisti korpu
        fetchUserBalance(); // Osveži balans
        setCreatedTickets(result.ticketIds);
        reloadUserData();
        setAppliedPromoCodes({});
        // Očisti rezervisane resurse
        setCartResources({});
      } else {
        Alert.alert(t('cart.ticket-card.error'), result.message || t('cart.payment.paymentError'));
      }
    } catch (error) {
      setPaying(false);
      Alert.alert(t('cart.ticket-card.error'), error.message || t('cart.payment.paymentErrorLog'));
    }
  };

  // Rezervacija resursa nakon uspešnog plaćanja
  const reserveResourcesAfterPayment = async () => {
    try {
      if (!userData?.id) {
        throw new Error('Korisnik nije prijavljen');
      }

      // Pripremi podatke za rezervaciju
      for (const [eventId, eventResources] of Object.entries(cartResources)) {
        const resourcesToReserve = eventResources.map(resource => ({
          ResursId: resource.resursId || resource.ResursId || resource.id,
          Kolicina: 1, // Uvek je 1 jer ne podržavamo povećanje količine
          Cena: resource.cena || resource.Cena || 0
        }));

        if (resourcesToReserve.length > 0) {
          const reservationRequest = {
            UserId: userData.id,
            EventId: eventId,
            Resources: resourcesToReserve
          };

          // Pozovi API za rezervaciju resursa
          const response = await apiService.fetchWithAuth('/api/resourcereservation/reserve', {
            method: 'POST',
            body: JSON.stringify(reservationRequest)
          });
        }
      }
    } catch (error) {
      console.error('Greška pri rezervaciji resursa:', error);
      throw error;
    }
  };

  // Validacija dostupnosti resursa pre plaćanja
  const validateResourceAvailability = async () => {
    try {
      // Proveri sve resurse u korpi
      for (const [eventId, eventResources] of Object.entries(cartResources)) {
        for (const resource of eventResources) {
          // Dohvati trenutnu dostupnost resursa
          const url = `/api/resourcereservation/availability/${eventId}`;
          const response = await apiService.fetchWithAuth(url);
          
          if (response && Array.isArray(response)) {
            const targetResource = response.find(r => (r.resursId || r.ResursId) === (resource.resursId || resource.ResursId || resource.id));
            if (targetResource) {
              const dostupno = targetResource.dostupno || targetResource.Dostupno;
              if (dostupno < 1) {
                return {
                  isValid: false,
                  errorMessage: `${t('cart.ticket-card.error-resource-1')} "${resource.naziv || resource.Naziv}" ${t('cart.ticket-card.error-resource-2')}.`
                };
              }
            }
          }
        }
      }
      
      return { isValid: true };
    } catch (error) {
      console.error('Greška pri validaciji resursa:', error);
      return {
        isValid: false,
        errorMessage: t('cart.ticket-card.error-resource-3')
      };
    }
  };

  // Pomoćna funkcija za dobijanje cene ulaznice iz nove strukture (kopirana iz EventsScreen.js)
  const getTicketPrice = (event) => {
    const tipoviUlaznica = event.tipoviUlaznica || event.TipoviUlaznica || [];
    
    if (tipoviUlaznica.length === 0) {
      return null; // Nema ulaznica
    }
    
    let minPrice = Infinity;
    
    // Prođi kroz sve tipove ulaznica
    for (const tip of tipoviUlaznica) {
      let cena = null;
      
      // Nova struktura - BundleKarta
      if (tip.BundleKarta && tip.BundleKarta.Cena !== undefined) {
        cena = tip.BundleKarta.Cena;
      } else if (tip.bundleKarta && tip.bundleKarta.cena !== undefined) {
        cena = tip.bundleKarta.cena;
      }
      // Stara struktura - direktno Cena
      else if (tip.Cena !== undefined) {
        cena = tip.Cena;
      } else if (tip.cena !== undefined) {
        cena = tip.cena;
      }
      // DnevneKarte
      else if (tip.DnevneKarte && tip.DnevneKarte.length > 0) {
        for (const dnevnaKarta of tip.DnevneKarte) {
          if (dnevnaKarta.Cena !== undefined) {
            cena = dnevnaKarta.Cena;
            break;
          } else if (dnevnaKarta.cena !== undefined) {
            cena = dnevnaKarta.cena;
            break;
          }
        }
      } else if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
        for (const dnevnaKarta of tip.dnevneKarte) {
          if (dnevnaKarta.cena !== undefined) {
            cena = dnevnaKarta.cena;
            break;
          } else if (dnevnaKarta.Cena !== undefined) {
            cena = dnevnaKarta.Cena;
            break;
          }
        }
      }
      
      // Ako je pronađena cena, proveri da li je veća od 0 i manja od trenutne min
      if (cena !== null && cena !== undefined) {
        const numCena = parseFloat(cena);
        if (!isNaN(numCena) && numCena > 0 && numCena < minPrice) {
          minPrice = numCena;
        }
      }
    }
    
    if (minPrice === Infinity) {
      return null;
    }
    
    return minPrice;
  };

  // Render sličnih događaja
  const renderSimilarEvent = ({ item }) => {
    // Provera da li item postoji i ima potrebna svojstva
    if (!item || !item.id) {
      console.warn('renderSimilarEvent: item or item.id is undefined', item);
      return null;
    }

    const fileUri = similarEventsImageUris[item.id];
    
    // Izračunaj minimalnu cenu koristeći ispravnu logiku
    const minPrice = getTicketPrice(item);
    
    return (
      <TouchableOpacity
        style={styles.similarEventCard}
        onPress={() => {
          if (item.id) {
            navigation.navigate('EventDetails', { event: item });
          }
        }}
      >
        {fileUri ? (
          <Image
            source={{ uri: fileUri }}
            style={styles.similarEventImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.similarEventImage, styles.bannerPlaceholder]}>
            <Ionicons name="image" size={24} color={theme.colors.textTertiary} />
          </View>
        )}
        <View style={styles.similarEventInfo}>
          <Text style={[styles.similarEventTitle, { color: '#000000' }]} numberOfLines={2}>
            {item.naziv || item.Naziv || t('cart.similarEvents.noTitle')}
          </Text>
          <Text style={[styles.similarEventCategory, { color: theme.colors.primary }]}>
            {item.kategorija || item.Kategorija || t('cart.similarEvents.noCategory')}
          </Text>
          <Text style={[styles.similarEventPrice, { color: theme.colors.primary }]}>
            {minPrice !== null ? `${t('cart.similarEvents.priceFrom')} ${minPrice} RSD` : t('cart.similarEvents.noPrice')}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.similarEventAddBtn}
          onPress={() => {
            if (item.id) {
              navigation.navigate('EventDetails', { event: item });
            }
          }}
        >
          <Ionicons name="add" size={20} color={theme.colors.onPrimary} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  // Render grupe događaja sa svim karticama
  const renderEventGroup = (eventId, eventItems) => {
    const event = eventDetailsMap[eventId];
    const fileUri = cartImageUris[eventId];
    const eventPromos = appliedPromoCodes[eventId];
    
    if (!event) return null;
    
    // Proveri da li je ovo besplatan događaj (bez karti)
    const isFreeEvent = eventItems.length === 0;
    
    const eventOriginalTotal = isFreeEvent ? 0 : getEventOriginalTotal(eventItems, eventId);
    const eventDiscount = isFreeEvent ? 0 : getEventDiscount(eventItems);
    const eventTotal = isFreeEvent ? calculateEventResourcesTotal(eventId) : getEventTotal(eventItems, eventId);
    
    // Proveri da li je grupa expandovana
    const isGroupExpanded = expandedCards[`group-${eventId}`] !== false; // Default je true
            
            return (
      <View key={eventId} style={styles.eventGroupContainer}>
        {/* Header događaja - expandable */}
        <TouchableOpacity
          style={[styles.eventGroupHeader, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
          onPress={() => {
            setExpandedCards(prev => ({
              ...prev,
              [`group-${eventId}`]: !isGroupExpanded
            }));
          }}
        >
          <View style={styles.eventGroupHeaderLeft}>
                    {fileUri ? (
                      <Image
                        source={{ uri: fileUri }}
                style={styles.eventGroupImage}
                        resizeMode="cover"
                      />
                    ) : (
              <View style={[styles.eventGroupImage, styles.bannerPlaceholder]}>
                <Ionicons name="image" size={24} color="#bbb" />
                      </View>
                    )}
            <View style={styles.eventGroupInfo}>
              <Text style={[styles.eventGroupTitle, { color: theme.colors.text }]}>
                {event.naziv || t('cart.ticket.event')}
              </Text>
              <Text style={[styles.eventGroupCategory, { color: theme.colors.primary }]}>
                {event.kategorija || ''}
              </Text>
            </View>
          </View>
          <View style={styles.eventGroupSummary}>
            <Text style={[styles.eventGroupTotal, { color: theme.colors.primary }]}>
              {eventTotal} RSD
            </Text>
            {!isFreeEvent && eventDiscount > 0 && (
              <Text style={[styles.eventGroupDiscount, { color: '#4CAF50' }]}>
                -{Math.round(eventDiscount)} RSD
              </Text>
            )}
            <Text style={[styles.eventGroupItemsCount, { color: theme.colors.textSecondary }]}>
              {isFreeEvent ? (
                cartResources[eventId]?.length > 0 ? (
                  `${cartResources[eventId].length} ${cartResources[eventId].length === 1 ? t('cart.ticket-card.resource') : t('cart.ticket-card.resources')}`
                ) : (
                  'Besplatan događaj'
                )
              ) : (
                `${eventItems.length} ${eventItems.length === 1 ? t('cart.ticket-card.ticket') : t('cart.ticket-card.tickets')}`
              )}
              {!isFreeEvent && cartResources[eventId]?.length > 0 && (
                <Text> + {cartResources[eventId].length} {cartResources[eventId].length === 1 ? t('cart.ticket-card.resource') : t('cart.ticket-card.resources')}</Text>
              )}
            </Text>
            {/* Expand/collapse ikona */}
            <Ionicons 
              name={isGroupExpanded ? "chevron-up" : "chevron-down"} 
              size={20} 
              color={theme.colors.primary} 
              style={styles.eventGroupExpandIcon}
            />
          </View>
        </TouchableOpacity>
        
        {/* Kartice za ovaj događaj - expandable */}
        {isGroupExpanded && (
          <View style={styles.eventGroupContent}>
            {/* Kartice (samo za događaje sa karticama) */}
            {!isFreeEvent && eventItems.map((item, idx) => {
              const tip = event?.tipoviUlaznica?.find(t => t.tip === item.tipKarte || t.Tip === item.tipKarte);
              const cartItemKey = item.ticketType === 'daily' && item.dan 
                ? `${item.tipKarte}_${item.ticketType}_${item.dan}`
                : `${item.tipKarte}_${item.ticketType || 'legacy'}`;
              const appliedPromo = eventPromos?.[cartItemKey];
              const isPromoActive = promoItemId === `${item.eventId}-${cartItemKey}`;
              const cardKey = `${item.eventId}-${cartItemKey}`;
              const isExpanded = expandedCards[cardKey];
              
              return (
                <View key={`${item.eventId}-${item.tipKarte}-${idx}`} style={styles.ticketCardWrapper}>
                  <Swipeable
                    renderRightActions={() => renderRightActions(item)}
                    overshootRight={false}
                  >
                    <View style={[styles.ticketCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 }]}>
                      <View style={styles.ticketTop}>
                    <View style={styles.ticketInfoWrap}>
                      <Text style={[styles.ticketType, { color: theme.colors.primary }]}>{item.tipKarte}</Text>
                      {/* Dodaj informaciju o tipu ulaznice */}
                      {(() => {
                        if (item.ticketType === 'bundle') {
                          return (
                            <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                  {t('cart.ticket-card.bundle-ticket')}
                            </Text>
                          );
                        } else if (item.ticketType === 'daily' && item.dan) {
                          if (item.datum) {
                            const formattedDate = new Date(item.datum).toLocaleDateString('sr-RS', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric'
                            });
                            return (
                              <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                {t('cart.ticket-card.day')} {item.dan} - {formattedDate}
                              </Text>
                            );
                          } else {
                            return (
                              <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                {t('cart.ticket-card.day')} {item.dan}
                              </Text>
                            );
                          }
                        } else if (item.ticketType === 'legacy') {
                          return (
                            <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                              {t('cart.ticket-card.regular-ticket')}
                            </Text>
                          );
                        }
                        
                            // Fallback logika
                        if (event?.tipoviUlaznica) {
                          for (const tip of event.tipoviUlaznica) {
                            const tipMatches = (tip.Tip === item.tipKarte || tip.tip === item.tipKarte);
                            if (!tipMatches) continue;
                            
                            if (tip.BundleKarta || tip.bundleKarta) {
                              return (
                                <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                      {t('cart.ticket-card.bundle-ticket')}
                                </Text>
                              );
                            }
                            
                            if (tip.DnevneKarte || tip.dnevneKarte) {
                              const dnevneKarte = tip.DnevneKarte || tip.dnevneKarte || [];
                              
                              if (item.dan) {
                                if (item.datum) {
                                  const formattedDate = new Date(item.datum).toLocaleDateString('sr-RS', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric'
                                  });
                                  return (
                                    <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                      {t('cart.ticket-card.day')} {item.dan} - {formattedDate}
                                    </Text>
                                  );
                                } else {
                                  return (
                                    <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                      {t('cart.ticket-card.day')} {item.dan}
                                    </Text>
                                  );
                                }
                              }
                              
                              for (const dnevnaKarta of dnevneKarte) {
                                const dan = dnevnaKarta.Dan || dnevnaKarta.dan;
                                const datum = dnevnaKarta.Datum || dnevnaKarta.datum;
                                
                                if (datum) {
                                  const formattedDate = new Date(datum).toLocaleDateString('sr-RS', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric'
                                  });
                                  return (
                                    <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                      {t('cart.ticket-card.day')} {dan} - {formattedDate}
                                    </Text>
                                  );
                                } else if (dan) {
                                  return (
                                    <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                      {t('cart.ticket-card.day')} {dan}
                                    </Text>
                                  );
                                }
                              }
                            }
                            
                            return (
                              <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                                {t('cart.ticket-card.regular-ticket')}
                              </Text>
                            );
                          }
                        }
                        
                        return (
                          <Text style={[styles.ticketSubType, { color: theme.colors.textSecondary }]}>
                            {t('cart.ticket-card.regular-ticket')}
                          </Text>
                        );
                      })()}
                    </View>
                    <View style={styles.qtyRowBig}>
                      <TouchableOpacity
                          style={styles.qtyBtnBig}
                          onPress={() => handleQuantity(item, -1)}
                        >
                          <Ionicons name="remove-circle" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                        <Text style={[styles.qtyTextBig, { color: theme.colors.text }]}>{item.kolicina}</Text>
                        <TouchableOpacity
                          style={styles.qtyBtnBig}
                          onPress={() => handleQuantity(item, 1)}
                        >
                          <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    </View>
                  </View>
                      
                  <View style={styles.ticketSpacing} />
                      
                  <View style={[styles.ticketBottom, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 }]}>
                    <View style={styles.priceRow}>
                          {(() => {
                            if (appliedPromo && getItemNewPrice(item) < item.cena) {
                              return (
                        <View style={styles.priceWithDiscount}>
                                  <Text style={[styles.cardPriceBig, styles.originalPrice, { color: theme.colors.textSecondary }]}>
                                    {item.cena} {t('cart.ticket.pricePerUnit')}
                                  </Text>
                                  <Text style={[styles.cardPriceBig, { color: '#4CAF50' }]}>
                                    {getItemNewPrice(item)} {t('cart.ticket.pricePerUnit')}
                                  </Text>
                        </View>
                              );
                            } else {
                              return (
                                <Text style={[styles.cardPriceBig, { color: theme.colors.text }]}>
                                  {item.cena} {t('cart.ticket.pricePerUnit')}
                                </Text>
                              );
                            }
                          })()}
                          
                          {(() => {
                            if (appliedPromo && getItemNewPrice(item) < item.cena) {
                              return (
                        <View style={styles.totalWithDiscount}>
                                  <Text style={[styles.cardTotalBig, styles.originalTotal, { color: theme.colors.textSecondary }]}>
                                    {item.cena * item.kolicina} {t('cart.ticket.total')}
                                  </Text>
                                  <Text style={[styles.cardTotalBig, { color: '#4CAF50' }]}>
                                    {getItemTotalWithDiscount(item)} {t('cart.ticket.total')}
                                  </Text>
                        </View>
                              );
                            } else {
                              return (
                                <Text style={[styles.cardTotalBig, { color: theme.colors.primary }]}>
                                  {getItemTotalWithDiscount(item)} {t('cart.ticket.total')}
                                </Text>
                              );
                            }
                          })()}
                </View>
                      
                        {/* Expandable Promo sekcija */}
                      <TouchableOpacity
                        style={styles.expandableHeader}
                          onPress={() => toggleExpandedCard(item.eventId, item.tipKarte, item.ticketType, item.dan)}
                      >
                        <Text style={[styles.expandableTitle, { color: theme.colors.primary }]}>
                          {t('cart.ticket-card.promo-code')}
                        </Text>
                        <Ionicons 
                          name={isExpanded ? "chevron-up" : "chevron-down"} 
                          size={20} 
                          color={theme.colors.primary} 
                        />
                      </TouchableOpacity>
                      
                      {isExpanded && (
                        <View style={styles.expandableContent}>
                          {/* Promo kodovi sekcija */}
                          {isPromoActive ? (
                            <View style={styles.expandablePromoInputContainer}>
                              <TextInput
                                style={styles.expandablePromoInput}
                                placeholder={t('cart.swipeActions.promoPlaceholder')}
                                placeholderTextColor={theme.colors.textTertiary}
                                value={promoInput}
                                onChangeText={setPromoInput}
                                autoFocus
                              />
                              <TouchableOpacity
                                style={[styles.expandablePromoApplyBtn, promoValidationLoading && styles.disabledBtn]}
                                onPress={() => {
                                  handlePromo(item.eventId, item.tipKarte, promoInput);
                                }}
                                disabled={promoValidationLoading}
                              >
                                {promoValidationLoading ? (
                                  <ActivityIndicator size="small" color="#005D87" />
                                ) : (
                                  <Text style={styles.expandablePromoApplyText}>{t('cart.swipeActions.apply')}</Text>
                                )}
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.expandablePromoCancelBtn}
                                onPress={() => {
                                  setPromoItemId(null);
                                  setPromoInput('');
                                }}
                              >
                                <Ionicons name="close" size={20} color={theme.colors.textTertiary} />
                              </TouchableOpacity>
                            </View>
                            ) : (() => {
                              if (appliedPromo) {
                                return (
                            <View style={styles.expandablePromoAppliedContainer}>
                              <View style={styles.expandablePromoAppliedInfo}>
                                <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                                <Text style={styles.expandablePromoAppliedCode}>{appliedPromo.code}</Text>
                                <Text style={styles.expandablePromoAppliedDiscount}>-{Math.round(appliedPromo.discount)} RSD</Text>
                              </View>
                              <TouchableOpacity
                                style={styles.expandablePromoRemoveBtn}
                                onPress={() => {
                                  setAppliedPromoCodes(prev => {
                                    const newState = { ...prev };
                                    if (newState[item.eventId]) {
                                            delete newState[item.eventId][cartItemKey];
                                      if (Object.keys(newState[item.eventId]).length === 0) {
                                        delete newState[item.eventId];
                                      }
                                    }
                                    return newState;
                                  });
                                }}
                              >
                                <Ionicons name="close-circle" size={20} color={theme.colors.error} />
                              </TouchableOpacity>
                            </View>
                                );
                              } else {
                                return (
                            <TouchableOpacity
                              style={styles.expandablePromoButton}
                              onPress={() => {
                                      setPromoItemId(`${item.eventId}-${cartItemKey}`);
                                setPromoInput('');
                              }}
                            >
                              <Ionicons name="pricetag-outline" size={16} color={theme.colors.primary} />
                                    <Text style={[styles.expandablePromoButtonText, { color: theme.colors.primary }]}>
                                      {t('cart.swipeActions.promoCode')}
                                    </Text>
                            </TouchableOpacity>
                                );
                              }
                            })()}
                        </View>
                      )}
                  </View>
                </View>
              </Swipeable>
              </View>
            );
          })}
            
            {/* Dugme za rezervaciju resursa - uvek prikaži */}
            <TouchableOpacity
              style={[styles.resourcesButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => openResourcesModal(eventId)}
            >
              <Ionicons name="cube-outline" size={20} color="#fff" />
              <Text style={styles.resourcesButtonText}>{t('cart.ticket-card.reserve-resources')}</Text>
            </TouchableOpacity>

            {/* Prikaz rezervisanih resursa za događaje sa karticama */}
            {!isFreeEvent && cartResources[eventId] && cartResources[eventId].length > 0 && (
              <View style={styles.cartResourcesSection}>
                <Text style={styles.cartResourcesTitle}>{t('cart.ticket-card.reserved-resources')}:</Text>
                {cartResources[eventId].map((resource, idx) => (
                  <View key={idx} style={styles.cartResourceItem}>
                    <View style={styles.cartResourceInfo}>
                      <Text style={styles.cartResourceName}>
                        {resource.naziv || resource.Naziv || `${t('cart.ticket-card.Resource')} ${idx + 1}`}
                      </Text>
                      {(() => {
                        // Backend vraća cenu direktno u root objektu
                        const cena = resource.cena || resource.Cena || 0;
                        return cena > 0 ? (
                          <Text style={styles.cartResourcePrice}>{cena} RSD</Text>
                        ) : (
                          <Text style={styles.cartResourcePrice}>{t('cart.ticket-card.free')}</Text>
                        );
                      })()}
                    </View>
                    <TouchableOpacity
                      style={styles.cartResourceRemoveBtn}
                      onPress={() => removeResourceFromCart(eventId, resource.resursId || resource.ResursId || resource.id)}
                    >
                      <Ionicons name="close" size={20} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Za besplatne događaje, prikaži resurse direktno ako nema karti */}
            {isFreeEvent && cartResources[eventId] && cartResources[eventId].length > 0 && (
              <View style={styles.cartResourcesSection}>
                <Text style={styles.cartResourcesTitle}>{t('cart.ticket-card.reserved-resources')}:</Text>
                {cartResources[eventId].map((resource, idx) => (
                  <View key={idx} style={styles.cartResourceItem}>
                    <View style={styles.cartResourceInfo}>
                      <Text style={styles.cartResourceName}>
                        {resource.naziv || resource.Naziv || `${t('cart.ticket-card.Resource')} ${idx + 1}`}
                      </Text>
                      {(() => {
                        // Backend vraća cenu direktno u root objektu
                        const cena = resource.cena || resource.Cena || 0;
                        return cena > 0 ? (
                          <Text style={styles.cartResourcePrice}>{cena} RSD</Text>
                        ) : (
                          <Text style={styles.cartResourcePrice}>{t('cart.ticket-card.free')}</Text>
                        );
                      })()}
                    </View>
                    <TouchableOpacity
                      style={styles.cartResourceRemoveBtn}
                      onPress={() => removeResourceFromCart(eventId, resource.resursId || resource.ResursId || resource.id)}
                    >
                      <Ionicons name="close" size={20} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Za besplatne događaje bez resursa, prikaži poruku */}
            {isFreeEvent && (!cartResources[eventId] || cartResources[eventId].length === 0) && (
              <View style={styles.cartResourcesSection}>
                <Text style={styles.cartResourcesTitle}>{t('cart.ticket-card.free-even')}</Text>
                <Text style={styles.cartResourceName}>{t('cart.ticket-card.no-reserved-resources')}</Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  // Pomoćne funkcije za resurse
  const hasReservableResources = (eventId) => {
    const resursi = eventResources[eventId] || [];
    
    if (resursi.length === 0) {
      return false;
    }
    
    const hasReservable = resursi.some(resource => {
      // Backend vraća zaRezervaciju direktno u root objektu
      const zaRezervaciju = resource.zaRezervaciju || resource.ZaRezervaciju;
      return zaRezervaciju === true;
    });
    
    return hasReservable;
  };

  const getReservableResources = (eventId) => {
    const resursi = eventResources[eventId] || [];
    if (resursi.length === 0) return [];
    
    return resursi.filter(resource => {
      // Backend vraća zaRezervaciju direktno u root objektu
      const zaRezervaciju = resource.zaRezervaciju || resource.ZaRezervaciju;
      return zaRezervaciju === true;
    });
  };

  // Funkcija za otvaranje modala resursa
  const openResourcesModal = (eventId) => {
    setSelectedEventForResources(eventId);
    
    // Pre-selektuj resurse koji su već u korpi
    const currentCartResources = cartResources[eventId] || [];
    const preSelectedResources = {};
    
    currentCartResources.forEach(resource => {
      const resourceId = resource.resursId || resource.ResursId || resource.id;
      preSelectedResources[resourceId] = true;
    });
    
    setSelectedResources({ [eventId]: preSelectedResources });
    setResourcesModalVisible(true);
    
    // Dohvati resurse ako već nisu dohvaćeni
    if (!eventResources[eventId]) {
      fetchEventResources(eventId);
    }
  };

  // Funkcija za toggle izbora resursa
  const toggleResourceSelection = (eventId, resourceId) => {
    // Ne dozvoli odselektovanje resursa koji su već u korpi
    const isAlreadyInCart = (cartResources[eventId] || []).some(r => (r.resursId || r.ResursId || r.id) === resourceId);
    if (isAlreadyInCart) {
      return; // Ne radi ništa ako je resurs već u korpi
    }
    
    setSelectedResources(prev => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        [resourceId]: !prev[eventId]?.[resourceId]
      }
    }));
  };

  // Funkcija za dodavanje izabranih resursa u korpu
  const addSelectedResourcesToCart = async () => {
    const eventId = selectedEventForResources;
    const selectedForEvent = selectedResources[eventId] || {};
    
    // Filtriraj samo nove resurse (koji nisu već u korpi)
    const currentCartResourceIds = new Set((cartResources[eventId] || []).map(r => r.resursId || r.ResursId || r.id));
    
    const resourcesToAdd = Object.entries(selectedForEvent)
      .filter(([resourceId, isSelected]) => isSelected && !currentCartResourceIds.has(resourceId))
      .map(([resourceId]) => {
        const resource = eventResources[eventId]?.find(r => (r.resursId || r.ResursId || r.id) === resourceId);
        if (resource) {
          // Dodeli standardizovano ID polje
          return {
            ...resource,
            id: resource.resursId || resource.ResursId || resource.id
          };
        }
        return resource;
      })
      .filter(Boolean);

    if (resourcesToAdd.length === 0) {
      Alert.alert('Info', t('cart.ticket-card.info-message-for-reserving-resources'));
      return;
    }

    try {
      // Prvo ažuriraj lokalno stanje za brzu UI reakciju
      setCartResources(prev => ({
        ...prev,
        [eventId]: [
          ...(prev[eventId] || []),
          ...resourcesToAdd
        ]
      }));

      // Pozovi API za dodavanje svakog resursa
      for (const resource of resourcesToAdd) {
        const resourceId = resource.resursId || resource.ResursId || resource.id;
        const requestBody = {
          eventId: eventId,
          resursId: resourceId,
          cena: resource.cena || resource.Cena || 0,
          naziv: resource.naziv || resource.Naziv || 'Resurs'
        };

        await apiService.fetchWithAuth(`/api/cart/${userData.id}/dodaj-resurs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });
      }

      // Re-fetch korpu da se osigura sinhronizacija
      await fetchCartResources();

      // Zatvori modal i resetuj izbor
      setResourcesModalVisible(false);
      setSelectedResources({});
      Alert.alert(t('cart.ticket-card.success'), `${resourcesToAdd.length} ${t('cart.ticket-card.resources-are-added-to-cart')}`);
    } catch (error) {
      console.error('Greška pri dodavanju resursa u korpu:', error);
      Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.error-adding-resources-to-cart'));
      
      // Ako API poziv ne uspe, vrati korpu na prethodno stanje
      await fetchCartResources();
    }
  };

  // Funkcija za uklanjanje resursa iz korpe
  const removeResourceFromCart = async (eventId, resourceId) => {
    try {
      // Prvo ažuriraj lokalno stanje za brzu UI reakciju
      setCartResources(prev => ({
        ...prev,
        [eventId]: (prev[eventId] || []).filter(r => (r.resursId || r.ResursId || r.id) !== resourceId)
      }));

      // Pozovi API za uklanjanje resursa
      const params = new URLSearchParams({
        eventId: eventId,
        resursId: resourceId,
      });

      await apiService.fetchWithAuth(`/api/cart/${userData.id}/obrisi-resurs?${params.toString()}`, {
        method: 'DELETE',
      });

      // Re-fetch korpu da se osigura sinhronizacija
      await fetchCartResources();
    } catch (error) {
      console.error('Greška pri uklanjanju resursa iz korpe:', error);
      Alert.alert(t('cart.ticket-card.error'), t('cart.ticket-card.error-removing-resources-from-cart'));
      
      // Ako API poziv ne uspe, vrati resurs u korpu
      await fetchCartResources();
    }
  };

  // Funkcija za računanje ukupne cene resursa za određeni događaj
  const calculateEventResourcesTotal = (eventId) => {
    const eventCartResources = cartResources[eventId] || [];
    return eventCartResources.reduce((total, resource) => {
      const cena = resource.cena || resource.Cena || 0;
      return total + cena;
    }, 0);
  };

  // Funkcija za računanje ukupne cene karata za određeni događaj
  const calculateEventTicketsTotal = (eventId) => {
    const eventCartItems = cartItems.filter(item => item.eventId === eventId);
    return eventCartItems.reduce((total, item) => {
      return total + (item.cena * item.kolicina);
    }, 0);
  };

  // Funkcija za računanje ukupne cene za određeni događaj (karte + resursi)
  const calculateEventTotal = (eventId) => {
    const ticketsTotal = calculateEventTicketsTotal(eventId);
    const resourcesTotal = calculateEventResourcesTotal(eventId);
    return ticketsTotal + resourcesTotal;
  };

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <Navbar navigation={navigation} />
        <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <ScrollView 
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 300, paddingTop: 24, paddingHorizontal: 8 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          {/* Grupisane kartice po događajima */}
          {(() => {
            const groupedItems = groupCartItemsByEvent();
            const eventIds = Object.keys(groupedItems);
            
            return eventIds.map(eventId => {
              const eventItems = groupedItems[eventId];
              return renderEventGroup(eventId, eventItems);
            });
          })()}

                    {/* Sekcija sa sličnim događajima */}
          {cartItems.length > 0 && (
            <View>
              <View style={styles.similarEventsSection}>
                <View style={styles.similarEventsHeader}>
                                        <Text style={[styles.similarEventsTitle, { color: theme.colors.text }]}>
                        {t('cart.similarEvents.title')}
                      </Text>
                      <Text style={[styles.similarEventsSubtitle, { color: theme.colors.textSecondary }]}>
                        {t('cart.similarEvents.subtitle')}
                      </Text>
                </View>
                {similarEventsLoading ? (
                  <View style={styles.similarEventsLoading}>
                    <LocationLoader 
                      size="small" 
                      text={t('cart.similarEvents.loading')}
                      showText={true}
                    />
                  </View>
                                                  ) : similarEvents.filter(item => item && item.id).length > 0 ? (
                  <View>
                    <FlatList
                      data={similarEvents.filter(item => item && item.id)}
                      keyExtractor={(item) => item.id}
                      renderItem={renderSimilarEvent}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.similarEventsList}
                      scrollEnabled={true}
                    />
                  </View>
                ) : (
                  <View style={styles.similarEventsEmpty}>
                    <Text style={[styles.similarEventsEmptyText, { color: theme.colors.textSecondary }]}>
                      {t('cart.similarEvents.noEvents')}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Dodaj prostor na dnu ako nema sličnih događaja */}
          {cartItems.length > 0 && similarEvents.length === 0 && (
            <View style={{ height: 100 }} />
          )}
        </ScrollView>
        {/* Modern checkout sekcija */}
        <View style={[styles.checkoutModernWrap, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, shadowColor: theme.colors.shadow }]}>
          <View style={styles.checkoutModernRow}>
            <Text style={[styles.checkoutModernLabel, { color: theme.colors.text }]}>{t('cart.ticket-card.original-price')}:</Text>
            <Text style={[styles.checkoutModernValue, { color: theme.colors.textSecondary }]}>{originalTotalSum} RSD</Text>
          </View>
          {totalDiscount > 0 && (
            <View style={styles.checkoutModernRow}>
              <Text style={[styles.checkoutModernLabel, { color: theme.colors.text }]}>{t('cart.checkout.discount')}</Text>
              <Text style={[styles.checkoutModernValue, { color: theme.colors.success }]}>-{Math.round(totalDiscount)} RSD</Text>
            </View>
          )}
          <View style={styles.checkoutModernRow}>
            <Text style={[styles.checkoutModernLabel, { color: theme.colors.text }]}>{t('cart.checkout.total')}</Text>
            <Text style={[styles.checkoutModernTotal, { color: theme.colors.primary }]}>{finalTotal} RSD</Text>
          </View>
          <TouchableOpacity style={[styles.checkoutModernBtn, { backgroundColor: theme.colors.primary }]} onPress={handlePayment} disabled={paying}>
            <Text style={[styles.checkoutModernBtnText, { color: theme.colors.onPrimary }]}>
              {paying ? t('cart.checkout.paying') : t('cart.checkout.continueToPayment')}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      <MeniFooter activeIndex={3} />
      </SafeAreaView>
      <Modal
        visible={modalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalContent}>
            {showSuccess ? (
              <>
                <View style={styles.lottieContainer}>
                  <LottieView
                    ref={setLottieRef}
                    source={require('../../assets/animations/success.json')}
                    autoPlay
                    loop={false}
                    style={styles.lottieAnimation}
                  />
                </View>
                <Text style={styles.successTitle}>{t('cart.success.title')}</Text>
                <Text style={styles.successSubtitle}>{t('cart.success.subtitle')}</Text>
                {createdTickets && (
                  <Text style={styles.ticketsCreatedText}>
                    {t('cart.success.ticketsCreated')} {createdTickets.length} {t('cart.success.tickets')}
                  </Text>
                )}
                <View style={styles.successDetails}>
                  <Text style={styles.successDetailText}>{t('cart.success.details.transactionConfirmed')}</Text>
                  <Text style={styles.successDetailText}>{t('cart.success.details.ticketsAdded')}</Text>
                  <Text style={styles.successDetailText}>{t('cart.success.details.balanceUpdated')}</Text>
                  <Text style={styles.successDetailText}>{t('cart.success.details.cartCleared')}</Text>
                </View>
                <TouchableOpacity 
                  style={styles.successBtn} 
                  onPress={() => {
                    setModalVisible(false);
                    setShowSuccess(false);
                    setCreatedTickets(null);
                    // Uklanjam reference na resurse
                    // setCreatedResourceReservations(null);
                  }}
                >
                  <Text style={styles.successBtnText}>{t('cart.success.close')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {userBalance < finalTotal ? (
                  <>
                    <View style={styles.paymentHeader}>
                      <Ionicons name="alert-circle" size={40} color={theme.colors.error} style={{ marginBottom: 10 }} />
                      <Text style={styles.modalTitle}>{t('cart.payment.insufficientBalance')}</Text>
                    </View>
                    <Text style={{ color: theme.colors.primary, fontSize: 17, textAlign: 'center', marginBottom: 24 }}>
                      {t('cart.payment.currentBalance')} <Text style={{ fontWeight: 'bold' }}>{userBalance} RSD</Text>{'\n'}
                      {t('cart.payment.requiredForPayment')} <Text style={{ fontWeight: 'bold' }}>{finalTotal} RSD</Text>
                    </Text>
                    <TouchableOpacity 
                      style={[styles.modalBtn, { backgroundColor: theme.colors.primary, marginBottom: 10 }]} 
                      onPress={() => {
                        setModalVisible(false);
                        navigation.navigate('Payment');
                      }}
                    >
                      <Text style={styles.modalBtnText}>{t('cart.payment.addBalance')}</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <View style={styles.paymentHeader}>
                      <Ionicons name="card" size={40} color={theme.colors.primary} style={{ marginBottom: 10 }} />
                      <Text style={styles.modalTitle}>{t('cart.payment.confirmPayment')}</Text>
                    </View>
                                         <View style={styles.paymentDetails}>
                       <View style={styles.balanceRow}>
                         <Text style={styles.balanceLabel}>{t('cart.payment.currentBalance')}</Text>
                         <Text style={styles.balanceValue}>{userBalance} RSD</Text>
                       </View>
                       <View style={styles.balanceRow}>
                         <Text style={styles.balanceLabel}>{t('cart.checkout.total')}</Text>
                         <Text style={styles.balanceValue}>{finalTotal} RSD</Text>
                       </View>
                       <View style={styles.balanceRow}>
                         <Text style={styles.balanceLabel}>{t('cart.ticket-card.rest-after-payment')}:</Text>
                         <Text style={[styles.balanceValue, { color: theme.colors.success }]}>{userBalance - finalTotal} RSD</Text>
                       </View>
                     </View>
                    <TouchableOpacity 
                      style={[styles.modalBtn, paying && styles.disabledBtn]} 
                      onPress={handleConfirmPayment} 
                      disabled={paying}
                    >
                      <Text style={styles.modalBtnText}>
                        {paying ? t('cart.checkout.paying') : t('cart.payment.confirm')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.modalCancelBtn, { marginTop: 10 }]} 
                      onPress={() => setModalVisible(false)}
                    >
                      <Text style={styles.modalCancelText}>{t('cart.payment.cancel')}</Text>
                    </TouchableOpacity>
                  </>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
      
      {/* Modal za resurse */}
      <Modal
        visible={resourcesModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setResourcesModalVisible(false)}
      >
        <SafeAreaView style={styles.resourcesModalContainer}>
          <View style={styles.resourcesModalHeader}>
            <TouchableOpacity
              style={styles.resourcesModalCloseButton}
              onPress={() => setResourcesModalVisible(false)}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <Text style={styles.resourcesModalTitle}>{t('cart.ticket-card.available-resources')}</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.resourcesModalContent}>
            {(() => {
              const eventId = selectedEventForResources;
              const event = eventDetailsMap[eventId];
              const resources = eventResources[eventId] || [];
              const isLoading = loadingResources[eventId];
              
              if (!event) return null;
              
              return (
                <View style={styles.resourcesModalEventInfo}>
                  <Text style={styles.resourcesModalEventTitle}>{event.naziv || 'Događaj'}</Text>
                  
                  {isLoading ? (
                    <View style={styles.resourcesModalLoading}>
                      <ActivityIndicator size="large" color="#00234A" />
                      <Text style={styles.resourcesModalLoadingText}>{t('cart.ticket-card.loading-resources')}...</Text>
                    </View>
                  ) : hasReservableResources(eventId) ? (
                    <>
                      <Text style={styles.resourcesModalSubtitle}>{t('cart.ticket-card.choose-resources-for-reservation')}</Text>
                      {getReservableResources(eventId).map((resource, resIdx) => {
                        // Backend vraća podatke direktno u root objektu
                        const dostupnaKolicina = resource.dostupno || resource.Dostupno || 0;
                        const resourceId = resource.resursId || resource.ResursId || resource.id;
                        const isSelected = selectedResources[eventId]?.[resourceId] || false;
                        const isAlreadyInCart = (cartResources[eventId] || []).some(r => (r.resursId || r.ResursId || r.id) === resourceId);
                        
                        return (
                          <TouchableOpacity
                            key={resIdx}
                            style={[
                              styles.resourcesModalResourceCard,
                              isSelected && styles.resourcesModalResourceCardSelected,
                              isAlreadyInCart && styles.resourcesModalResourceCardDisabled
                            ]}
                            onPress={() => toggleResourceSelection(eventId, resourceId)}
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
                                  {t('cart.ticket-card.already-in-cart')}
                                </Text>
                              )}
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
                                      {t('cart.ticket-card.available')}: {dostupnaKolicina}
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
                                      })()}>{t('cart.ticket-card.available')}: {dostupnaKolicina}</Text>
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
                            const selectedForEvent = selectedResources[eventId] || {};
                            const currentCartResourceIds = new Set((cartResources[eventId] || []).map(r => r.resursId || r.ResursId || r.id));
                            const hasNewResources = Object.entries(selectedForEvent)
                              .some(([resourceId, isSelected]) => isSelected && !currentCartResourceIds.has(resourceId));
                            return !hasNewResources && styles.resourcesModalAddButtonDisabled;
                          })() && styles.resourcesModalAddButtonDisabled
                        ]}
                        onPress={addSelectedResourcesToCart}
                        disabled={(() => {
                          const selectedForEvent = selectedResources[eventId] || {};
                          const currentCartResourceIds = new Set((cartResources[eventId] || []).map(r => r.resursId || r.ResursId || r.id));
                          const hasNewResources = Object.entries(selectedForEvent)
                            .some(([resourceId, isSelected]) => isSelected && !currentCartResourceIds.has(resourceId));
                          return !hasNewResources;
                        })()}
                      >
                        <Text style={(() => {
                          const selectedForEvent = selectedResources[eventId] || {};
                          const currentCartResourceIds = new Set((cartResources[eventId] || []).map(r => r.resursId || r.ResursId || r.id));
                          const hasNewResources = Object.entries(selectedForEvent)
                            .some(([resourceId, isSelected]) => isSelected && !currentCartResourceIds.has(resourceId));
                          return hasNewResources ? styles.resourcesModalAddButtonText : styles.resourcesModalAddButtonTextDisabled;
                        })()}>
                          {(() => {
                            const selectedForEvent = selectedResources[eventId] || {};
                            const currentCartResourceIds = new Set((cartResources[eventId] || []).map(r => r.resursId || r.ResursId || r.id));
                            const hasNewResources = Object.entries(selectedForEvent)
                              .some(([resourceId, isSelected]) => isSelected && !currentCartResourceIds.has(resourceId));
                            return hasNewResources ? t('cart.ticket-card.add-selected-resources-to-cart') : t('cart.ticket-card.no-new-resources-to-add');
                        })()}
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <View style={styles.resourcesModalNoResources}>
                      <Ionicons name="cube-outline" size={48} color="#ccc" />
                      <Text style={styles.resourcesModalNoResourcesText}>
                        {t('cart.ticket-card.no-available-resources-to-reserve')}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })()}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    flex: 1,
    padding: 16,
    paddingBottom: 0,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
    marginTop: 8,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyText: {
    fontSize: 18,
    opacity: 0.7,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#f7f7fa',
    borderRadius: 18,
    marginBottom: 18,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    alignItems: 'center',
  },
  cardImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: '#e0e0e0',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  cardName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a2e',
  },
  cardType: {
    fontSize: 13,
    color: '#0f3460',
    marginBottom: 4,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  qtyBtn: {
    padding: 2,
  },
  qtyText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginHorizontal: 8,
    color: '#0f3460',
  },
  cardPrice: {
    fontSize: 13,
    color: '#555',
    marginBottom: 2,
  },
  promoApplied: {
    fontSize: 12,
    color: '#ff9800',
    fontWeight: 'bold',
    marginTop: 2,
  },
  cardTotalWrap: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    minWidth: 70,
  },
  cardTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f3460',
  },
  // Swipe actions
  deleteButton: {
    backgroundColor: '#e53935',
    justifyContent: 'center',
    alignItems: 'center',
    width: 90,
    height: '90%',
    borderRadius: 16,
    marginVertical: 8,
    marginRight: 8,
  },
  deleteText: {
    color: '#fff',
    fontWeight: 'bold',
    marginTop: 4,
  },

  disabledBtn: {
    opacity: 0.6,
  },
  // Checkout
  checkoutWrap: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 10,
  },
  checkoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  checkoutLabel: {
    color: '#0f3460',
    fontWeight: 'bold',
    fontSize: 15,
  },
  checkoutValue: {
    color: '#ff9800',
    fontWeight: 'bold',
    fontSize: 15,
  },
  checkoutTotal: {
    color: '#1a1a2e',
    fontWeight: 'bold',
    fontSize: 18,
  },
  checkoutBtn: {
    backgroundColor: '#ff9800',
    borderRadius: 12,
    marginTop: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  checkoutBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 17,
    letterSpacing: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 60,
  },
  cardWrap: {
    marginHorizontal: 16,
    marginBottom: 28,
    borderRadius: 22,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 6,
    overflow: 'hidden',
  },
  bannerWrap: {
    width: '100%',
    aspectRatio: 2.2,
    position: 'relative',
    backgroundColor: '#e0e0e0',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  bannerPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  bannerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 18,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  bannerTitle: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 20,
    marginBottom: 2,
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bannerType: {
    color: '#ff9800',
    fontWeight: 'bold',
    fontSize: 15,
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  cardBottom: {
    padding: 18,
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  qtyRowBig: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 0,
  },
  qtyBtnBig: {
    padding: 6,
  },
  qtyTextBig: {
    fontSize: 20,
    fontWeight: 'bold',
    marginHorizontal: 16,
    color: '#0f3460',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 8,
  },
  cardPriceBig: {
    fontSize: 16,
    color: '#555',
    fontWeight: 'bold',
  },
  cardTotalBig: {
    fontSize: 18,
    color: '#0f3460',
    fontWeight: 'bold',
  },
  deleteBtnModern: {
    backgroundColor: '#e53935',
    borderRadius: 16,
    padding: 8,
    position: 'absolute',
    top: 12,
    right: 12,
    elevation: 2,
  },
  checkoutModernWrap: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 20,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 80,
    zIndex: 10,
  },
  checkoutModernRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  checkoutModernLabel: {
    color: '#0f3460',
    fontWeight: 'bold',
    fontSize: 17,
  },
  checkoutModernValue: {
    color: '#ff9800',
    fontWeight: 'bold',
    fontSize: 17,
  },
  checkoutModernTotal: {
    color: '#1a1a2e',
    fontWeight: 'bold',
    fontSize: 22,
  },
  checkoutModernBtn: {
    backgroundColor: '#ff9800',
    borderRadius: 14,
    marginTop: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  checkoutModernBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 1,
  },
  ticketCard: {
    marginHorizontal: 16,
    marginBottom: 50, // povećan razmak između karata
    borderRadius: 18,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'visible',
    minHeight: 140,
  },
  ticketTop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingBottom: 0,
    justifyContent: 'space-between',
  },
  ticketImage: {
    width: 80,
    height: 80,
    borderRadius: 14,
    backgroundColor: '#e0e0e0',
    marginRight: 14,
  },
  ticketInfoWrap: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 12,
  },
  ticketTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 2,
  },
  ticketType: {
    fontSize: 14,
    color: '#ff9800',
    fontWeight: 'bold',
  },
  ticketSubType: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 2,
  },
  ticketSpacing: {
    height: 12,
  },
  ticketPerforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
    marginVertical: 0,
    height: 16,
  },
  ticketCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#f6f9fc',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    zIndex: 2,
  },
  ticketDashed: {
    flex: 1,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#e0e0e0',
    marginHorizontal: -4,
    zIndex: 1,
  },
  ticketBottom: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    paddingTop: 16,
    backgroundColor: '#fff',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 25,
    width: '85%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 15,
  },
  modalTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0f3460',
    marginBottom: 10,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#555',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalBtn: {
    backgroundColor: '#ff9800',
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 30,
    alignItems: 'center',
    shadowColor: '#ff9800',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
  },
  balanceLabel: {
    color: '#0f3460',
    fontWeight: '600',
    fontSize: 16,
  },
  balanceValue: {
    color: '#ff9800',
    fontWeight: 'bold',
    fontSize: 16,
  },
  modalCancelBtn: {
    backgroundColor: '#e53935',
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 30,
    alignItems: 'center',
    shadowColor: '#e53935',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalCancelText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  successIconContainer: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#f0f9ff',
    borderRadius: 50,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0f3460',
    marginBottom: 10,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 18,
    color: '#555',
    marginBottom: 25,
    textAlign: 'center',
  },
  successDetails: {
    alignItems: 'center',
    marginBottom: 25,
  },
  successDetailText: {
    fontSize: 16,
    color: '#4CAF50',
    marginBottom: 8,
    fontWeight: '500',
  },
  successBtn: {
    backgroundColor: '#4CAF50',
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 30,
    alignItems: 'center',
    shadowColor: '#4CAF50',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  successBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  paymentHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  paymentDetails: {
    marginBottom: 20,
  },
  disabledBtn: {
    backgroundColor: '#ccc',
  },
  lottieContainer: {
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lottieAnimation: {
    width: 120,
    height: 120,
  },
  ticketsCreatedText: {
    fontSize: 16,
    color: '#555',
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  // Slični događaji stilovi
  similarEventsSection: {
    marginTop: 48,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  similarEventsHeader: {
    marginBottom: 16,
  },
  similarEventsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  similarEventsSubtitle: {
    fontSize: 14,
    opacity: 0.8,
  },
  similarEventsLoading: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  similarEventsLoadingText: {
    color: '#ccc',
    fontSize: 14,
    marginTop: 8,
  },
  similarEventsList: {
    paddingRight: 16,
  },
  similarEventsEmpty: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  similarEventsEmptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  similarEventCard: {
    width: 160,
    backgroundColor: '#fff',
    borderRadius: 16,
    marginRight: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  similarEventImage: {
    width: '100%',
    height: 100,
    backgroundColor: '#f0f0f0',
  },
  similarEventInfo: {
    padding: 12,
  },
  similarEventTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
    lineHeight: 18,
  },
  similarEventCategory: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  similarEventPrice: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  similarEventAddBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#ff9800',
    borderRadius: 20,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ff9800',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  priceWithDiscount: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 2,
  },
  originalPrice: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  totalWithDiscount: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 2,
  },
  originalTotal: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  inlinePromoSection: {
    marginTop: 10,
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  inlinePromoInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  inlinePromoInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f3460',
    padding: 2,
    minWidth: 50,
  },
  inlinePromoApplyBtn: {
    backgroundColor: '#ff9800',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 4,
  },
  inlinePromoApplyText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  inlinePromoAppliedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  inlinePromoAppliedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 4,
  },
  inlinePromoAppliedCode: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 4,
  },
  inlinePromoAppliedDiscount: {
    color: '#fff',
    fontSize: 10,
    opacity: 0.9,
    marginLeft: 4,
  },
  inlinePromoRemoveBtn: {
    marginLeft: 4,
  },
  inlinePromoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  inlinePromoButtonText: {
    fontSize: 13,
    marginLeft: 4,
  },
  inlinePromoCancelBtn: {
    marginLeft: 8,
    padding: 4,
  },
  // Expandable section styles
  expandableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  expandableTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  expandableContent: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  expandablePromoInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  expandablePromoInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f3460',
    padding: 4,
    minWidth: 50,
  },
  expandablePromoApplyBtn: {
    backgroundColor: '#ff9800',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 8,
  },
  expandablePromoApplyText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  expandablePromoAppliedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  expandablePromoAppliedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expandablePromoAppliedCode: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
    marginLeft: 6,
  },
  expandablePromoAppliedDiscount: {
    color: '#fff',
    fontSize: 11,
    opacity: 0.9,
    marginLeft: 6,
  },
  expandablePromoRemoveBtn: {
    marginLeft: 8,
  },
  expandablePromoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  expandablePromoButtonText: {
    fontSize: 14,
    marginLeft: 6,
  },
  expandablePromoCancelBtn: {
    marginLeft: 8,
    padding: 4,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modalCloseButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  modalScrollView: {
    flex: 1,
  },
  
  // Stilovi za grupovane događaje
  eventGroupContainer: {
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#012959', // Polu-transparentna bela
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 8,
    elevation: 4,
  },
  eventGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: 'rgba(248, 249, 250, 0.9)', // Svetlo siva pozadina
  },
  eventGroupHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  eventGroupImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: '#e0e0e0',
  },
  eventGroupInfo: {
    flex: 1,
  },
  eventGroupTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#1a1a2e',
  },
  eventGroupCategory: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ff9800',
  },
  eventGroupSummary: {
    alignItems: 'flex-end',
  },
  eventGroupTotal: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  eventGroupDiscount: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  eventGroupItemsCount: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8, // Dodajem razmak iznad ikone
  },
  eventGroupExpandIcon: {
    marginLeft: 8,
  },
  eventGroupContent: {
    paddingHorizontal: 16,
    paddingTop: 16, // Povećavam razmak između header-a i prve kartice
    paddingBottom: 12,
  },
  ticketCardWrapper: {
    marginBottom: 12, // Smanjujem razmak između kartica unutar grupe
  },
  resourcesButton: {
    backgroundColor: '#ff9800',
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 30,
    alignItems: 'center',
    shadowColor: '#ff9800',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    marginTop: 16,
  },
  resourcesButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 1,
  },
  cartResourcesSection: {
    marginTop: 16,
  },
  cartResourcesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  cartResourceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#012959',
    borderRadius: 10,
    marginBottom: 4,
  },
  cartResourceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartResourceName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginRight: 8,
  },
  cartResourcePrice: {
    fontSize: 14,
    color: '#ccc',
    fontWeight: 'bold',
  },
  cartResourceRemoveBtn: {
    padding: 4,
    borderRadius: 10,
    backgroundColor: '#e53935',
    justifyContent: 'center',
    alignItems: 'center',
  },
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
});
