import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const { theme, themeMode } = useTheme();

  // --- JEZIK ---
  const [language, setLanguage] = React.useState(i18n.language);
  const [showLangDropdown, setShowLangDropdown] = React.useState(false);
  const languages = [
    { code: 'srpski', label: 'Srpski', flag: require('../../assets/srb.webp') },
    { code: 'engleski', label: 'English', flag: require('../../assets/us.jpg') },
  ];

  React.useEffect(() => {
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
    setShowLangDropdown(false);
  };

  // --- MODIFIKUJ settingsCategories da stavka 'Jezik' otvara dropdown ---
  const settingsCategories = [
    {
      title: t('settings.categories.user.title'),
      icon: "user",
      items: [
        { icon: "settings", text: t('settings.categories.user.items.userPreferences'), onPress: () => navigation.navigate("UserPreferences") },
        { icon: "globe", text: t('settings.categories.user.items.language'), onPress: () => navigation.navigate("LanguageScreen") },
        { 
          icon: "moon", 
          text: t('settings.categories.user.items.theme'), 
          subtitle: themeMode === 'light' ? t('settings.theme.light') : t('settings.theme.dark'),
          onPress: () => navigation.navigate("ThemeSettings") 
        },
      ]
    },
    {
      title: t('settings.categories.security.title'),
      icon: "shield",
      items: [
        { icon: "mail", text: t('settings.categories.security.items.change-email'), onPress: () => navigation.navigate("ChangeEmail") },
        { icon: "lock", text: t('settings.categories.security.items.deactivateAccount'), onPress: () => navigation.navigate("DeactivateAccountScreen") },
      ]
    },
    {
      title: t('settings.categories.app.title'),
      icon: "smartphone",
      items: [
        { icon: "info", text: t('settings.categories.app.items.aboutApp'), onPress: () => navigation.navigate("AboutAppScreen") },
        { icon: "help-circle", text: t('settings.categories.app.items.help'), onPress: () => navigation.navigate("Help") },
        { icon: "shield", text: t('settings.categories.app.items.privacyPolicy'), onPress: () => navigation.navigate("PrivacyPolicyScreen") },
      ]
    }
  ];

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <StatusBar style="light" />
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backButton}
          >
            <Icon name="arrow-left" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>{t('settings.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Logo Section */}
        <View style={styles.logoSection}>
          <Image
            source={require('../../assets/eventura1.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={[styles.logoText, { color: theme.colors.text }]}>Eventura</Text>
        </View>

        {/* Settings Content */}
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {settingsCategories.map((category, categoryIndex) => (
            <View key={categoryIndex} style={styles.category}>
              <View style={styles.categoryHeader}>
                <Icon name={category.icon} size={20} color={theme.colors.primary} />
                <Text style={[styles.categoryTitle, { color: theme.colors.text }]}>{category.title}</Text>
              </View>
              
              <View style={styles.menuItems}>
                {category.items.map((item, itemIndex) => (
                  <TouchableOpacity
                    key={itemIndex}
                    style={[styles.menuItem, { 
                      backgroundColor: theme.colors.overlay, 
                      borderColor: theme.colors.border 
                    }]}
                    onPress={item.onPress}
                  >
                    <View style={styles.menuItemLeft}>
                      <Icon name={item.icon} size={20} color={theme.colors.textSecondary} />
                      <Text style={[styles.menuItemText, { color: theme.colors.text }]}>{item.text}</Text>
                      {item.subtitle && (
                        <Text style={[styles.menuItemSubtitle, { color: theme.colors.textSecondary }]}> 
                          {item.subtitle}
                        </Text>
                      )}
                    </View>
                    <Icon name="chevron-right" size={20} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
      </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
    paddingTop: 30,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    paddingTop: 30,
  },
  headerSpacer: {
    width: 40,
  },
  logoSection: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  logo: {
    width: 60,
    height: 60,
    marginBottom: 10,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  category: {
    marginBottom: 30,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
  },
  menuItems: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemText: {
    fontSize: 16,
    marginLeft: 12,
  },
  menuItemSubtitle: {
    fontSize: 12,
    marginLeft: 12,
    marginTop: 2,
  },
});