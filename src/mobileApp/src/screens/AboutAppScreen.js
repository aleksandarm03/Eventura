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
import { useTheme } from '../context/ThemeContext';
import * as Clipboard from 'expo-clipboard';
import { Alert } from 'react-native';

export default function AboutAppScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { theme: currentTheme } = useTheme();

  const copyEmail = async (email, name) => {
    try {
      await Clipboard.setStringAsync(email);
      Alert.alert(t('aboutApp.copied'), `${t('aboutApp.copied-2')} ${name} ${t('aboutApp.copied-3')}.`);
    } catch (error) {
      Alert.alert(t('aboutApp.copy-error'), t('aboutApp.copy-error-2'));
    }
  };

  const teamMembers = [
    { name: "Đorđe Veljović", email: "djordjeveljovic13@gmail.com", image: require('../../assets/djordje.png') },
    { name: "Aleksandar Vasiljević", email: "aleksandarvasiljevicraca@gmail.com", image: require('../../assets/vasiljevica.webp') },
    { name: "Ana Vukajlović", email: "anavukajlovic288@gmail.com", image: require('../../assets/vukajlovica.webp') },
    { name: "Aleksandar Mladenović", email: "accam003@gmail.com", image: require('../../assets/mladenovica.webp') },
    { name: "Martin Simić", email: "simicm028@gmail.com", image: require('../../assets/simicm.webp') },
    { name: "Vladimir Dumanović", email: "dumanovicvladimir@gmail.com", image: require('../../assets/dumanovicv.webp') },
  ];

  const renderRoleCard = (title, items) => (
    <View style={[styles.roleCard, { backgroundColor: currentTheme.colors.overlay, borderColor: currentTheme.colors.border }]}>
      <Text style={[styles.roleCardTitle, { color: currentTheme.colors.text }]}>{title}</Text>
      {items.map((item, index) => (
        <View key={index} style={styles.roleItem}>
          <Icon name="check" size={16} color={currentTheme.colors.primary} />
          <Text style={[styles.roleItemText, { color: currentTheme.colors.textSecondary }]}>{item}</Text>
        </View>
      ))}
    </View>
  );

  const renderFeatureCard = (title, items) => (
    <View style={[styles.featureCard, { backgroundColor: currentTheme.colors.overlay, borderColor: currentTheme.colors.border }]}>
      <Text style={[styles.featureCardTitle, { color: currentTheme.colors.text }]}>{title}</Text>
      {items.map((item, index) => (
        <View key={index} style={styles.featureItem}>
          <Icon name="star" size={16} color={currentTheme.colors.primary} />
          <Text style={[styles.featureItemText, { color: currentTheme.colors.textSecondary }]}>{item}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <LinearGradient
      colors={[currentTheme.colors.gradientStart, currentTheme.colors.gradientMiddle, currentTheme.colors.gradientEnd]}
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
            <Icon name="arrow-left" size={24} color={currentTheme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: currentTheme.colors.text }]}>{t('aboutApp.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Hero Section */}
          <View style={styles.heroSection}>
            <Image
              source={require('../../assets/eventura1.png')}
              style={styles.heroLogo}
              resizeMode="contain"
            />
            <Text style={[styles.heroTitle, { color: currentTheme.colors.text }]}>{t('aboutApp.whatIs.title')}</Text>
            <Text style={[styles.heroDescription, { color: currentTheme.colors.textSecondary }]}>{t('aboutApp.whatIs.description')}</Text>
          </View>

          {/* Roles Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('aboutApp.roles.title')}</Text>
            <View style={styles.rolesContainer}>
              {renderRoleCard(
                t('aboutApp.roles.organizers.title'),
                t('aboutApp.roles.organizers.items', { returnObjects: true })
              )}
              {renderRoleCard(
                t('aboutApp.roles.suppliers.title'),
                t('aboutApp.roles.suppliers.items', { returnObjects: true })
              )}
              {renderRoleCard(
                t('aboutApp.roles.attendees.title'),
                t('aboutApp.roles.attendees.items', { returnObjects: true })
              )}
            </View>
          </View>

          {/* Features Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('aboutApp.features.title')}</Text>
            <View style={styles.featuresContainer}>
              {renderFeatureCard(
                t('aboutApp.features.mobile.title'),
                t('aboutApp.features.mobile.items', { returnObjects: true })
              )}
              {renderFeatureCard(
                t('aboutApp.features.web.title'),
                t('aboutApp.features.web.items', { returnObjects: true })
              )}
            </View>
          </View>

          {/* Mission Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('aboutApp.mission.title')}</Text>
            <Text style={[styles.sectionDescription, { color: currentTheme.colors.textSecondary }]}>{t('aboutApp.mission.description')}</Text>
          </View>

                    {/* Team Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>{t('aboutApp.team.title')}</Text>
            <Text style={[styles.sectionDescription, { color: currentTheme.colors.textSecondary }]}>{t('aboutApp.team.description')}</Text>
            
            <View style={styles.teamGrid}>
              {teamMembers.map((member, index) => (
                <View key={index} style={styles.teamMember}>
                  <Image 
                    source={member.image} 
                    style={styles.memberAvatar}
                    resizeMode="cover"
                  />
                  <Text style={[styles.memberName, { color: currentTheme.colors.text }]}>{member.name}</Text>
                                     <View style={styles.emailContainer}>
                     <Text 
                       style={[styles.memberEmail, { color: currentTheme.colors.textSecondary }]}
                       numberOfLines={1}
                       ellipsizeMode="tail"
                     >
                       {member.email}
                     </Text>
                     <TouchableOpacity 
                       onPress={() => copyEmail(member.email, member.name)}
                       style={styles.copyButton}
                     >
                       <Icon name="copy" size={14} color={currentTheme.colors.primary} />
                     </TouchableOpacity>
                   </View>
                </View>
              ))}
            </View>
          </View>

          {/* Version Section */}
          <View style={styles.versionSection}>
            <Text style={[styles.versionText, { color: currentTheme.colors.textSecondary }]}>{t('aboutApp.version')}</Text>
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 30,
    marginBottom: 20,
  },
  heroLogo: {
    width: 80,
    height: 80,
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
  },
  heroDescription: {
    fontSize: 16,
    textAlign: 'justify',
    lineHeight: 24,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  sectionDescription: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'justify',
  },
  rolesContainer: {
    gap: 15,
  },
  roleCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#4a90e2',
  },
  roleCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  roleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  roleItemText: {
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
    textAlign: 'left',
  },
  featuresContainer: {
    gap: 15,
  },
  featureCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#4a90e2',
  },
  featureCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureItemText: {
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
    textAlign: 'left',
  },
  teamGrid: {
    marginTop: 20,
  },
  teamMember: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
    minHeight: 120,
  },
  memberAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'rgba(74, 144, 226, 0.3)',
  },
  memberName: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  memberEmail: {
    fontSize: 10,
    textAlign: 'center',
    flex: 1,
    marginRight: 5,
  },
  emailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 10,
    marginTop: 5,
  },
  copyButton: {
    marginLeft: 8,
    padding: 4,
  },
  versionSection: {
    alignItems: 'center',
    paddingVertical: 30,
    marginTop: 40,
    marginBottom: 40,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  versionText: {
    fontSize: 14,
  },
}); 