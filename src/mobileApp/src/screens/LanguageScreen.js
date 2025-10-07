import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, SafeAreaView } from 'react-native';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import Icon from 'react-native-vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';

export default function LanguageScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const { theme: currentTheme } = useTheme();
  const [language, setLanguage] = useState(i18n.language);

  const languages = [
    { code: 'srpski', label: t('languageSettings.options.serbian.title'), flag: require('../../assets/srb.webp') },
    { code: 'engleski', label: t('languageSettings.options.english.title'), flag: require('../../assets/us.jpg') },
  ];

  useEffect(() => {
    const loadLanguage = async () => {
      const savedLang = await AsyncStorage.getItem('lang');
      if (savedLang && savedLang !== language) {
        setLanguage(savedLang);
        i18n.changeLanguage(savedLang);
      }
    };
    loadLanguage();
  }, []);

  const changeLanguage = async (lang) => {
    if (lang === language) return;
    setLanguage(lang);
    await i18n.changeLanguage(lang);
    await AsyncStorage.setItem('lang', lang);
    // navigation.goBack(); // Uklonjeno, korisnik sam izlazi
  };

  return (
    <LinearGradient colors={[currentTheme.colors.gradientStart, currentTheme.colors.gradientMiddle, currentTheme.colors.gradientEnd]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={[styles.header, {paddingTop: 50}]}> 
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={currentTheme.colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.headerTitle, { color: currentTheme.colors.text }]}>{t('languageSettings.title')}</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          {languages.map((lang) => (
            <TouchableOpacity
              key={lang.code}
              style={[styles.langOption, { backgroundColor: currentTheme.colors.surface }, language === lang.code && { ...styles.selectedLang, borderColor: currentTheme.colors.primary }]}
              onPress={() => changeLanguage(lang.code)}
            >
              <Image source={lang.flag} style={{ width: 32, height: 22, marginRight: 12 }} />
              <Text style={{ color: currentTheme.colors.text, fontSize: 18 }}>{lang.label}</Text>
              {language === lang.code && <Icon name="check" size={20} color={currentTheme.colors.primary} style={{ marginLeft: 12 }} />}
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: 'transparent',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingVertical: 16,
    paddingHorizontal: 32,
    marginVertical: 12,
    minWidth: 200,
    justifyContent: 'center',
  },
  selectedLang: {
    borderWidth: 2,
  },
});