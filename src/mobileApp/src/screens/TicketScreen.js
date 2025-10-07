import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Image,
  Dimensions,
  Alert,
  StatusBar,
  Modal
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons, FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from "react-i18next";
import { useUser } from '../context/UserContext';
import LottieView from 'lottie-react-native';
import ForbiddenScreen from './ForbiddenScreen';
import Navbar from '../components/Navbar';
import MeniFooter from '../components/MeniFooter';
import LocationLoader from '../components/LocationLoader';
import apiService from '../services/apiService';
import simpleCacheService from '../services/simpleCacheService';
import styles from './ticketStyles';
import QRCode from 'react-native-qrcode-svg';
import ViewShot from 'react-native-view-shot';
import TicketImage from '../components/TicketImage';

import { useTheme } from '../context/ThemeContext';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const { width, height } = Dimensions.get('window');

export default function TicketScreen({ navigation }) {
  const { t } = useTranslation();
  const { isGuest, userData, reloadUserData } = useUser();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all'); // all, upcoming, past
  const [activeTab, setActiveTab] = useState('karte'); // 'karte' ili 'resursi'
  const [downloadModalVisible, setDownloadModalVisible] = useState(false);
  const [eventImages, setEventImages] = useState({}); // State za slike događaja
  const [imageLoadingStates, setImageLoadingStates] = useState({}); // State za status učitavanja slika
  const [isComponentMounted, setIsComponentMounted] = useState(true); // Flag za proveru da li je komponenta mountovana
  const [reservedResources, setReservedResources] = useState([]); // State za rezervisane resurse
  const [virtualTickets, setVirtualTickets] = useState([]); // State za virtualne karte (resursi bez karti)

  const [selectedTicket, setSelectedTicket] = useState(null);
  const viewShotRef = React.useRef();
  const shareViewShotRef = React.useRef();
  const { theme } = useTheme();

  // Funkcija za učitavanje slike događaja
  const fetchEventImage = async (eventId) => {
    try {
      const eventData = await apiService.getEventById(eventId);
      if (eventData && eventData.slike && eventData.slike.length > 0) {
        const bannerObj = eventData.slike.find((s) => s.Banner === true || s.banner === true);
        if (bannerObj && (bannerObj.Base64 || bannerObj.base64)) {
          const base64Data = bannerObj.Base64 || bannerObj.base64;
          const fileUri = await convertBase64ToFileUri(base64Data, eventId);
          if (fileUri) {
            setEventImages(prev => ({ ...prev, [eventId]: fileUri }));
          }
        }
      }
    } catch (error) {
      console.error(`Error fetching event image for event ${eventId}:`, error);
    }
  };

  // Funkcija za konvertovanje Base64 u file URI
  const convertBase64ToFileUri = async (base64Data, eventId) => {
    try {
      if (!base64Data) return null;
      
      const fileName = `ticket_event_${eventId}.jpg`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      return fileUri;
    } catch (error) {
      console.error('Error converting banner base64 to file:', error);
      return null;
    }
  };

  const fetchTickets = async (forceRefresh = false) => {
    if (!userData?.id) return;
    
    try {
      setLoading(true);
      
      // Koristi jednostavan keš za karte
      const cacheKey = simpleCacheService.generateKey('/api/ticket/my-tickets');
      
      let data;
      if (forceRefresh) {
        // Force refresh - osvežava podatke sa servera
        data = await apiService.fetchWithAuth('/api/ticket/my-tickets');
        simpleCacheService.set(cacheKey, data);
      } else {
        // Koristi keš ako je dostupan
        data = await simpleCacheService.getOrFetch(cacheKey, () => apiService.fetchWithAuth('/api/ticket/my-tickets'));
      }
      
      // Za bundle karte, učitaj podatke o događajima
      if (data && data.length > 0) {
        const bundleTickets = data.filter(ticket => ticket.ticketCategory === 'bundle');
        if (bundleTickets.length > 0) {
          for (const ticket of bundleTickets) {
            try {
              const eventData = await apiService.fetchWithAuth(`/api/event/${ticket.eventId}`);
              ticket.eventData = eventData;
              if (eventData && eventData.lokacije && eventData.lokacije[0]) {
                ticket.gradEventa = eventData.lokacije[0].grad || eventData.lokacije[0].Grad || null;
              }
            } catch (error) {
              console.error(`Greška pri učitavanju event data za ${ticket.id}:`, error.message);
            }
          }
        }
      }
      
      // Sortiraj karte po datumu kupovine (najnovije prve)
      const sortedTickets = (data || []).sort((a, b) => {
        const dateA = new Date(a.datumKupovine || a.DatumKupovine || 0);
        const dateB = new Date(b.datumKupovine || b.DatumKupovine || 0);
        return dateB.getTime() - dateA.getTime(); // Opadajući redosled (najnovije prve)
      });
      
      setTickets(sortedTickets);
      
      // Učitaj slike događaja za sve karte
      if (data && data.length > 0) {
        for (const ticket of data) {
          // Ako već ima gradEventa (iz bundle logike), koristi ga
          if (ticket.gradEventa) continue;
          try {
            let eventData = ticket.eventData;
            if (!eventData) {
              eventData = await apiService.getEventById(ticket.eventId);
            }
            if (eventData && eventData.lokacije && eventData.lokacije[0]) {
              ticket.gradEventa = eventData.lokacije[0].grad || eventData.lokacije[0].Grad || null;
            } else {
              ticket.gradEventa = null;
            }
          } catch (error) {
            ticket.gradEventa = null;
          }
        }
      }
    } catch (error) {
      console.error(t('tickets.error.fetchErrorLog'), error);
      Alert.alert(t('tickets.error-text'), t('tickets.error.fetchError'));
    } finally {
      setLoading(false);
    }
  };

     const onRefresh = async () => {
     setRefreshing(true);
     try {
       await fetchTickets(true);
       await fetchReservedResources(true); // Dodaj forceRefresh parametar
     } catch (error) {
       console.error('Error during refresh:', error);
     } finally {
       setRefreshing(false);
     }
   };

     useEffect(() => {
     // Učitaj podatke samo jednom kada se komponenta mount-uje
     if (userData?.id) {
       fetchTickets(false).then(() => {
         // Nakon što se karte učitaju, dohvati rezervisane resurse
         fetchReservedResources();
       });
     }
    
    // Cleanup funkcija za čišćenje memorije
    return () => {
      setIsComponentMounted(false);
      setEventImages({});
      setImageLoadingStates({});
      setReservedResources([]);
      setVirtualTickets([]);
      cleanupImages(); // Pozovi cleanup pri unmount-u
    };
  }, []); // Prazan dependency array - učitava se samo jednom

  // Optimizacija: useFocusEffect je uklonjen da se izbegne nepotreban refresh
  // kada se vratimo sa TicketView ekrana. Karte se osvežavaju samo:
  // 1. Prilikom pull-to-refresh (povlačenje ekrana na gore)
  // 2. Nakon uspešnog plaćanja (CartScreen osvežava userData)

     const filterTickets = () => {
    // Prvo grupiši karte i resurse
    const allTickets = tickets.filter(item => !item.isVirtualTicket);
    const allResources = virtualTickets.filter(item => item.isVirtualTicket);
    
    // Ako je aktivan tab za resurse, primeni filtere samo na resurse
    if (activeTab === 'resursi') {
      return applyResourceFilters(allResources);
    }
    
    // Ako je aktivan tab za karte, primeni filtere samo na karte
    if (activeTab === 'karte') {
      return applyTicketFilters(allTickets);
    }
    
    // Za 'all' tab - kombinuj karte i resurse i primeni filtere
    const allItems = [...allTickets, ...allResources];
    return applyGeneralFilters(allItems);
  };

  // Funkcija za filtriranje resursa
  const applyResourceFilters = (resources) => {
    switch (selectedFilter) {
      case 'upcoming':
        return resources.filter(resource => {
          const eventStartDate = resource.reservedResource?.datumOd;
          if (!eventStartDate) return false;
          
          const eventDate = new Date(eventStartDate);
          const now = new Date();
          
          // Resetuj vreme na početak dana za oba datuma
          const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          // Predstoji: trenutni datum < datum početka događaja
          return eventDateOnly > nowDateOnly;
        });
      case 'active':
        return resources.filter(resource => {
          const eventStartDate = resource.reservedResource?.datumOd;
          const eventEndDate = resource.reservedResource?.datumDo;
          
          if (!eventStartDate || !eventEndDate) return false;
          
          const startDate = new Date(eventStartDate);
          const endDate = new Date(eventEndDate);
          const now = new Date();
          
          // Resetuj vreme na početak dana
          const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
          const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          // Aktivno: trenutni datum je između datuma početka i završetka (uključujući)
          return nowDateOnly >= startDateOnly && nowDateOnly <= endDateOnly;
        });
      case 'past':
        return resources.filter(resource => {
          const eventEndDate = resource.reservedResource?.datumDo;
          if (!eventEndDate) return false;
          
          const eventDate = new Date(eventEndDate);
          const now = new Date();
          
          // Resetuj vreme na početak dana
          const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          // Prošao: datum završetka događaja < trenutni datum
          return eventDateOnly < nowDateOnly;
        });
      default:
        return resources;
    }
  };

  // Funkcija za filtriranje karata
  const applyTicketFilters = (tickets) => {
    switch (selectedFilter) {
      case 'upcoming':
        return tickets.filter(ticket => {
          // Za bundle karte - proveri da li je trenutni datum pre početka događaja
          if (ticket.ticketCategory === 'bundle' && ticket.eventData) {
            const now = new Date();
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            let datumOd;
            if (ticket.eventData.datumOd) {
              const datumOdString = ticket.eventData.datumOd;
              const [yearOd, monthOd, dayOd] = datumOdString.split('T')[0].split('-').map(Number);
              datumOd = new Date(yearOd, monthOd - 1, dayOd);
            }
            
            return datumOd ? nowDateOnly.getTime() < datumOd.getTime() : false;
          }
          
          // Za ostale karte - koristi postojeću logiku
          const eventDate = getTicketEventDate(ticket);
          const now = new Date();
          const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          return eventDateOnly.getTime() > nowDateOnly.getTime(); // Samo budući datumi (bez danas)
        });
      case 'active':
        return tickets.filter(ticket => {
          // Za bundle karte - proveri da li je trenutni datum u opsegu događaja
          if (ticket.ticketCategory === 'bundle' && ticket.eventData) {
            const now = new Date();
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            let datumOd, datumDo;
            if (ticket.eventData.datumOd) {
              const datumOdString = ticket.eventData.datumOd;
              const [yearOd, monthOd, dayOd] = datumOdString.split('T')[0].split('-').map(Number);
              datumOd = new Date(yearOd, monthOd - 1, dayOd);
            }
            if (ticket.eventData.datumDo) {
              const datumDoString = ticket.eventData.datumDo;
              const [yearDo, monthDo, dayDo] = datumDoString.split('T')[0].split('-').map(Number);
              datumDo = new Date(yearDo, monthDo - 1, dayDo);
            }
            
            return datumOd && datumDo ? 
              (nowDateOnly.getTime() >= datumOd.getTime() && nowDateOnly.getTime() <= datumDo.getTime()) : false;
          }
          
          // Za ostale karte - koristi postojeću logiku
          const eventDate = getTicketEventDate(ticket);
          const now = new Date();
          const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          return eventDateOnly.getTime() === nowDateOnly.getTime(); // Samo danas
        });
      case 'past':
        return tickets.filter(ticket => {
          // Za bundle karte - proveri da li je trenutni datum posle završetka događaja
          if (ticket.ticketCategory === 'bundle' && ticket.eventData) {
            const now = new Date();
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            let datumDo;
            if (ticket.eventData.datumDo) {
              const datumDoString = ticket.eventData.datumDo;
              const [yearDo, monthDo, dayDo] = datumDoString.split('T')[0].split('-').map(Number);
              datumDo = new Date(yearDo, monthDo - 1, dayDo);
            }
            
            return datumDo ? nowDateOnly.getTime() > datumDo.getTime() : false;
          }
          
          // Za ostale karte - koristi postojeću logiku
          const eventDate = getTicketEventDate(ticket);
          const now = new Date();
          const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          return eventDateOnly.getTime() < nowDateOnly.getTime(); // Samo prošli datumi
        });
      default:
        return tickets;
    }
  };

  // Funkcija za generalno filtriranje (all tab)
  const applyGeneralFilters = (allItems) => {
    switch (selectedFilter) {
      case 'upcoming':
        return allItems.filter(item => {
          // Za virtualne karte (resurse) - koristi logiku za resurse
          if (item.isVirtualTicket) {
            const eventStartDate = item.reservedResource?.datumOd;
            if (!eventStartDate) return false;
            
            const eventDate = new Date(eventStartDate);
            const now = new Date();
            const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            return eventDateOnly.getTime() > nowDateOnly.getTime();
          }
          
          // Za bundle karte - proveri da li je trenutni datum pre početka događaja
          if (item.ticketCategory === 'bundle' && item.eventData) {
            const now = new Date();
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            let datumOd;
            if (item.eventData.datumOd) {
              const datumOdString = item.eventData.datumOd;
              const [yearOd, monthOd, dayOd] = datumOdString.split('T')[0].split('-').map(Number);
              datumOd = new Date(yearOd, monthOd - 1, dayOd);
            }
            
            return datumOd ? nowDateOnly.getTime() < datumOd.getTime() : false;
          }
          
          // Za ostale karte - koristi postojeću logiku
          const eventDate = getTicketEventDate(item);
          const now = new Date();
          const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          return eventDateOnly.getTime() > nowDateOnly.getTime(); // Samo budući datumi (bez danas)
        });
      case 'active':
        return allItems.filter(item => {
          // Za virtualne karte (resurse) - koristi logiku za resurse
          if (item.isVirtualTicket) {
            const eventStartDate = item.reservedResource?.datumOd;
            const eventEndDate = item.reservedResource?.datumDo;
            
            if (!eventStartDate || !eventEndDate) return false;
            
            const startDate = new Date(eventStartDate);
            const endDate = new Date(eventEndDate);
            const now = new Date();
            const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
            const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            return nowDateOnly.getTime() >= startDateOnly.getTime() && nowDateOnly.getTime() <= endDateOnly.getTime();
          }
          
          // Za bundle karte - proveri da li je trenutni datum u opsegu događaja
          if (item.ticketCategory === 'bundle' && item.eventData) {
            const now = new Date();
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            let datumOd, datumDo;
            if (item.eventData.datumOd) {
              const datumOdString = item.eventData.datumOd;
              const [yearOd, monthOd, dayOd] = datumOdString.split('T')[0].split('-').map(Number);
              datumOd = new Date(yearOd, monthOd - 1, dayOd);
            }
            if (item.eventData.datumDo) {
              const datumDoString = item.eventData.datumDo;
              const [yearDo, monthDo, dayDo] = datumDoString.split('T')[0].split('-').map(Number);
              datumDo = new Date(yearDo, monthDo - 1, dayDo);
            }
            
            return datumOd && datumDo ? 
              (nowDateOnly.getTime() >= datumOd.getTime() && nowDateOnly.getTime() <= datumDo.getTime()) : false;
          }
          
          // Za ostale karte - koristi postojeću logiku
          const eventDate = getTicketEventDate(item);
          const now = new Date();
          const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          return eventDateOnly.getTime() === nowDateOnly.getTime(); // Samo danas
        });
      case 'past':
        return allItems.filter(item => {
          // Za virtualne karte (resurse) - koristi logiku za resurse
          if (item.isVirtualTicket) {
            const eventEndDate = item.reservedResource?.datumDo;
            if (!eventEndDate) return false;
            
            const eventDate = new Date(eventEndDate);
            const now = new Date();
            const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            return eventDateOnly.getTime() < nowDateOnly.getTime();
          }
          
          // Za bundle karte - proveri da li je trenutni datum posle završetka događaja
          if (item.ticketCategory === 'bundle' && item.eventData) {
            const now = new Date();
            const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            let datumDo;
            if (item.eventData.datumDo) {
              const datumDoString = item.eventData.datumDo;
              const [yearDo, monthDo, dayDo] = datumDoString.split('T')[0].split('-').map(Number);
              datumDo = new Date(yearDo, monthDo - 1, dayDo);
            }
            
            return datumDo ? nowDateOnly.getTime() > datumDo.getTime() : false;
          }
          
          // Za ostale karte - koristi postojeću logiku
          const eventDate = getTicketEventDate(item);
          const now = new Date();
          const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          return eventDateOnly.getTime() < nowDateOnly.getTime(); // Samo prošli datumi
        });
      default:
        return allItems;
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('sr-RS', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('sr-RS', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTicketDate = (ticket) => {
    // Za virtualne karte (resursi) - prikaži datum rezervacije
    if (ticket.isVirtualTicket) {
      if (ticket.datumRezervacije) {
        return `${t('tickets.reserved')}: ${formatDate(ticket.datumRezervacije)}`;
      }
      if (ticket.datumEventa) {
        return `${t('tickets.event')}: ${formatDate(ticket.datumEventa)}`;
      }
      return t('tickets.reservation-date-not-exist');
    }
    // Za bundle karte - prikaži opseg datuma
    if (ticket.ticketCategory === 'bundle' || ticket.TicketCategory === 'bundle') {
      // Prvo pokušaj iz eventData
      const eventData = ticket.eventData || {};
      const datumOd = eventData.datumOd || eventData.DatumOd;
      const datumDo = eventData.datumDo || eventData.DatumDo;
      if (datumOd && datumDo) {
        return `${formatDate(datumOd)} - ${formatDate(datumDo)}`;
      }
      // Ako nema oba, koristi fallback na postojeće ponašanje
      if (ticket.datumEventa && ticket.datum) {
        const startDate = formatDate(ticket.datumEventa);
        const endDate = formatDate(ticket.datum);
        return `${startDate} - ${endDate}`;
      }
      return formatDate(ticket.datumEventa);
    }
    // Za dnevne karte - prikaži specifični datum za koji važi
    if (ticket.ticketCategory === 'daily' || ticket.TicketCategory === 'daily') {
      if (ticket.datum) {
        return formatDate(ticket.datum);
      }
      // Fallback na datum događaja
      return formatDate(ticket.datumEventa);
    }
    // Za ostale karte - prikaži datum događaja
    return formatDate(ticket.datumEventa);
  };

  const getTicketStatus = (ticket) => {
    // Za virtualne karte (resursi) - uvek su aktivne
    if (ticket.isVirtualTicket) {
      return { status: 'resource', color: '#FF9800', text: 'Rezervisan resurs' };
    }
    
    // Posebna logika za bundle karte - proveri da li je trenutni datum u opsegu
    if (ticket.ticketCategory === 'bundle' && ticket.eventData) {
      const now = new Date();
      const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      // Parsiraj datumOd i datumDo
      let datumOd, datumDo;
      
      if (ticket.eventData.datumOd) {
        const datumOdString = ticket.eventData.datumOd;
        const [yearOd, monthOd, dayOd] = datumOdString.split('T')[0].split('-').map(Number);
        datumOd = new Date(yearOd, monthOd - 1, dayOd);
      }
      
      if (ticket.eventData.datumDo) {
        const datumDoString = ticket.eventData.datumDo;
        const [yearDo, monthDo, dayDo] = datumDoString.split('T')[0].split('-').map(Number);
        datumDo = new Date(yearDo, monthDo - 1, dayDo);
      }
      
      if (datumOd && datumDo) {
        if (nowDateOnly.getTime() < datumOd.getTime()) {
          // Pre početka događaja
          return { status: 'upcoming', color: '#2196F3', text: t('tickets.status.upcoming') };
        } else if (nowDateOnly.getTime() > datumDo.getTime()) {
          // Posle završetka događaja
          return { status: 'past', color: '#9E9E9E', text: t('tickets.status.past') };
        } else {
          // U opsegu datuma - aktivno
          return { status: 'active', color: '#4CAF50', text: t('tickets.status.active') };
        }
      }
    }
    
    // Za ostale karte - koristi postojeću logiku
    const eventDate = getTicketEventDate(ticket);
    const now = new Date();
    
    // Resetuj vreme na početak dana za oba datuma - koristi lokalno vreme
    const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
    const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    // Koristi direktno poređenje timestamp-ova umesto stringova
    if (eventDateOnly.getTime() > nowDateOnly.getTime()) {
      // Budući datum
      return { status: 'upcoming', color: '#2196F3', text: t('tickets.status.upcoming') };
    } else if (eventDateOnly.getTime() < nowDateOnly.getTime()) {
      // Prošao datum
      return { status: 'past', color: '#9E9E9E', text: t('tickets.status.past') };
    } else {
      // Danas - aktivno
      return { status: 'active', color: '#4CAF50', text: t('tickets.status.active') };
    }
  };

  // Funkcija za dobijanje tačnog datuma događaja za kartu
  const getTicketEventDate = (ticket) => {
    
    // Za virtualne karte (resursi), koristi datum rezervacije ili datum događaja
    if (ticket.isVirtualTicket) {
      if (ticket.datumRezervacije) {
        return new Date(ticket.datumRezervacije);
      }
      if (ticket.datumEventa) {
        return new Date(ticket.datumEventa);
      }
      // Fallback na trenutni datum
      return new Date();
    }
    
    // Ako je dnevna karta, koristi datum za taj dan
    if (ticket.ticketCategory === 'daily' && ticket.Datum) {
      return new Date(ticket.Datum);
    }
    
    // Ako je bundle karta, koristi datum završetka događaja (može biti DatumDo ili datum)
    if (ticket.ticketCategory === 'bundle') {
      // Prvo pokušaj da pronađeš datum završetka iz eventData
      if (ticket.eventData && ticket.eventData.datumDo) {
        // Koristi lokalno vreme - parsiraj datum string direktno
        const datumDoString = ticket.eventData.datumDo;
        const [year, month, day] = datumDoString.split('T')[0].split('-').map(Number);
        const datumDo = new Date(year, month - 1, day); // month - 1 jer Date konstruktor koristi 0-based month
        return datumDo;
      }
      if (ticket.eventData && ticket.eventData.DatumDo) {
        // Koristi lokalno vreme - parsiraj datum string direktno
        const datumDoString = ticket.eventData.DatumDo;
        const [year, month, day] = datumDoString.split('T')[0].split('-').map(Number);
        const datumDo = new Date(year, month - 1, day); // month - 1 jer Date konstruktor koristi 0-based month
        return datumDo;
      }
      
      // Fallback na DatumEventa ako nema datumDo
      if (ticket.DatumEventa) {
        return new Date(ticket.DatumEventa);
      }
    }
    
    // Ako je legacy karta ili nema ticketCategory, koristi datum događaja
    if (ticket.DatumEventa) {
      return new Date(ticket.DatumEventa);
    }
    
    // Fallback - koristi datum iz ticket objekta
    return new Date(ticket.datum || ticket.Datum || ticket.datumEventa || ticket.DatumEventa);
  };

  // Funkcija za formatiranje vremena karte
  const formatTicketTime = (ticket) => {
    const eventDate = getTicketEventDate(ticket);
    return formatTime(eventDate);
  };
  
  const getTicketTypeColor = (tipKarte) => {
    // Za virtualne karte (resursi) - posebna boja
    if (tipKarte === 'RESURS') {
      return '#FF9800'; // Narandžasta boja za resurse
    }
    
    switch (tipKarte?.toUpperCase()) {
      case 'VIP':
        return theme.colors.warning;
      case 'PREMIUM':
        return theme.colors.error;
      case 'REGULAR':
        return theme.colors.primary;
      default:
        return theme.colors.success;
    }
  };

  const getShortQrCode = (qrKod) => {
    if (!qrKod) return 'N/A';
    
    // Za virtualne karte (resurse) - prikaži poseban format
    if (qrKod.startsWith('RESOURCE_')) {
      return 'Resurs rezervacija';
    }
    
    try {
      // Pokušaj da parsiraš JSON i izvučeš qrKod polje
      const parsed = JSON.parse(qrKod);
      if (parsed.qrKod) {
        return parsed.qrKod.substring(0, 12) + '...';
      }
    } catch (e) {
      // Ako nije JSON, prikaži prvih 12 karaktera
      return qrKod.length > 12 ? qrKod.substring(0, 12) + '...' : qrKod;
    }
    
    // Fallback - prikaži prvih 12 karaktera
    return qrKod.length > 12 ? qrKod.substring(0, 12) + '...' : qrKod;
  };

  const downloadTicket = async (ticket) => {
    // Za virtualne karte (resurse) - ne dozvoli download
    if (ticket.isVirtualTicket) {
      Alert.alert('Info', t('tickets.resource-download'));
      return;
    }
    
    setSelectedTicket(ticket);
    setDownloadModalVisible(true);
  };

const shareTicket = async (ticket) => {
  // Za virtualne karte (resurse) - ne dozvoli share
    if (ticket.isVirtualTicket) {
      Alert.alert('Info', t('tickets.resource-share'));
      return;
    }
    
  try {
    setSelectedTicket(ticket);

    // sačekaj da se TicketImage renderuje
    await new Promise(resolve => setTimeout(resolve, 500));

    if (!shareViewShotRef.current) {
      throw new Error("ViewShot nije spreman");
    }

    const uri = await shareViewShotRef.current.capture();
    if (!uri) {
      throw new Error("Nije moguće kreirati sliku");
    }

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: t("tickets.shareModal.title"),
        UTI: "public.png",
      });
    } else {
      Alert.alert("Greška", "Sharing nije podržan na ovom uređaju.");
    }
  } catch (error) {
    console.error("Greška pri deljenju:", error);
    Alert.alert(
      t("tickets.shareModal.error"),
      t("tickets.shareModal.cannotShareImage")
    );
  }
};

  const handleDownload = async () => {
    // Za virtualne karte (resurse) - ne dozvoli download
    if (selectedTicket && selectedTicket.isVirtualTicket) {
      Alert.alert('Info', t('tickets.resource-download'));
      setDownloadModalVisible(false);
      setSelectedTicket(null);
      return;
    }
    
    try {
      // Traži dozvolu za pristup galeriji
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('tickets.error'), t('tickets.downloadModal.permissionError'));
        return;
      }

      // Generiši sliku
      const uri = await viewShotRef.current.capture();
      
      // Kreiraj ime fajla
      const fileName = `eventura_ticket_${selectedTicket.nazivEventa?.replace(/\s+/g, '_')}_${Date.now()}.png`;
      
      // Sačuvaj u galeriju
      await MediaLibrary.saveToLibraryAsync(uri);
      
      setDownloadModalVisible(false);
      setSelectedTicket(null);
      
      Alert.alert(
        t('tickets.downloadModal.success'),
        `${t('tickets.downloadModal.successMessage')} "${fileName}"`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Greška pri preuzimanju:', error);
      Alert.alert(t('tickets.error'), t('tickets.downloadModal.downloadError'));
    }
  };

  // Funkcija za čišćenje memorije i fajlova
  const cleanupImages = async () => {
    try {
      // Obriši sve slike iz memorije
      setEventImages({});
      setImageLoadingStates({});
      setReservedResources([]);
      setVirtualTickets([]);
      
      // Obriši fajlove sa diska
      const files = await FileSystem.readDirectoryAsync(FileSystem.documentDirectory);
      const imageFiles = files.filter(file => file.startsWith('ticket_event_'));
      
      for (const file of imageFiles) {
        try {
          await FileSystem.deleteAsync(`${FileSystem.documentDirectory}${file}`);
        } catch (error) {
          console.warn(`Greška pri brisanju fajla ${file}:`, error);
        }
      }
    } catch (error) {
      console.error('Greška pri cleanup-u:', error);
    }
  };

     // Funkcija za dohvatanje rezervisanih resursa
   const fetchReservedResources = async (forceRefresh = false) => {
     try {
       let resourcesData;
       
       if (forceRefresh) {
         // Force refresh - osvežava podatke sa servera
         resourcesData = await apiService.fetchWithAuth('/api/user/reserved-resources');
       } else {
         // Koristi keš ako je dostupan
         const cacheKey = simpleCacheService.generateKey('/api/user/reserved-resources');
         resourcesData = await simpleCacheService.getOrFetch(cacheKey, () => apiService.fetchWithAuth('/api/user/reserved-resources'));
       }
      
             if (resourcesData && Array.isArray(resourcesData)) {
         
        setReservedResources(resourcesData);
        
                        // Kreiraj virtualne karte za sve rezervisane resurse
        const virtualTicketsData = resourcesData
          .map((resource, index) => {
            // Osiguraj da imamo jedinstveni ID - koristi brojač za svaki resurs
            const uniqueId = `${resource.eventId}_${resource.id}_${index}`;
            const finalId = `resource_${uniqueId}`;
            
            return {
              id: finalId,
              eventId: resource.eventId,
              nazivEventa: resource.nazivDogadjaja || 'Događaj',
              tipKarte: 'RESURS',
              cena: resource.cena || 0,
              datumRezervacije: resource.datumRezervacije,
              datumEventa: resource.datumEventa,
              isVirtualTicket: true,
              reservedResource: resource,
              // Dodaj ostale potrebne polja za kompatibilnost
              qrKod: `RESOURCE_${uniqueId}`,
              ticketCategory: 'resource'
            };
          })
          // Sortiraj virtualne karte po datumu rezervacije (najnovije prve)
          .sort((a, b) => {
            const dateA = new Date(a.datumRezervacije || 0);
            const dateB = new Date(b.datumRezervacije || 0);
            return dateB.getTime() - dateA.getTime(); // Opadajući redosled (najnovije prve)
          });
        
                 setVirtualTickets(virtualTicketsData);
         
         // Ako je force refresh, osvežava i keš
         if (forceRefresh) {
           const cacheKey = simpleCacheService.generateKey('/api/user/reserved-resources');
           simpleCacheService.set(cacheKey, resourcesData);
         }
      }
    } catch (error) {
      console.error('Greška pri dohvatanju rezervisanih resursa:', error);
      
      // Ako je 404 greška, endpoint možda ne postoji - postavi prazne nizove
      if (error.message && error.message.includes('404')) {
        setReservedResources([]);
        setVirtualTickets([]);
      } else {
        setReservedResources([]);
        setVirtualTickets([]);
      }
    }
  };

  if (isGuest) {
    return <ForbiddenScreen />;
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />
        <Navbar navigation={navigation} />
        <View style={styles.loadingContainer}>
          <LocationLoader 
            size="large" 
            text={t('tickets.loading')}
            containerStyle={styles.locationLoaderContainer}
          />
        </View>
        <MeniFooter activeIndex={4} />
      </SafeAreaView>
    );
  }

  const filteredTickets = filterTickets();

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />
        <Navbar navigation={navigation} />

        <ScrollView 
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        >
        {/* Header Section */}
        <View style={styles.headerSection}>
          <LinearGradient
            colors={[theme.colors.primary, theme.colors.gradientMiddle]}
            style={styles.headerGradient}
          >
            <View style={styles.headerContent}>
              <View style={styles.headerIconContainer}>
                <FontAwesome5 name="ticket-alt" size={24} color={theme.colors.onPrimary} />
              </View>
              <Text style={styles.headerTitle}>{t('tickets.title')}</Text>
            </View>
          </LinearGradient>
              </View>

        {/* Tab Buttons */}
        <View style={[
          styles.tabContainer,
          !theme.dark && { backgroundColor: 'rgba(0, 0, 0, 0.1)' }
        ]}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'karte' && styles.tabButtonActive,
              activeTab === 'karte' && { backgroundColor: theme.colors.primary }
            ]}
            onPress={() => setActiveTab('karte')}
          >
            <Text style={[
              styles.tabButtonText,
              activeTab === 'karte' && styles.tabButtonTextActive,
              { 
                color: activeTab === 'karte' 
                  ? theme.colors.onPrimary 
                  : (theme.dark ? 'rgba(255, 255, 255, 0.8)' : theme.colors.primary)
              }
            ]}>
              {t('tickets.Karte')} ({tickets.length})
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'resursi' && styles.tabButtonActive,
              activeTab === 'resursi' && { backgroundColor: theme.colors.primary }
            ]}
            onPress={() => setActiveTab('resursi')}
          >
            <Text style={[
              styles.tabButtonText,
              activeTab === 'resursi' && styles.tabButtonTextActive,
              { 
                color: activeTab === 'resursi' 
                  ? theme.colors.onPrimary 
                  : (theme.dark ? 'rgba(255, 255, 255, 0.8)' : theme.colors.primary)
              }
            ]}>
              {t('tickets.Resursi')} ({virtualTickets.length})
            </Text>
          </TouchableOpacity>
        </View>

                 {/* Filter Tabs */}
         <View style={styles.filterContainer}>
           <ScrollView 
             horizontal 
             showsHorizontalScrollIndicator={false}
             contentContainerStyle={{ paddingHorizontal: 5 }}
           >
             <TouchableOpacity
               style={[styles.filterTab, selectedFilter === 'all' && styles.filterTabActive, selectedFilter === 'all' && { backgroundColor: theme.colors.primary }]}
               onPress={() => setSelectedFilter('all')}
             >
               <Text style={[styles.filterText, selectedFilter === 'all' && styles.filterTextActive, { color: selectedFilter === 'all' ? theme.colors.onPrimary : theme.colors.textSecondary }]}>
                 {t('tickets.filters.all')}
               </Text>
             </TouchableOpacity>
            
             <TouchableOpacity
               style={[styles.filterTab, selectedFilter === 'upcoming' && styles.filterTabActive, selectedFilter === 'upcoming' && { backgroundColor: theme.colors.primary }]}
               onPress={() => setSelectedFilter('upcoming')}
             >
               <Text style={[styles.filterText, selectedFilter === 'upcoming' && styles.filterTextActive, { color: selectedFilter === 'upcoming' ? theme.colors.onPrimary : theme.colors.textSecondary }]}>
                 {t('tickets.filters.upcoming')}
               </Text>
             </TouchableOpacity>
            
             <TouchableOpacity
               style={[styles.filterTab, selectedFilter === 'active' && styles.filterTabActive, selectedFilter === 'active' && { backgroundColor: theme.colors.primary }]}
               onPress={() => setSelectedFilter('active')}
             >
               <Text style={[styles.filterText, selectedFilter === 'active' && styles.filterTextActive, { color: selectedFilter === 'active' ? theme.colors.onPrimary : theme.colors.textSecondary }]}>
                 {t('tickets.active')}
               </Text>
             </TouchableOpacity>
            
             <TouchableOpacity
               style={[styles.filterTab, selectedFilter === 'past' && styles.filterTabActive, selectedFilter === 'past' && { backgroundColor: theme.colors.primary }, styles.filterTabLast]}
               onPress={() => setSelectedFilter('past')}
             >
               <Text style={[styles.filterText, selectedFilter === 'past' && styles.filterTextActive, { color: selectedFilter === 'past' ? theme.colors.onPrimary : theme.colors.textSecondary }]}>
                 {t('tickets.filters.past')}
               </Text>
             </TouchableOpacity>
           </ScrollView>
         </View>

        {/* Tickets List */}
        <View style={styles.ticketsContainer}>
          {filteredTickets.length === 0 ? (
            <View style={styles.emptyContainer}>
              <LottieView
                source={require('../../assets/animations/success.json')}
                autoPlay
                loop={false}
                style={styles.emptyAnimation}
              />
                             <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
                 {selectedFilter === 'all' 
                   ? (activeTab === 'resursi' ? t('tickets.no-reserved-resources') : t('tickets.empty.noTickets'))
                   : (activeTab === 'resursi' ? t('tickets.no-resources-in-category') : t('tickets.empty.noTicketsInCategory'))
                 }
               </Text>
               <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
                 {selectedFilter === 'all' 
                   ? (activeTab === 'resursi' ? t('tickets.will-show-resources') : t('tickets.empty.subtitle'))
                   : (activeTab === 'resursi' ? t('tickets.will-show-resources') : t('tickets.empty.subtitleCategory'))
                 }
               </Text>
            </View>
          ) : (
            filteredTickets.map((ticket, index) => {
              const status = getTicketStatus(ticket);
              const typeColor = getTicketTypeColor(ticket.tipKarte);
              
                             // Osiguraj da imamo jedinstveni key
               const ticketKey = ticket.id || `ticket_${index}_${Date.now()}`;
                              // Za virtualne karte (resurse) - prikaži posebne informacije
               if (ticket.isVirtualTicket) {
               return (
                 <TouchableOpacity
                     key={ticketKey}
                     style={styles.ticketCard}
                     activeOpacity={0.8}
                   >
                     <LinearGradient
                       colors={[theme.colors.surface, theme.colors.surface, theme.colors.surface]}
                       style={styles.ticketGradient}
                     >
                       {/* Resource Header */}
                       <View style={styles.ticketHeader}>
                                                   <View style={styles.ticketInfo}>
                            <Text style={[styles.eventTitle, { color: theme.colors.text }]} numberOfLines={2}>
                              {ticket.reservedResource?.nazivResursa || ticket.reservedResource?.nazivDogadjaja || t('tickets.unknown-resource')}
                            </Text>
                          </View>
                         <View style={styles.ticketPrice}>
                           <Text style={[styles.priceText, { color: theme.colors.primary }]}>
                             {ticket.cena ? `${ticket.cena} RSD` : t('tickets.free')}
                           </Text>
                         </View>
                       </View>

                                               {/* Resource Details */}
                        <View style={styles.ticketDetails}>
                          <View style={styles.detailRow}>
                            <MaterialIcons name="event" size={16} color={theme.colors.primaryIcon} />
                            <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                              {ticket.nazivEventa || t('tickets.event')}
                              {/* Datum trajanja događaja u istu liniju */}
                              {ticket.reservedResource?.datumOd && ticket.reservedResource?.datumDo && (
                                <Text style={[styles.detailText, { color: theme.colors.textSecondary, marginLeft: 8 }]}>
                                  {' • '}{formatDate(ticket.reservedResource.datumOd)} - {formatDate(ticket.reservedResource.datumDo)}
                                </Text>
                              )}
                              {/* Ako nema datumOd/datumDo, prikaži samo datumEventa */}
                              {(!ticket.reservedResource?.datumOd || !ticket.reservedResource?.datumDo) && ticket.datumEventa && (
                                <Text style={[styles.detailText, { color: theme.colors.textSecondary, marginLeft: 8 }]}>
                                  {' • '}{t('tickets.event')}: {formatDate(ticket.datumEventa)}
                                </Text>
                              )}
                            </Text>
                          </View>
                         {ticket.reservedResource?.kategorija && (
                           <View style={styles.detailRow}>
                             <MaterialIcons name="category" size={16} color={theme.colors.primaryIcon} />
                             <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                               {ticket.reservedResource.kategorija}
                             </Text>
                           </View>
                         )}
                                                   {/* Datum i vreme rezervacije */}
                          <View style={styles.detailRow}>
                            <MaterialIcons name="access-time" size={16} color={theme.colors.primaryIcon} />
                            <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                              {t('tickets.reserved')}: {formatDate(ticket.datumRezervacije)} {t('tickets.at')} {formatTime(ticket.datumRezervacije)}
                            </Text>
                          </View>
                       </View>
                     </LinearGradient>
                   </TouchableOpacity>
                 );
               }
              
               return (
                 <TouchableOpacity
                   key={ticketKey}
                   style={styles.ticketCard}
                  onPress={() => navigation.navigate("TicketView", { 
                    ticket: {
                      ...ticket,
                      eventImage: eventImages[ticket.eventId],
                      gradEventa: ticket.gradEventa
                    }
                  })}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[theme.colors.surface, theme.colors.surface, theme.colors.surface]}
                    style={styles.ticketGradient}
                  >
                    {/* Ticket Header */}
                    <View style={styles.ticketHeader}>
                      <View style={styles.ticketInfo}>
                        <Text style={[styles.eventTitle, { color: theme.colors.text }]} numberOfLines={2}>
                          {ticket.nazivEventa || t('tickets.ticketCard.unknownEvent')}
                        </Text>
                        <View style={styles.ticketMeta}>
                          <View style={[styles.ticketTypeBadge, { backgroundColor: typeColor }]}>
                            <Text style={[styles.ticketTypeText, { color: theme.colors.onPrimary }]}>{ticket.tipKarte || 'REGULAR'}</Text>
                          </View>
                          <View style={[styles.statusBadge, { backgroundColor: status.color }]}>
                            <Text style={[styles.statusText, { color: theme.colors.onPrimary }]}>{status.text}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={styles.ticketPrice}>
                        <Text style={[styles.priceText, { color: theme.colors.primary }]}>{ticket.cena} RSD</Text>
                      </View>
                    </View>

                    {/* Ticket Details */}
                    <View style={styles.ticketDetails}>
                      <View style={styles.detailRow}>
                        <MaterialIcons name="event" size={16} color={theme.colors.primaryIcon} />
                        <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                          {formatTicketDate(ticket)}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <MaterialIcons name="location-on" size={16} color={theme.colors.primaryIcon} />
                        <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                          {ticket.gradEventa || t('tickets.ticketCard.unknownLocation')}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <MaterialIcons name="qr-code" size={16} color={theme.colors.primaryIcon} />
                        <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                          {t('tickets.ticketCard.qrCode')} {getShortQrCode(ticket.qrKod)}
                        </Text>
                        {ticket.qrKod && (
                          <View style={styles.qrCodeContainer}>
                            <QRCode
                              value={ticket.qrKod}
                              size={40}
                              color="#0f3460"
                              backgroundColor="#fff"
                            />
                          </View>
                        )}
                      </View>
                                             <View style={styles.detailRow}>
                         <MaterialIcons 
                           name={ticket.validirana ? "check-circle" : "cancel"} 
                           size={16} 
                           color={ticket.validirana ? "#4CAF50" : "#F44336"} 
                         />
                         <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                           {t('tickets.ticketCard.usage')}: {ticket.validirana ? t('tickets.ticketCard.yes') : t('tickets.ticketCard.no')}
                         </Text>
                       </View>
                    </View>

                    {/* Ticket Footer */}
                    <View style={styles.ticketFooter}>
                      <View style={styles.ticketActions}>
                        <TouchableOpacity 
                          style={styles.actionButton}
                          onPress={() => shareTicket(ticket)}
                        >
                          <Ionicons name="share-outline" size={18} color={theme.colors.textTertiary} />
                          <Text style={styles.actionText}>{t('tickets.ticketCard.share')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={styles.actionButton}
                          onPress={() => downloadTicket(ticket)}
                        >
                          <Ionicons name="download-outline" size={18} color={theme.colors.textTertiary} />
                          <Text style={styles.actionText}>{t('tickets.ticketCard.download')}</Text>
                        </TouchableOpacity>
                      </View>
                      <TouchableOpacity 
                        style={styles.viewButton}
                        onPress={() => navigation.navigate('TicketView', { 
                          ticket: {
                            ...ticket,
                            eventImage: eventImages[ticket.eventId],
                            gradEventa: ticket.gradEventa
                          }
                        })}
                      >
                        <Text style={styles.viewButtonText}>{t('tickets.ticketCard.viewTicket')}</Text>
                        <Ionicons name="chevron-forward" size={16} color={theme.colors.onPrimary} />
                      </TouchableOpacity>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
        </ScrollView>

        <MeniFooter activeIndex={4} />

        {/* Hidden ViewShot for sharing */}
        <View style={{ position: 'absolute', left: -1000, top: -1000 }}>
          <ViewShot
            ref={shareViewShotRef}
            options={{
              format: 'png',
              quality: 0.9,
            }}
            style={{ alignItems: 'center' }}
          >
            {selectedTicket && <TicketImage ticket={selectedTicket} />}
          </ViewShot>
        </View>

        {/* Download Modal */}
        <Modal
          visible={downloadModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setDownloadModalVisible(false)}
        >
          <View style={styles.modalBackground}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('tickets.downloadModal.title')}</Text>
                <TouchableOpacity
                  onPress={() => setDownloadModalVisible(false)}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={24} color={theme.colors.textTertiary} />
                </TouchableOpacity>
              </View>

              <ScrollView 
                style={styles.modalScrollView}
                contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
                showsVerticalScrollIndicator={false}
              >
                <ViewShot
                  ref={viewShotRef}
                  options={{
                    format: 'png',
                    quality: 0.9,
                  }}
                  style={{ alignItems: 'center' }}
                >
                  {selectedTicket && <TicketImage ticket={selectedTicket} />}
                </ViewShot>
              </ScrollView>
              
              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.downloadButton}
                  onPress={handleDownload}
                >
                  <Ionicons name="download" size={20} color={theme.colors.onPrimary} />
                  <Text style={styles.downloadButtonText}>{t('tickets.downloadModal.saveToGallery')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
              </SafeAreaView>
      </LinearGradient>
  );
}
