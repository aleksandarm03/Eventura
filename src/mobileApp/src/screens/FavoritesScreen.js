import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ImageBackground, FlatList, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";
import Navbar from "../components/Navbar";
import MeniFooter from "../components/MeniFooter";
import styles from "./eventsStyles";
import favoriteService from "../services/favoriteService";

export default function FavoritesScreen({ navigation }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bannerUris, setBannerUris] = useState({});

  const convertBase64ToFileUri = async (base64Data, eventId) => {
    try {
      if (!base64Data) return null;
      const fileName = `fav_banner_${eventId}.jpg`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return fileUri;
    } catch (error) {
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

  const formatEventDateRange = (startStr, endStr) => {
    if (!startStr) return "";
    const start = new Date(startStr);
    const end = endStr ? new Date(endStr) : null;
    if (!end || start.toDateString() === end.toDateString()) {
      return start.toLocaleDateString("sr-RS", {
        day: "numeric",
        month: "numeric",
        year: "numeric",
      });
    }
    const startDay = start.getDate();
    const endDay = end.getDate();
    const month = start.getMonth() + 1;
    const year = start.getFullYear();
    return `${startDay}-${endDay}.${month}.${year}`;
  };

  const loadFavorites = async () => {
    setLoading(true);
    try {
      const favs = await favoriteService.getFavorites();
      // Filtriranje: prikaži samo objavljene i aktivne (buduće) evente
      const filteredFavs = favs.filter(isPublishedAndActive);
      setFavorites(filteredFavs);
      const uriMap = {};
      for (const event of filteredFavs) {
        const eventId = event.id || event._id;
        const bannerObj = event.slike?.find(
          (s) => s.Banner === true || s.banner === true
        );
        if (bannerObj && (bannerObj.Base64 || bannerObj.base64)) {
          const base64Data = bannerObj.Base64 || bannerObj.base64;
          const fileUri = await convertBase64ToFileUri(base64Data, eventId);
          if (fileUri) uriMap[eventId] = fileUri;
        }
      }
      setBannerUris(uriMap);
    } catch (e) {
      Alert.alert("Greška", "Ne možemo da učitamo favorite");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadFavorites);
    return unsubscribe;
  }, [navigation]);

  const handleToggleFavorite = async (event) => {
    try {
      await favoriteService.toggleFavorite(event);
      await loadFavorites();
    } catch (e) {}
  };

  return (
    <LinearGradient
      colors={[
        theme.colors.gradientStart,
        theme.colors.gradientMiddle,
        theme.colors.gradientEnd,
      ]}
      style={{ flex: 1 }}
    >
      <SafeAreaView
        style={[styles.container, { flex: 1 }]}
        edges={["left", "right", "bottom"]}
      >
        <Navbar />

        {/* Header sa strelicom i naslovom u liniji */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 16,
            marginTop: 10,
          }}
        >
          {/* Strelica skroz levo */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={{ position: "absolute", left: 20 }}
          >
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>

          {/* Naslov centriran */}
          <Text
            style={[
              styles.sectionTitle,
              { color: theme.colors.text, textAlign: "center",fontSize:24 },
            ]}
          >
            {t("events.favorites")}
          </Text>
        </View>

        {loading ? (
          <View style={{ marginTop: 150, alignItems: "center" }}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={{ marginTop: 12, color: theme.colors.textSecondary }}>
              {t('events.loadingFavorites')}
            </Text>
          </View>
        ) : (
          <>
            {favorites.length === 0 && (
              <View style={{ marginHorizontal: 16, marginTop: 10 }}>
                <Text style={[styles.noEvents, { color: theme.colors.text }]}>
                  {t("events.noFavoritesMessage")}
                </Text>
                <Text style={[styles.noEvents, { color: theme.colors.textSecondary, fontSize: 14, marginTop: 8 }]}>
                  {t("events.active-events")}
                </Text>
              </View>
            )}

            <FlatList
              data={favorites}
              keyExtractor={(item) => (item.id || item._id).toString()}
              contentContainerStyle={{ paddingBottom: 160 }}
              renderItem={({ item: event }) => {
                const eventId = event.id || event._id;
                const fileUri = bannerUris[eventId];
                return (
                  <TouchableOpacity
                    style={[styles.card, { shadowColor: theme.colors.shadow }]}
                    activeOpacity={0.9}
                    onPress={() =>
                      navigation.navigate("EventDetails", { event })
                    }
                  >
                    <ImageBackground
                      source={
                        fileUri
                          ? { uri: fileUri }
                          : require("../../assets/no-image.png")
                      }
                      style={styles.image}
                      imageStyle={styles.imageBorder}
                    >
                      <TouchableOpacity
                        style={styles.favoriteButton}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleToggleFavorite(event);
                        }}
                      >
                        <Ionicons
                          name={"heart"}
                          size={20}
                          color={"#FF6B6B"}
                          style={styles.favoriteIcon}
                        />
                      </TouchableOpacity>

                      <View style={styles.overlay}>
                        <Text style={styles.title}>{event.naziv}</Text>
                        <Text style={styles.details}>
                          {formatEventDateRange(event.datumOd, event.datumDo)} • {""}
                          {event.vremePocetka}
                        </Text>
                        <Text style={styles.details}>
                          {event.lokacije && event.lokacije.length > 0
                            ? event.lokacije[0].grad
                            : ""}
                        </Text>
                      </View>
                    </ImageBackground>
                  </TouchableOpacity>
                );
              }}
            />
          </>
        )}

        <MeniFooter />
      </SafeAreaView>
    </LinearGradient>
  );
}
