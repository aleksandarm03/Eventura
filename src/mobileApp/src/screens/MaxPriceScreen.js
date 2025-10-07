import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, TextInput, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import config from '../config';

const { width, height } = Dimensions.get('window');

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

export default function MaxPriceScreen({ navigation }) {
  const { t } = useTranslation();
  const [maxPrice, setMaxPrice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleNext = async () => {
    setLoading(true);
    try {
      await AsyncStorage.setItem('maxPriceDone', '1');
      await AsyncStorage.setItem('maxPrice', maxPrice);
      
      const token = await AsyncStorage.getItem('token');
      const email = await AsyncStorage.getItem('email');
      
      if (token && email) {
        const userId = await getUserIdFromApi(token, email);
        
        if (userId) {
          const requestBody = {
            'preferencijekorisnika.maksimalnacena': maxPrice ? parseInt(maxPrice) : 0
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
      
      navigation.replace('Events');
    } catch (error) {
      navigation.replace('Events');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    try {
      // Preskoči pitanja
    } catch (error) {
      console.error('Error skipping:', error);
    }
    navigation.replace('Events');
  };

  return (
    <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
      <View style={{ flex: 1, width: '100%' }}>
        <Text style={styles.title}>{t('maxPriceScreen.title')}</Text>
        <Text style={styles.subtitle}>
          {t('maxPriceScreen.subtitle')}
        </Text>
        
        <View style={styles.priceSection}>
          <View style={styles.priceInputContainer}>
            <TextInput
              style={styles.priceInput}
              value={maxPrice}
              onChangeText={setMaxPrice}
              placeholder={t('maxPriceScreen.placeholder')}
              placeholderTextColor="#999"
              keyboardType="numeric"
              maxLength={8}
            />
            <Text style={styles.priceCurrency}>{t('maxPriceScreen.currency')}</Text>
          </View>
          <Text style={styles.priceHint}>
            {t('maxPriceScreen.hint')}
          </Text>
        </View>
      </View>
      
      <View style={styles.bottomRow}>
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
          <Text style={styles.skipBtnText}>{t('maxPriceScreen.skip')}</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.nextBtn, loading && styles.nextBtnDisabled]} 
          onPress={handleNext}
          disabled={loading}
        >
          <Text style={[styles.nextBtnText, loading && styles.nextBtnTextDisabled]}>
            {loading ? t('maxPriceScreen.saving') : t('maxPriceScreen.finish')}
          </Text>
        </TouchableOpacity>
      </View>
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
    marginBottom: 16,
    textAlign: 'left',
    width: '100%',
    letterSpacing: 0.2,
  },
  subtitle: {
    color: '#ccc',
    fontSize: 16,
    marginBottom: 32,
    textAlign: 'left',
    width: '100%',
    lineHeight: 24,
  },
  priceSection: {
    marginTop: 20,
    marginBottom: 20,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(74,144,226,0.18)',
  },
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
  },
  priceInput: {
    flex: 1,
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
  },
  priceCurrency: {
    color: '#4A90E2',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  priceHint: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
  },
  nextBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginLeft: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  nextBtnText: {
    color: '#222',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  bottomRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 8,
    marginBottom: 8,
    gap: 8,
  },
  skipBtn: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#fff',
    marginRight: 8,
  },
  skipBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  nextBtnDisabled: {
    opacity: 0.7,
  },
  nextBtnTextDisabled: {
    color: '#999',
  },
}); 