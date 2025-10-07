import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';

export default function ThemeSettingsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { theme, themeMode, setTheme } = useTheme();

  const themeOptions = [
    {
      id: 'light',
      title: t('themeSettings.options.light.title'),
      subtitle: t('themeSettings.options.light.subtitle'),
      icon: 'sun',
      isSelected: themeMode === 'light',
    },
    {
      id: 'dark',
      title: t('themeSettings.options.dark.title'),
      subtitle: t('themeSettings.options.dark.subtitle'),
      icon: 'moon',
      isSelected: themeMode === 'dark',
    },
  ];

  const handleThemeSelect = async (themeId) => {
    await setTheme(themeId);
  };

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <StatusBar style="light" />
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>{t('themeSettings.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{t('themeSettings.sectionTitle')}</Text>
            <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
              {t('themeSettings.sectionSubtitle')}
            </Text>
          </View>

          <View style={styles.themeOptions}>
            {themeOptions.map((option, index) => (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.themeOption,
                  {
                    backgroundColor: theme.colors.overlay,
                    borderColor: option.isSelected ? theme.colors.primary : theme.colors.border,
                    borderWidth: option.isSelected ? 2 : 1,
                  }
                ]}
                onPress={() => handleThemeSelect(option.id)}
              >
                <View style={styles.themeOptionLeft}>
                  <View style={[
                    styles.iconContainer, 
                    { backgroundColor: option.isSelected ? theme.colors.primary : theme.colors.surface }
                  ]}>
                    <Icon 
                      name={option.icon} 
                      size={24} 
                      color={option.isSelected ? theme.colors.onPrimary : theme.colors.textSecondary} 
                    />
                  </View>
                  <View style={styles.themeOptionText}>
                    <Text style={[styles.themeOptionTitle, { color: theme.colors.text }]}>
                      {option.title}
                    </Text>
                    <Text style={[styles.themeOptionSubtitle, { color: theme.colors.textSecondary }]}>
                      {option.subtitle}
                    </Text>
                  </View>
                </View>
                {option.isSelected && (
                  <View style={[styles.checkmark, { backgroundColor: theme.colors.primary }]}>
                    <Icon name="check" size={16} color={theme.colors.onPrimary} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>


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
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  themeOptions: {
    marginBottom: 30,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  themeOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  themeOptionText: {
    flex: 1,
  },
  themeOptionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  themeOptionSubtitle: {
    fontSize: 14,
    lineHeight: 18,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

}); 