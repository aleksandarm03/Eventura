import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import config from '../config';
import ThankYouModal from './ThankYouModal';

const { width, height } = Dimensions.get('window');

const companionKeys = [
  { key: 'alone', icon: <Ionicons name="person" size={24} color="#4A90E2" /> },
  { key: 'withPartner', icon: <Ionicons name="people" size={24} color="#4A90E2" /> },
  { key: 'withFriends', icon: <Ionicons name="people-circle" size={24} color="#4A90E2" /> },
  { key: 'withFamily', icon: <Ionicons name="home" size={24} color="#4A90E2" /> }
];

// Mapiranje ključeva na originalne stringove za backend
const companionKeyToOriginal = {
  'alone': 'Sam/a',
  'withPartner': 'Sa partnerom/partnerkom',
  'withFriends': 'S prijateljima',
  'withFamily': 'S porodicom'
};

// Helper za dobijanje userId iz baze
async function getUserIdFromApi(token, email) {
  try {
    // Proveri da li je korisnik u guest modu
    const guestMode = await AsyncStorage.getItem('guestMode');
    if (guestMode === 'true') {
      return null;
    }

    const res = await fetch(`${config.BASE_URL}/api/user/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) {
      return null;
    }
    const user = await res.json();
    return user ? user.id : null;
  } catch (error) {
    return null;
  }
}

export default function CompanionScreen({ navigation }) {
  const { t } = useTranslation();
  const [selectedCompanion, setSelectedCompanion] = useState('');
  const [loading, setLoading] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);

  const selectCompanion = (key) => {
    setSelectedCompanion(key);
  };

  const handleNext = async () => {
    setLoading(true);
    try {
      await AsyncStorage.setItem('selectedCompanion', selectedCompanion);
      const token = await AsyncStorage.getItem('token');
      const email = await AsyncStorage.getItem('email');
      if (token && email) {
        const userId = await getUserIdFromApi(token, email);
        if (userId) {
          // Mapiraj ključ nazad na originalni string za backend
          const originalCompanion = companionKeyToOriginal[selectedCompanion] || selectedCompanion;
          const requestBody = {
            'preferencijekorisnika.partnernadogadjaju': originalCompanion
          };
          const response = await fetch(`${config.BASE_URL}/api/user/${userId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(requestBody)
          });
        }
      }
      
      // Označi da je korisnik završio pitanja
      await AsyncStorage.setItem('preferencesCompleted', 'true');
      
      // Prikaži modal zahvalnice
      setShowThankYouModal(true);
    } catch (error) {
      setShowThankYouModal(true);
    } finally {
      setLoading(false);
    }
  };

  const handleModalClose = () => {
    setShowThankYouModal(false);
          navigation.replace('MaxPrice');
  };

  return (
    <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
      <View style={{ flex: 1, width: '100%' }}>
        <Text style={styles.title}>{t('companionScreen.title')}</Text>
        
        <ScrollView contentContainerStyle={{ paddingVertical: 24 }} showsVerticalScrollIndicator={false}>
          {companionKeys.map((option, idx) => (
            <TouchableOpacity
              key={option.key}
              style={[styles.companionBtn, selectedCompanion === option.key && styles.companionBtnSelected]}
              onPress={() => selectCompanion(option.key)}
              activeOpacity={0.8}
            >
              <View style={styles.iconWrap}>
                {option.icon}
              </View>
              <Text style={[styles.companionText, selectedCompanion === option.key && styles.companionTextSelected]}>
                {t(`companionScreen.options.${option.key}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.bottomRow}>
        <TouchableOpacity 
          style={[styles.nextBtn, (selectedCompanion === '' || loading) && styles.nextBtnDisabled]} 
          onPress={handleNext}
          disabled={selectedCompanion === '' || loading}
        >
          <Text style={[styles.nextBtnText, (selectedCompanion === '' || loading) && styles.nextBtnTextDisabled]}>
            {loading ? t('companionScreen.saving') : t('companionScreen.next')}
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Thank You Modal */}
      <ThankYouModal 
        visible={showThankYouModal} 
        onClose={handleModalClose}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 32,
    textAlign: 'left',
    width: '100%',
    letterSpacing: 0.2,
  },
  companionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(74,144,226,0.18)',
  },
  companionBtnSelected: {
    backgroundColor: 'rgba(74,144,226,0.13)',
    borderColor: '#4A90E2',
  },
  iconWrap: {
    width: 32,
    alignItems: 'center',
    marginRight: 16,
  },
  companionText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '500',
  },
  companionTextSelected: {
    color: '#4A90E2',
    fontWeight: '700',
  },
  nextBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  nextBtnDisabled: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  nextBtnText: {
    color: '#222',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  nextBtnTextDisabled: {
    color: 'rgba(34,34,34,0.5)',
  },
  bottomRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 8,
    marginBottom: 8,
  },
}); 