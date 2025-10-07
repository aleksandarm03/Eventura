import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  ImageBackground,
  Image,
  Alert,
  FlatList,
  RefreshControl,
  Modal,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import Navbar from "../components/Navbar";
import MeniFooter from "../components/MeniFooter";
import LocationLoader from "../components/LocationLoader";
import styles from "./eventsStyles";
import { useTranslation } from "react-i18next";
import config from "../config";
import { Calendar } from "react-native-calendars";
import { useUser } from "../context/UserContext";
import { useTheme } from "../context/ThemeContext";
import TicketTypeSelectorModal from "../components/TicketTypeSelectorModal";
import apiService from "../services/apiService";
import simpleCacheService from "../services/simpleCacheService";
import stylesGuest from '../screens/guestStyles';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import favoriteService from "../services/favoriteService";


export default function EventsScreen({ navigation }) {
  const { t, i18n } = useTranslation();
  const { isGuest, userData } = useUser();
  const { theme } = useTheme();
  const [showGuestOverlay, setShowGuestOverlay] = useState(false);

  const [events, setEvents] = useState([]);
  const [recommendedEvents, setRecommendedEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recommendedLoading, setRecommendedLoading] = useState(false);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'recommended'

  // Jedan datum ili period (startDate i endDate)
  const [selectedDate, setSelectedDate] = useState(null); // string "YYYY-MM-DD"
  const [selectedDateRange, setSelectedDateRange] = useState({ startDate: null, endDate: null });

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [markedDates, setMarkedDates] = useState({});

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [bannerUris, setBannerUris] = useState({});
  const [recommendedBannerUris, setRecommendedBannerUris] = useState({});
  const [showingTopSellingEvents, setShowingTopSellingEvents] = useState(false);

  // --- FILTER PO CENI ---
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(10000);
  const [selectedMaxPrice, setSelectedMaxPrice] = useState(10000);
  const [manualMaxPrice, setManualMaxPrice] = useState('');
  const [userPrefMaxPrice, setUserPrefMaxPrice] = useState(null);
  const [isPriceFilterExpanded, setIsPriceFilterExpanded] = useState(false);
  
  // --- SORTIRANJE ---
  const [sortOrder, setSortOrder] = useState('none'); // 'none', 'a-z', 'z-a'
  
  // State za favorite (za prikaz srca na karticama)
  const [favoriteEvents, setFavoriteEvents] = useState(new Set());

  // Funkcija za konvertovanje Base64 u file URI
  const convertBase64ToFileUri = async (base64Data, eventId) => {
    try {
      if (!base64Data) return null;
      
      const fileName = `banner_${eventId}.jpg`;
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

  // Pomoćna funkcija za dobijanje perioda događaja u formatu YYYY-MM-DD
  const getEventDateRange = (event) => {
    let start = null;
    let end = null;

    // Provera da li su datumi stringovi ili objekti (MongoDB format)
    if (event.datumOd) {
      if (typeof event.datumOd === "string") {
        start = event.datumOd.slice(0, 10);
      } else if (event.datumOd.$date) {
        start = event.datumOd.$date.slice(0, 10);
      }
    }

    if (event.datumDo) {
      if (typeof event.datumDo === "string") {
        end = event.datumDo.slice(0, 10);
      } else if (event.datumDo.$date) {
        end = event.datumDo.$date.slice(0, 10);
      }
    }

    if (!end) end = start; // ako nema DatumDo, uzmi DatumOd kao kraj

    return { start, end };
  };

  // Lokalni današnji datum kao YYYY-MM-DD (bez vremenske zone)
  const getTodayLocalYYYYMMDD = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Provera: objavljen i nije završen (predstoji ili u toku)
  const isPublishedAndActive = (event) => {
    const published = event.objavljeno === true || event.Objavljeno === true;
    if (!published) return false;
    const { start, end } = getEventDateRange(event);
    const endStr = end || start;
    if (!endStr) return false;
    return endStr >= getTodayLocalYYYYMMDD();
  };

  // NOVO: formatira datum ili period u obliku "25-27.7.2025"
  const formatEventDateRange = (startStr, endStr) => {
    if (!startStr) return "";
    const start = new Date(startStr);
    const end = endStr ? new Date(endStr) : null;

    if (!end || start.toDateString() === end.toDateString()) {
      // Jedan dan
      return start.toLocaleDateString("sr-RS", { day: "numeric", month: "numeric", year: "numeric" });
    }

    // Period (npr. "25-27.7.2025")
    const startDay = start.getDate();
    const endDay = end.getDate();
    const month = start.getMonth() + 1; // Meseci su 0-indexirani
    const year = start.getFullYear();

    return `${startDay}-${endDay}.${month}.${year}`;
  };

  // Pomoćna funkcija za dobijanje cene ulaznice iz nove strukture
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

  // Pomoćna funkcija za dobijanje svih cena iz događaja (za filter)
  const getAllTicketPrices = (event) => {
    const tipoviUlaznica = event.tipoviUlaznica || event.TipoviUlaznica || [];
    const prices = [];
    
    if (tipoviUlaznica.length === 0) {
      return prices;
    }
    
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
      
      // Ako je pronađena cena, dodaj je u listu
      if (cena !== null && cena !== undefined) {
        const numCena = parseFloat(cena);
        if (!isNaN(numCena) && numCena > 0) {
          prices.push(numCena);
        }
      }
    }
    
    return prices;
  };

  // Pomoćna funkcija za proveru da li događaj ima ulaznice
  const hasTickets = (event) => {
    const tipoviUlaznica = event.tipoviUlaznica || event.TipoviUlaznica || [];
    
    if (tipoviUlaznica.length === 0) {
      return false;
    }
    
    // Proveri da li postoji bilo koji tip sa cenom
    for (const tip of tipoviUlaznica) {
      // Nova struktura - BundleKarta
      if (tip.BundleKarta && tip.BundleKarta.Cena !== undefined) {
        return true;
      }
      if (tip.bundleKarta && tip.bundleKarta.cena !== undefined) {
        return true;
      }
      
      // Stara struktura - direktno Cena
      if (tip.Cena !== undefined) {
        return true;
      }
      if (tip.cena !== undefined) {
        return true;
      }
      
      // DnevneKarte
      if (tip.DnevneKarte && tip.DnevneKarte.length > 0) {
        const dnevnaKarta = tip.DnevneKarte[0];
        if (dnevnaKarta.Cena !== undefined) {
          return true;
        }
        if (dnevnaKarta.cena !== undefined) {
          return true;
        }
      }
      if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
        const dnevnaKarta = tip.dnevneKarte[0];
        if (dnevnaKarta.cena !== undefined) {
          return true;
        }
        if (dnevnaKarta.Cena !== undefined) {
          return true;
        }
      }
    }
    
    return false;
  };

  // Fetch događaja sa jednostavnim keširanjem
  const fetchEvents = async (forceRefresh = false) => {
    setLoading(true);
    try {
      // Koristi jednostavan keš za događaje
      const cacheKey = simpleCacheService.generateKey('/api/event');
      
      let data;
      if (forceRefresh) {
        // Force refresh - osvežava podatke sa servera
        data = await apiService.getEvents(true, true);
        simpleCacheService.set(cacheKey, data);
      } else {
        // Koristi keš ako je dostupan
        data = await simpleCacheService.getOrFetch(cacheKey, () => apiService.getEvents(true, false));
      }
      
      // Primeni filter: samo objavljeni i aktivni događaji
      const filtered = (data || []).filter(isPublishedAndActive);

      filtered.forEach((event, index) => {
        const tipoviUlaznica = event.tipoviUlaznica || event.TipoviUlaznica || [];
        const hasTicketsBool = hasTickets(event);
        const price = getTicketPrice(event);
      });
      
      setEvents(filtered);
      
      // Konvertuj banner slike
      const uriMap = {};
      
      for (const event of filtered) {
        const eventId = event.id || event._id;
        
        // Optimizovana logika - pronađi banner sliku direktno
        const bannerObj = event.slike?.find((s) => s.Banner === true || s.banner === true);
        
        if (bannerObj && (bannerObj.Base64 || bannerObj.base64)) {
          const base64Data = bannerObj.Base64 || bannerObj.base64;
          
          const fileUri = await convertBase64ToFileUri(base64Data, eventId);
          if (fileUri) {
            uriMap[eventId] = fileUri;
          }
        }
      }
      
      setBannerUris(uriMap);
      
      // Ako korisnik nije guest, učitaj i preporučene događaje
      if (!isGuest && userData && userData.id) {
        fetchRecommendedEvents(forceRefresh);
      }
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch preporučeni događaji sa jednostavnim keširanjem
  const fetchRecommendedEvents = async (forceRefresh = false) => {
    if (isGuest) {
      setRecommendedEvents([]);
      return;
    }

    // Proveri da li userData postoji
    if (!userData || !userData.id) {
      setRecommendedEvents([]);
      return;
    }

    setRecommendedLoading(true);
    try {
      // Proveri da li je korisnik odgovorio na pitanja o interesovanjima
      const hasAnsweredInterests = await AsyncStorage.getItem('hasAnsweredInterests');
      
      let data;
      if (hasAnsweredInterests === 'false') {
        // Ako nije odgovorio, koristi endpoint za najprodavanije događaje
        const cacheKey = simpleCacheService.generateKey('/api/event/top-selling');
        if (forceRefresh) {
          data = await apiService.getTopSellingEvents(true, true);
          simpleCacheService.set(cacheKey, data);
        } else {
          data = await simpleCacheService.getOrFetch(cacheKey, () => apiService.getTopSellingEvents(true, false));
        }
        setShowingTopSellingEvents(true);
      } else {
        // Ako je odgovorio, koristi standardni endpoint za preporučene događaje
        const cacheKey = simpleCacheService.generateKey(`/api/event/recommended/${userData.id}`);
        if (forceRefresh) {
          data = await apiService.getRecommendedEvents(userData.id, true, true);
          simpleCacheService.set(cacheKey, data);
        } else {
          data = await simpleCacheService.getOrFetch(cacheKey, () => apiService.getRecommendedEvents(userData.id, true, false));
        }
        setShowingTopSellingEvents(false);
      }
      // Primeni filter i na preporučene/top-selling
      const filteredRecommended = (data || []).filter(isPublishedAndActive);
      setRecommendedEvents(filteredRecommended);
      
      filteredRecommended.forEach((event, index) => {
        const tipoviUlaznica = event.tipoviUlaznica || event.TipoviUlaznica || [];
        const hasTicketsBool = hasTickets(event);
        const price = getTicketPrice(event);
      });
      
      // Konvertuj banner slike za preporučene događaje
      const uriMap = {};
      
      for (const event of filteredRecommended) {
        const eventId = event.id || event._id;
        
        const bannerObj = event.slike?.find((s) => s.Banner === true || s.banner === true);
        
        if (bannerObj && (bannerObj.Base64 || bannerObj.base64)) {
          const base64Data = bannerObj.Base64 || bannerObj.base64;
          
          const fileUri = await convertBase64ToFileUri(base64Data, eventId);
          if (fileUri) {
            uriMap[eventId] = fileUri;
          }
        }
      }
      
      setRecommendedBannerUris(uriMap);
    } catch (error) {
      console.error("Error fetching recommended events:", error);
      setRecommendedEvents([]);
    } finally {
      setRecommendedLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (activeTab === 'all') {
      await fetchEvents(true); // forceRefresh = true - uvek dohvati sveže podatke
    } else {
      if (!isGuest && userData && userData.id) {
        await fetchRecommendedEvents(true); // forceRefresh = true - uvek dohvati sveže podatke
      }
    }
    setRefreshing(false);
  };

  useEffect(() => {
    // Učitaj podatke samo jednom kada se komponenta mount-uje
    fetchEvents(false); // Koristi keš ako je dostupan
  }, []); // Prazan dependency array - učitava se samo jednom

  // (Favorites se ne prikazuju u tabovima)

  // Učitaj favorite događaje (za srca na karticama)
  useEffect(() => {
    loadFavoriteEvents();
  }, []);

  // Dodajemo useEffect za proveru da li je korisnik odgovorio na pitanja o interesovanjima
  useEffect(() => {
    const checkInterestsStatus = async () => {
      try {
        const hasAnsweredInterests = await AsyncStorage.getItem('hasAnsweredInterests');
        
        // Ako je korisnik ulogovan i nije odgovorio na pitanja, prikaži poruku
        if (!isGuest && hasAnsweredInterests === 'false') {
          // User has not answered interests questions - will show top selling events
        }
      } catch (error) {
        console.error('Error checking interests status:', error);
      }
    };
    
    checkInterestsStatus();
  }, [isGuest]);

  // Izračunaj minimalnu i maksimalnu cenu iz događaja
  useEffect(() => {
    let min = Infinity;
    let max = 0;
    const allEvents = [...events, ...recommendedEvents];
    
    allEvents.forEach(event => {
      const prices = getAllTicketPrices(event);
      prices.forEach(price => {
        if (price > 0) {
          if (price < min) min = price;
          if (price > max) max = price;
        }
      });
    });
    
    if (min === Infinity) min = 0;
    setMinPrice(min);
    setMaxPrice(max);
    setSelectedMaxPrice(max);
    
  }, [events, recommendedEvents, favoriteEvents]);

  // Povuci korisničku preferenciju maksimalne cene
  useEffect(() => {
    const fetchPref = async () => {
      try {
        const userPreferencesService = require('../services/userPreferencesService').default;
        const prefs = await userPreferencesService.getUserPreferences();
        if (prefs && prefs.maksimalnaCena && typeof prefs.maksimalnaCena === 'string') {
          const match = prefs.maksimalnaCena.match(/(\d+)/);
          if (match) setUserPrefMaxPrice(parseInt(match[1]));
        } else if (prefs && typeof prefs.maksimalnaCena === 'number') {
          setUserPrefMaxPrice(prefs.maksimalnaCena);
        }
      } catch (e) {
        setUserPrefMaxPrice(null);
      }
    };
    fetchPref();
  }, []);

  // Učitaj favorite događaje
  useEffect(() => {
    loadFavoriteEvents();
  }, [activeTab]);

  // Funkcija za učitavanje favorita
  const loadFavoriteEvents = async () => {
    try {
      // Brže: učitaj samo ID-jeve favorita
      const favoriteIdsList = await favoriteService.getFavoriteIds();
      const favoriteIds = new Set(
        (favoriteIdsList || []).map(id => id && (id.id || id._id || id))
      );
      setFavoriteEvents(favoriteIds);
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  // Osluškuj fokus ekrana i osveži favorite pri povratku na ekran
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadFavoriteEvents();
    });
    return unsubscribe;
  }, [navigation]);

  // Funkcija za toggle favorite
  const handleToggleFavorite = async (event) => {
    try {
      const eventId = event.id || event._id;
      const isFav = favoriteEvents.has(eventId);
      // optimistic update
      const next = new Set(favoriteEvents);
      if (isFav) next.delete(eventId); else next.add(eventId);
      setFavoriteEvents(next);
      await favoriteService.toggleFavorite(eventId, isFav);
    } catch (error) {
      console.error('Error toggling favorite:', error);
      // optionally reload favorites on error
      loadFavoriteEvents();
    }
  };

  // Označavanje datuma u kalendaru sa periodom događaja
  useEffect(() => {
    const marks = {};
    let currentEvents = activeTab === 'all' ? events : recommendedEvents;

    currentEvents.forEach((event) => {
      const { start, end } = getEventDateRange(event);
      if (!start || !end) return;

      let current = new Date(start);
      const endDate = new Date(end);

      while (current <= endDate) {
        const currStr = current.toISOString().slice(0, 10);
        marks[currStr] = {
          ...marks[currStr],
          marked: true,
          dotColor: "#FF6B00",
        };
        current.setDate(current.getDate() + 1);
      }
    });

    // Obeleži selektovani period ili jedan datum
    if (selectedDateRange.startDate && selectedDateRange.endDate) {
      let current = new Date(selectedDateRange.startDate);
      const end = new Date(selectedDateRange.endDate);

      while (current <= end) {
        const currStr = current.toISOString().slice(0, 10);
        marks[currStr] = {
          ...marks[currStr],
          selected: true,
          color: "#FF6B00",
          textColor: "white",
        };
        current.setDate(current.getDate() + 1);
      }

      marks[selectedDateRange.startDate] = {
        ...marks[selectedDateRange.startDate],
        startingDay: true,
        color: "#FF6B00",
        textColor: "white",
      };
      marks[selectedDateRange.endDate] = {
        ...marks[selectedDateRange.endDate],
        endingDay: true,
        color: "#FF6B00",
        textColor: "white",
      };
    } else if (selectedDateRange.startDate && !selectedDateRange.endDate) {
      marks[selectedDateRange.startDate] = {
        selected: true,
        color: "#FF6B00",
        textColor: "white",
      };
    } else if (selectedDate) {
      marks[selectedDate] = {
        selected: true,
        color: "#FF6B00",
        textColor: "white",
      };
    }

    setMarkedDates(marks);
  }, [events, recommendedEvents, favoriteEvents, selectedDate, selectedDateRange, activeTab]);

  // --- FILTERIRANJE I SORTIRANJE DOGAĐAJA ---
  const getFilteredEvents = () => {
    let currentEvents;
    let currentBannerUris;
    currentEvents = activeTab === 'all' ? events : recommendedEvents;
    currentBannerUris = activeTab === 'all' ? bannerUris : recommendedBannerUris;
    
    let filteredEvents = currentEvents
      .filter((event) => {
        const { start, end } = getEventDateRange(event);
        if (!start || !end) return false;
        if (selectedDateRange.startDate && selectedDateRange.endDate) {
          return !(end < selectedDateRange.startDate || start > selectedDateRange.endDate);
        } else if (selectedDate) {
          return start <= selectedDate && selectedDate <= end;
        }
        return true;
      })
      .filter((event) => event.naziv.toLowerCase().includes(searchQuery.toLowerCase()))
      .filter((event) => {
        // Filtriraj po ceni
        const ticketTypes = event.tipoviUlaznica || event.TipoviUlaznica || [];
        if (ticketTypes.length === 0) return true; // prikaži besplatne
        
        // Koristi novu funkciju za dobijanje svih cena
        const prices = getAllTicketPrices(event);
        if (prices.length === 0) return true; // nema cena, prikaži
        
        // Proveri da li postoji bilo koja cena manja ili jednaka odabranoj maksimalnoj
        return prices.some(price => price <= selectedMaxPrice);
      });

    // Sortiranje abecedno
    if (sortOrder === 'a-z') {
      filteredEvents.sort((a, b) => a.naziv.localeCompare(b.naziv, 'sr-RS'));
    } else if (sortOrder === 'z-a') {
      filteredEvents.sort((a, b) => b.naziv.localeCompare(a.naziv, 'sr-RS'));
    }

    return filteredEvents;
  };

  const filteredEvents = getFilteredEvents();

  // Funkcija za cikliranje kroz sortiranje
  const toggleSort = () => {
    if (sortOrder === 'none') {
      setSortOrder('a-z');
    } else if (sortOrder === 'a-z') {
      setSortOrder('z-a');
    } else {
      setSortOrder('none');
    }
  };

  // Custom komponenta za ikonu sortiranja - intuitivno
  const SortIcon = ({ size = 24, isActive = false, sortOrder = 'none' }) => {
    const color = isActive ? theme.colors.primary : '#666';
    
    return (
      <View style={{ 
        alignItems: 'center', 
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 4
      }}>
        {/* A i Z vertikalno */}
        <View style={{ alignItems: 'center' }}>
          <Text style={{ 
            fontSize: size * 0.4, 
            fontWeight: 'bold', 
            color: color,
            lineHeight: size * 0.3
          }}>A</Text>
          <Text style={{ 
            fontSize: size * 0.4, 
            fontWeight: 'bold', 
            color: color,
            lineHeight: size * 0.3
          }}>Z</Text>
        </View>
        
        {/* Strelica - intuitivno */}
        <View style={{ alignItems: 'center' }}>
          {sortOrder === 'a-z' ? (
            // Strelica dole za A-Z
            <View style={{ 
              width: 0, 
              height: 0, 
              borderLeftWidth: 4, 
              borderRightWidth: 4, 
              borderTopWidth: 6, 
              borderLeftColor: 'transparent', 
              borderRightColor: 'transparent', 
              borderTopColor: color
            }} />
          ) : sortOrder === 'z-a' ? (
            // Strelica gore za Z-A
            <View style={{ 
              width: 0, 
              height: 0, 
              borderLeftWidth: 4, 
              borderRightWidth: 4, 
              borderBottomWidth: 6, 
              borderLeftColor: 'transparent', 
              borderRightColor: 'transparent', 
              borderBottomColor: color
            }} />
          ) : (
            // Dvostruka strelica za none
            <View style={{ alignItems: 'center' }}>
              <View style={{ 
                width: 0, 
                height: 0, 
                borderLeftWidth: 3, 
                borderRightWidth: 3, 
                borderBottomWidth: 4, 
                borderLeftColor: 'transparent', 
                borderRightColor: 'transparent', 
                borderBottomColor: color,
                marginBottom: 2
              }} />
              <View style={{ 
                width: 0, 
                height: 0, 
                borderLeftWidth: 3, 
                borderRightWidth: 3, 
                borderTopWidth: 4, 
                borderLeftColor: 'transparent', 
                borderRightColor: 'transparent', 
                borderTopColor: color
              }} />
            </View>
          )}
        </View>
      </View>
    );
  };

  // onDayPress za selekciju jednog datuma ili perioda
  const onDayPress = (day) => {
    const pressedDateStr = day.dateString;

    if (!selectedDate && !selectedDateRange.startDate) {
      setSelectedDate(pressedDateStr);
      setSelectedDateRange({ startDate: null, endDate: null });
      setCalendarVisible(false);
      return;
    }

    if (selectedDate) {
      if (pressedDateStr === selectedDate) {
        setSelectedDate(null);
        setCalendarVisible(false);
        return;
      } else {
        const start = pressedDateStr < selectedDate ? pressedDateStr : selectedDate;
        const end = pressedDateStr > selectedDate ? pressedDateStr : selectedDate;
        setSelectedDateRange({ startDate: start, endDate: end });
        setSelectedDate(null);
        setCalendarVisible(false);
        return;
      }
    }

    if (selectedDateRange.startDate && !selectedDateRange.endDate) {
      if (pressedDateStr === selectedDateRange.startDate) {
        setSelectedDateRange({ startDate: null, endDate: null });
        setCalendarVisible(false);
        return;
      } else if (pressedDateStr < selectedDateRange.startDate) {
        setSelectedDateRange({ startDate: pressedDateStr, endDate: selectedDateRange.startDate });
        setCalendarVisible(false);
        return;
      } else {
        setSelectedDateRange({ startDate: selectedDateRange.startDate, endDate: pressedDateStr });
        setCalendarVisible(false);
        return;
      }
    }

    if (selectedDateRange.startDate && selectedDateRange.endDate) {
      setSelectedDateRange({ startDate: null, endDate: null });
      setSelectedDate(pressedDateStr);
      setCalendarVisible(false);
      return;
    }

    setSelectedDate(pressedDateStr);
    setSelectedDateRange({ startDate: null, endDate: null });
    setCalendarVisible(false);
  };

  const resetFilter = () => {
    setSelectedDate(null);
    setSelectedDateRange({ startDate: null, endDate: null });
  };

  const handleGuest = ({ routeName, params }) => {
    if (isGuest) {
      setShowGuestOverlay(true);
      return;
    }
    navigation.navigate(routeName, params);
  };

  const renderTabButton = (tabKey, title) => (
    <TouchableOpacity
      style={[
        styles.tabButton,
        activeTab === tabKey && styles.activeTabButton
      ]}
      onPress={() => setActiveTab(tabKey)}
    >
      <Text style={[
        styles.tabButtonText,
        activeTab === tabKey && styles.activeTabButtonText
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={[styles.container, { flex: 1 }]} edges={['left', 'right', 'bottom']}>
        <Navbar />

      <View style={styles.topBar}>
        <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
          <Ionicons name="search" size={20} color={theme.colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            placeholder={t("events.search")}
            style={[styles.searchInput, { color: theme.colors.text }]}
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity
          style={[styles.dateFilterButton, { backgroundColor: theme.colors.surface }]}
          onPress={() => setCalendarVisible(!calendarVisible)}
          testID="toggleCalendarButton"
        >
          <Ionicons name="calendar" size={20} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>


      {/* Tab buttons */}
      <View style={[styles.tabContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 }]}>
        {renderTabButton('all', t('events.allEvents'))}
        {renderTabButton('recommended', t('events.recommended'))}
      </View>
      {calendarVisible && (
        <Calendar
          onDayPress={onDayPress}
          markingType="period"
          markedDates={markedDates}
          theme={{
            selectedDayBackgroundColor: theme.colors.primary,
            todayTextColor: theme.colors.primary,
            arrowColor: theme.colors.primary,
            backgroundColor: theme.colors.surface,
            calendarBackground: theme.colors.surface,
            textSectionTitleColor: theme.colors.text,
            selectedDayTextColor: theme.colors.onPrimary,
            dayTextColor: theme.colors.text,
            textDisabledColor: theme.colors.textTertiary,
            monthTextColor: theme.colors.text,
            indicatorColor: theme.colors.primary,
          }}
          style={{ marginHorizontal: 16, borderRadius: 12, marginBottom: 10 }}
        />
      )}

      {(selectedDate || (selectedDateRange.startDate && selectedDateRange.endDate)) && (
        <View style={styles.resetContainer}>
          <Text style={[styles.dateFilterText, { color: theme.colors.text }]}>
            {t("events.filterFor")}:{" "}
            {selectedDate
              ? new Date(selectedDate).toLocaleDateString(i18n.language)
              : `${new Date(selectedDateRange.startDate).toLocaleDateString(i18n.language)} - ${new Date(
                  selectedDateRange.endDate
                ).toLocaleDateString(i18n.language)}`}
          </Text>
          <TouchableOpacity onPress={resetFilter}>
            <Text style={[styles.resetText, { color: theme.colors.primary }]}>{t("events.showAll")}</Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTab === 'recommended' && isGuest && (
        <View style={styles.guestMessageContainer}>
          <Text style={styles.guestMessageText}>
            {t('events.loginForRecommendations')}
          </Text>
        </View>
      )}

      {activeTab === 'recommended' && !isGuest && showingTopSellingEvents && (
        <View style={styles.infoMessageContainer}>
          <Text style={styles.infoMessageText}>
            Prikazujemo najprodavanije događaje jer niste odgovorili na pitanja o vašim interesovanjima.
          </Text>
        </View>
      )}

{/* <View style={{ padding: 16, backgroundColor: theme.colors.surface , borderRadius: 12, margin: 8, borderColor: theme.colors.border, borderWidth: 1 }}>
<Text style={{ fontWeight: 'bold', marginBottom: 8, color: theme.colors.text }}>Filtriraj po ceni karte</Text> */}

      {/* FILTER PO CENI */}
      <View style={{ padding: 16, backgroundColor: theme.colors.surface , borderRadius: 12, margin: 8, borderColor: theme.colors.border, borderWidth: 1 }}>
        <TouchableOpacity 
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: isPriceFilterExpanded ? 8 : 0 }}
          onPress={() => setIsPriceFilterExpanded(!isPriceFilterExpanded)}
        >
          <Text style={{ fontWeight: 'bold', color: theme.colors.textSecondary }}>{t('events.priceFilter.title')}</Text>
          <Ionicons 
            name={isPriceFilterExpanded ? "chevron-up" : "chevron-down"} 
            size={20} 
            color={theme.colors.primary} 
          />
        </TouchableOpacity>
        
        {isPriceFilterExpanded && (
          <>
        <Slider
          minimumValue={minPrice}
          maximumValue={maxPrice}
          value={selectedMaxPrice}
          step={1}
          onValueChange={setSelectedMaxPrice}
          style={{ width: '100%', height: 40 }}
          minimumTrackTintColor={theme.colors.primary}
          maximumTrackTintColor={theme.colors.border}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ color: theme.colors.textSecondary }}>{t('events.priceFilter.min')}: {minPrice} RSD</Text>
          <Text style={{ color: theme.colors.textSecondary }}>{t('events.priceFilter.max')}: {selectedMaxPrice} RSD</Text>
        </View>
        <TextInput
          style={{ 
            borderWidth: 1, 
            borderColor: theme.colors.border, 
            borderRadius: 8, 
            padding: 8, 
            marginBottom: 8,
            backgroundColor: theme.colors.surface,
            color: theme.colors.text
          }}
          placeholder={t('events.priceFilter.placeholder')}
          placeholderTextColor={theme.colors.textTertiary}
          keyboardType="numeric"
          value={manualMaxPrice}
          onChangeText={text => {
            setManualMaxPrice(text);
            const num = parseInt(text);
            if (!isNaN(num)) setSelectedMaxPrice(num);
          }}
        />
        {userPrefMaxPrice && (
          <TouchableOpacity
          style={{ backgroundColor: theme.colors.primary, padding: 8, borderRadius: 8, alignItems: 'center', marginBottom: 8 }}
            onPress={() => {
              setSelectedMaxPrice(userPrefMaxPrice);
              setManualMaxPrice(userPrefMaxPrice.toString());
            }}
          >
            <Text style={{ color: theme.colors.onPrimary }}>{t('events.priceFilter.usePreference')} ({userPrefMaxPrice} RSD)</Text>
          </TouchableOpacity>
            )}
          </>
        )}
      </View>


              {(loading || (activeTab === 'recommended' && recommendedLoading)) ? (
          <View style={{ marginTop: 150, alignItems: 'center' }}>
            <LocationLoader
              size="large"
              text={loading ? "Učitavanje događaja..." : "Učitavanje preporučenih..."}
              showText={true}
            />
          </View>
        ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => (item.id || item._id).toString()}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ paddingBottom: 160 }}
          ListHeaderComponent={
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    {activeTab === 'all' ? t("events.upcoming") : t("events.recommended")}
                  </Text>
                </View>
                <View style={{ paddingRight: 16 }}>
                  <TouchableOpacity
                    onPress={toggleSort}
                    style={{
                      padding: 4,
                      marginTop: 12
                    }}
                  >
                    <SortIcon 
                      size={28} 
                      isActive={sortOrder !== 'none'}
                      sortOrder={sortOrder}
                    />
                  </TouchableOpacity>
                </View>
              </View>
              {filteredEvents.length === 0 && (
                <Text style={[styles.noEvents, { color: theme.colors.text }]}>
                  {activeTab === 'all' ? t("events.noEvents") : t("events.noRecommendedEvents")}
                </Text>
              )}
            </>
          }
          renderItem={({ item: event }) => {
            const eventId = event.id || event._id;
            const currentBannerUris = activeTab === 'all' ? bannerUris : recommendedBannerUris;
            const fileUri = currentBannerUris[eventId];
            
            return (
              <TouchableOpacity
                style={[styles.card, { shadowColor: theme.colors.shadow }]}
                activeOpacity={0.9}
                onPress={() => navigation.navigate("EventDetails", { event })}
              >
                <ImageBackground
                  source={fileUri ? { uri: fileUri } : require('../../assets/no-image.png')}
                  style={styles.image}
                  imageStyle={styles.imageBorder}
                >
                  {/* Favorite dugme */}
                  <TouchableOpacity
                    style={styles.favoriteButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleToggleFavorite(event);
                    }}
                  >
                    <Ionicons
                      name={favoriteEvents.has(eventId) ? "heart" : "heart-outline"}
                      size={20}
                      color={favoriteEvents.has(eventId) ? "#FF6B6B" : "#fff"}
                      style={styles.favoriteIcon}
                    />
                  </TouchableOpacity>
                  
                  <View style={styles.overlay}>
                    <Text style={styles.title}>{event.naziv}</Text>
                    <Text style={styles.details}>
                      {formatEventDateRange(event.datumOd, event.datumDo)}
                    </Text>
                    <Text style={styles.details}>
                      {event.lokacije && event.lokacije.length > 0 ? event.lokacije[0].grad : ""}
                    </Text>
                    <View style={styles.bottomRow}>
                      <Text style={styles.price}>
                        {(() => {
                          const price = getTicketPrice(event);
                          if (price !== null) {
                            return `${t('events.from')}: ${price} RSD`;
                          } else if (hasTickets(event)) {
                            // Ako ima tipova ulaznica ali nema cene, prikaži "Cena na upit"
                            return "Cena na upit";
                          } else {
                            return "Besplatno";
                          }
                        })()}
                      </Text>
                      {hasTickets(event) && (
                        <TouchableOpacity
                          style={[styles.buyButton, { backgroundColor: theme.colors.primary }]}
                          onPress={() => {
                              if (isGuest) {
                                setShowGuestOverlay(true);
                              } else {
                                setSelectedEvent(event);
                                setModalVisible(true);
                              }
                            }}
                        >
                          <Text style={[styles.buyText, { color: theme.colors.onPrimary }]}>{t("events.buyTicket")}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </ImageBackground>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <TicketTypeSelectorModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        ticketTypes={selectedEvent ? (() => {
          const tipoviUlaznica = selectedEvent.tipoviUlaznica || selectedEvent.TipoviUlaznica || [];
          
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
                aktivna: tip.BundleKarta.Aktivna !== false // Default true ako nije eksplicitno false
              };
            } else if (tip.bundleKarta) {
              result.bundle = {
                cena: Number(tip.bundleKarta.cena) || 0,
                kolicina: tip.bundleKarta.kolicina,
                brKupljenihKarata: tip.bundleKarta.brKupljenihKarata || 0,
                aktivna: tip.bundleKarta.aktivna !== false // Default true ako nije eksplicitno false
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
                  datum: dk.Datum || dk.datum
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
                  datum: dk.datum || dk.Datum
                }));
              }
            }
            
            // Stara struktura - fallback ako nema ni bundle ni daily
            if (!result.bundle && !result.daily) {
              if (tip.Cena !== undefined) {
                result.cena = Number(tip.Cena) || 0;
                result.kolicina = tip.Kolicina;
                result.brKupljenihKarata = tip.BrKupljenihKarata || 0;
              } else if (tip.cena !== undefined) {
                result.cena = Number(tip.cena) || 0;
                result.kolicina = tip.kolicina;
                result.brKupljenihKarata = tip.brKupljenihKarata || 0;
              }
            }
            
            return result;
          }).filter(tip => {
            // Filtriraj samo tipove koji imaju bilo kakve ulaznice
            return tip.bundle || tip.daily || (tip.cena !== null && tip.cena !== undefined);
          });
        })() : []}
        onConfirm={async ({ tip, cena, kolicina, ticketType, dan, datum }) => {
          setModalLoading(true);
          try {
            // Kreiraj payload za backend
            const payload = {
              eventId: selectedEvent.id || selectedEvent.Id,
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
            Alert.alert(t('events.success'), t('events.ticket-added-to-cart'));
          } catch (e) {
            Alert.alert(t('events.error'), t('events.error-adding-to-cart'));
          }
          setModalLoading(false);
        }}
      />
      <MeniFooter navigation={navigation} />
      {showGuestOverlay && (
  <View style={stylesGuest.overlay1}>
    <View style={stylesGuest.modalContent}>
      <Text style={stylesGuest.modalText}>
        {t('guest.text1')}
        {'\n'}
        {t('guest.text2')}
      </Text>

      <View style={stylesGuest.buttonRow}>
        <TouchableOpacity style={stylesGuest.button} onPress={() => setShowGuestOverlay(false)}>
          <Text style={stylesGuest.buttonText}>{t('guest.close')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[stylesGuest.button, stylesGuest.primaryButton]} onPress={() => navigation.navigate('Login')}>
          <Text style={stylesGuest.buttonText}>{t('guest.login')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
      )}
      </SafeAreaView>
      </LinearGradient>
    );
  }
