import React from "react";
import {
  View,
  Text,
  SafeAreaView,
  Image,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import Navbar from "../components/Navbar";
import styles from "./TicketViewStyles";
import { IconButton } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { useUser } from '../context/UserContext';
import LottieView from 'lottie-react-native';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system';
import { useState, useEffect } from 'react';

export default function TicketView({ navigation, route }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { isGuest } = useUser();
  if (isGuest) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
          style={{ flex: 1 }}
        >
          <Navbar />
          <View style={{flex:1, justifyContent:'center', alignItems:'center', padding:24}}>
            <LottieView source={require('../../assets/lock.json')} autoPlay loop style={{width:180, height:180}} />
            <Text style={{fontSize:20, fontWeight:'bold', color: theme.colors.primary, marginTop:20, textAlign:'center'}}>Morate biti prijavljeni da biste videli kartu</Text>
            <Text style={{fontSize:16, color: theme.colors.textSecondary, marginTop:10, textAlign:'center'}}>Prijavite se ili napravite nalog da biste koristili ovu funkciju.</Text>
            <TouchableOpacity style={[styles.button, { backgroundColor: theme.colors.primary }]} onPress={()=>navigation.navigate('Login')}><Text style={[styles.buttonText, { color: theme.colors.onPrimary }]}>Prijava</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.button, { backgroundColor: theme.colors.secondary }]} onPress={()=>navigation.navigate('Register')}><Text style={[styles.buttonText, { color: theme.colors.onSecondary }]}>Registracija</Text></TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    );
  }
  const { ticket } = route.params;

  const qrData = ticket.qrKod || JSON.stringify({
    ticketId: ticket.id,
    eventName: ticket.nazivEventa,
    eventId: ticket.eventId,
    tipKarte: ticket.tipKarte,
    cena: ticket.cena,
    datumEventa: ticket.datumEventa,
    datumKupovine: ticket.datumKupovine,
    kupacId: ticket.kupacId,
    organizatorId: ticket.organizatorId,
    aktivna: ticket.aktivna
  });

  const getShortQrCode = (qrKod) => {
    if (!qrKod) return 'N/A';
    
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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('sr-RS', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTicketDate = (ticket) => {
    // Za bundle karte - prikaži opseg datuma
    if (ticket.ticketCategory === 'bundle' || ticket.TicketCategory === 'bundle') {
      const eventData = ticket.eventData || {};
      const datumOd = eventData.datumOd || eventData.DatumOd;
      const datumDo = eventData.datumDo || eventData.DatumDo;
      if (datumOd && datumDo) {
        return `${formatDate(datumOd)} - ${formatDate(datumDo)}`;
      }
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

  const cena = ticket.cena || 0;

  const [imageUri, setImageUri] = useState(ticket.eventImage || null);

  useEffect(() => {
    let isMounted = true;
    const loadImage = async () => {
      if (ticket.eventImage) {
        setImageUri(ticket.eventImage);
        return;
      }
      const slike = ticket.eventData?.slike;
      const fileName = `ticketview_event_${ticket.eventId}_banner.jpg`;
      const fileUri = `${FileSystem.cacheDirectory || FileSystem.documentDirectory}${fileName}`;
      try {
        // Proveri da li fajl već postoji
        const fileInfo = await FileSystem.getInfoAsync(fileUri);
        if (fileInfo.exists) {
          if (isMounted) setImageUri(fileUri);
          return;
        }
        // Ako ne postoji, pokušaj da ga kreiraš iz base64
        if (slike && slike.length > 0) {
          let bannerObj = slike.find(s => s.Banner === true || s.banner === true) || slike[0];
          const base64Data = bannerObj.Base64 || bannerObj.base64;
          if (base64Data) {
            await FileSystem.writeAsStringAsync(fileUri, base64Data, { encoding: FileSystem.EncodingType.Base64 });
            if (isMounted) setImageUri(fileUri);
            return;
          }
        }
      } catch (e) {
        if (isMounted) setImageUri(null);
      }
      setImageUri(null);
    };
    loadImage();
    return () => { isMounted = false; };
  }, [ticket.eventImage, ticket.eventData, ticket.eventId]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
        style={{ flex: 1 }}
      >
        <Navbar />

        <View style={styles.contentContainer}>
          <View style={styles.ticketHeader}>
            <IconButton
              icon="arrow-left"
              iconColor={theme.colors.text}
              size={24}
              onPress={() => navigation.navigate("Ticket")}
              style={styles.backIcon}
            />
            <Text style={[styles.ticketCode, { color: theme.colors.text }]}>
              {t("ticketView.ticket_number", { code: getShortQrCode(qrData) })}
            </Text>
          </View>

        <Image
          source={
            imageUri
              ? { uri: imageUri }
              : require("../../assets/no-image.png")
          }
          style={styles.eventImage}
          resizeMode="cover"
        />

        <View style={styles.textInfo}>
          <Text style={[styles.location, { color: theme.colors.text }]}>{ticket.nazivEventa || t("ticketView.location")}</Text>
          <Text style={[styles.address, { color: theme.colors.textSecondary }]}>{ticket.gradEventa || t("ticketView.address")}</Text>
          <Text style={[styles.datetime, { color: theme.colors.textTertiary }]}>
            {ticket.datumEventa ? formatTicketDate(ticket) : t("ticketView.date_time")}
          </Text>
        </View>

        <View style={styles.qrContainer}>
          <QRCode value={qrData} size={220} />
        </View>

        <View style={styles.textBelowQR}>
          <Text style={[styles.subtext, { color: theme.colors.textSecondary }]}>{t("ticketView.unique_ticket")}</Text>
          <Text style={[styles.price, { color: theme.colors.primary }]}>
            {t("ticketView.price", { price: cena })}
          </Text>
          <Text style={[styles.pdvNote, { color: theme.colors.textTertiary }]}>{t("ticketView.pdv_note")}</Text>
        </View>

        <View style={styles.logoRow}>
          <Image
            source={require("../../assets/logo_za_kartu.png")}
            style={styles.logoSmall}
            resizeMode="contain"
          />
        </View>
        <Text style={[styles.organizerText, { color: theme.colors.textSecondary }]}>{t("ticketView.organizer")}</Text>
      </View>
        </LinearGradient>
    </View>
  );
}
