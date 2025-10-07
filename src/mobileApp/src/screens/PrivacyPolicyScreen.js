import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import * as Clipboard from 'expo-clipboard';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function PrivacyPolicyScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { theme: currentTheme } = useTheme();

  const handleCopy = async (value, label) => {
    await Clipboard.setStringAsync(value);
    Alert.alert(t('privacyPolicy.copyAlert.title'), `${label} ${t('privacyPolicy.copyAlert.message')}`);
  };

  return (
    <LinearGradient colors={[currentTheme.colors.gradientStart, currentTheme.colors.gradientMiddle, currentTheme.colors.gradientEnd]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={[styles.header, {paddingTop: 50}]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={currentTheme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.title')}</Text>
          <View style={{ width: 24 }} />
        </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: currentTheme.colors.text }]}>{t('privacyPolicy.companyName')}</Text>
        <Text style={[styles.date, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.lastUpdated')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.introduction')}</Text>

        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.sections.dataCollection.title')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.dataCollection.description')}</Text>
        {t('privacyPolicy.sections.dataCollection.items', { returnObjects: true }).map((item, index) => (
          <Text key={index} style={[styles.bullet, { color: currentTheme.colors.textSecondary }]}>• {item}</Text>
        ))}

        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.sections.collectionMethod.title')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.collectionMethod.description')}</Text>
        {t('privacyPolicy.sections.collectionMethod.items', { returnObjects: true }).map((item, index) => (
          <Text key={index} style={[styles.bullet, { color: currentTheme.colors.textSecondary }]}>• {item}</Text>
        ))}

        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.sections.dataUsage.title')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.dataUsage.description')}</Text>
        {t('privacyPolicy.sections.dataUsage.items', { returnObjects: true }).map((item, index) => (
          <Text key={index} style={[styles.bullet, { color: currentTheme.colors.textSecondary }]}>• {item}</Text>
        ))}

        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.sections.dataSharing.title')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.dataSharing.description')}</Text>
        {t('privacyPolicy.sections.dataSharing.items', { returnObjects: true }).map((item, index) => (
          <Text key={index} style={[styles.bullet, { color: currentTheme.colors.textSecondary }]}>• {item}</Text>
        ))}

        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.sections.dataSecurity.title')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.dataSecurity.content')}</Text>

        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.sections.userRights.title')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.userRights.description')}</Text>
        {t('privacyPolicy.sections.userRights.items', { returnObjects: true }).map((item, index) => (
          <Text key={index} style={[styles.bullet, { color: currentTheme.colors.textSecondary }]}>• {item}</Text>
        ))}
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.userRights.contactInfo')} <Text style={[styles.bold, { color: currentTheme.colors.text }]}>{t('privacyPolicy.contactInfo.email')}</Text></Text>

        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.sections.policyChanges.title')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.policyChanges.content')}</Text>

        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('privacyPolicy.sections.contact.title')}</Text>
        <Text style={[styles.paragraph, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.contact.description')}</Text>
        <View style={styles.contactRow}>
          <Icon name="mail" size={16} color={currentTheme.colors.primary} style={styles.contactIcon} />
          <Text style={[styles.contact, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.contact.email')} <Text style={[styles.bold, { color: currentTheme.colors.text }]}>{t('privacyPolicy.contactInfo.email')}</Text></Text>
          <TouchableOpacity onPress={() => handleCopy(t('privacyPolicy.contactInfo.email'), 'Email')} style={styles.copyIcon}>
            <Icon name="copy" size={18} color={currentTheme.colors.primary} />
          </TouchableOpacity>
        </View>
        <View style={styles.contactRow}>
          <Icon name="map-pin" size={16} color={currentTheme.colors.primary} style={styles.contactIcon} />
          <Text style={[styles.contact, { color: currentTheme.colors.textSecondary }]}>{t('privacyPolicy.sections.contact.address')} <Text style={[styles.bold, { color: currentTheme.colors.text }]}>{t('privacyPolicy.contactInfo.address')}</Text></Text>
          <TouchableOpacity onPress={() => handleCopy(t('privacyPolicy.contactInfo.address'), 'Adresa')} style={styles.copyIcon}>
            <Icon name="copy" size={18} color={currentTheme.colors.primary} />
          </TouchableOpacity>
        </View>
        <View style={{marginBottom: 40}} />
      </ScrollView>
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
    paddingTop: 0,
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
  content: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    padding: 24,
  },
  text: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 18,
    marginBottom: 6,
  },
  paragraph: {
    fontSize: 15,
    marginBottom: 8,
    lineHeight: 22,
    textAlign: 'justify',
  },
  bullet: {
    fontSize: 15,
    marginLeft: 12,
    marginBottom: 2,
    textAlign: 'justify',
  },
  contact: {
    fontSize: 15,
    marginLeft: 12,
    marginBottom: 2,
    marginTop: 2,
    textAlign: 'justify',
  },
  bold: {
    fontWeight: 'bold',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    marginTop: 2,
  },
  copyIcon: {
    marginLeft: 8,
    padding: 4,
  },
  contactIcon: {
    marginRight: 8,
  },
});