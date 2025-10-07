import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  FlatList,
} from "react-native";
import styles from './calendarStyles';
{/* za linear gradient, u terminalu unesite npm install expo-linear-gradient da ne bi izbacilo gresku */ }
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from "react-i18next";
import { Calendar } from 'react-native-calendars';
{/* ako niste, u terminalu unesite npm install react-native-calendars da bi vam radilo!*/ }
import config from "../config";
export default function CalendarScreen({ navigation }) {
  const [izabraniDatum, setIzabraniDatum] = useState('');
  const [dogadjaji, setDogadjaji] = useState([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    //DA BI RADILO I SA MOBILNOM APLIKACIJOM, UNESITE
    fetch(`${config.BASE_URL}/api/Event`)
      .then(res => res.json())
      .then(data => {
        setDogadjaji(data);
        setLoading(false);
      })
      .catch(err => {
        setLoading(false);
        Alert.alert(t("calendar.alert"));
      });

  }, []);



  const dogadjajiPoDatumu = {};
  dogadjaji.forEach(event => {
    if (event.dani && Array.isArray(event.dani)) {
      event.dani.forEach(dan => {
        // Pretvori datum u YYYY-MM-DD format
        const datum = dan.datum ? dan.datum.split('T')[0] : null;
        if (datum) {
          if (!dogadjajiPoDatumu[datum]) dogadjajiPoDatumu[datum] = [];
          dogadjajiPoDatumu[datum].push({
            naziv: event.naziv,
            danNaziv: dan.naziv,
            datum: datum,
          });
        }
      });
    }
  });

  const markedDates = Object.keys(dogadjajiPoDatumu).reduce((acc, date) => {
    acc[date] = {
      marked: true,
      dotColor: '#0f6482',
      selected: date === izabraniDatum,
      selectedColor: date === izabraniDatum ? '#003f5c' : '#008B8B',
    };
    return acc;
  }, {});

  if (izabraniDatum && !markedDates[izabraniDatum]) {
    markedDates[izabraniDatum] = {
      selected: true,
      selectedColor: '#003f5c',
    };
  }

  const dogadjajiZaDatum = dogadjajiPoDatumu[izabraniDatum] || [];

  const handleDayPress = (day) => {
    setIzabraniDatum(day.dateString);
  };

  return (
    <LinearGradient
      colors={['#6e8efb', '#a777e3']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.backButton}>
        <Text style={styles.backIcon} onPress={() => navigation.navigate('Events')}>&#8592;</Text>
      </View>
      <Text style={styles.naslov}>{t("calendar.title")}</Text>

      <Calendar
        onDayPress={handleDayPress}
        markedDates={markedDates}
        theme={{
          backgroundColor: 'transparent',
          calendarBackground: 'transparent',
          textSectionTitleColor: '#fff',
          selectedDayTextColor: '#fff',
          todayTextColor: '#ff9f43',
          dayTextColor: '#fff',
          textDisabledColor: '#999',
          monthTextColor: '#fff',
          arrowColor: '#fff',
        }}
        style={styles.kalendar}
      />

      <View style={styles.listaDogadjaja}>
        {loading ? (
          <Text style={styles.dogadjajTekst}>{t("calendar.loadingText")}</Text>
        ) : (
          <FlatList
            data={dogadjajiZaDatum}
            keyExtractor={(item, index) => index.toString()}
            renderItem={({ item }) => (
              <Text style={styles.dogadjajTekst}>
                {item.danNaziv ? `${item.danNaziv}: ` : ''}{item.naziv}
              </Text>
            )}
            ListEmptyComponent={
              izabraniDatum ? (
                <Text style={styles.dogadjajTekst}>{t("calendar.selectedDate")}</Text>
              ) : null
            }
          />
        )}
      </View>
    </LinearGradient>
  );
}