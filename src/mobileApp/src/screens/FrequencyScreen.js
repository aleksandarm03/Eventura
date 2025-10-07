import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import config from '../config';

const { width, height } = Dimensions.get('window');

const frequencyKeys = [
  'multipleTimesMonthly',
  'onceMonthly',
  'everyFewMonths',
  'rarely'
];

// Mapiranje ključeva na originalne stringove za backend
const frequencyKeyToOriginal = {
  'multipleTimesMonthly': 'Više puta mesečno',
  'onceMonthly': 'Jednom mesečno',
  'everyFewMonths': 'Svakih par meseci',
  'rarely': 'Retko'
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

export default function FrequencyScreen({ navigation }) {
  const { t } = useTranslation();
  const [selectedFrequency, setSelectedFrequency] = useState('');
  const [loading, setLoading] = useState(false);

  const selectFrequency = (frequency) => {
    setSelectedFrequency(frequency);
  };

  const handleNext = async () => {
    setLoading(true);
    try {
      await AsyncStorage.setItem('selectedFrequency', selectedFrequency);
      
      const token = await AsyncStorage.getItem('token');
      const email = await AsyncStorage.getItem('email');
      if (token && email) {
        const userId = await getUserIdFromApi(token, email);
        if (userId) {
          // Mapiraj ključ nazad na originalni string za backend
          const originalFrequency = frequencyKeyToOriginal[selectedFrequency] || selectedFrequency;
          const requestBody = {
            'preferencijekorisnika.posetadogadjajima': originalFrequency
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
      navigation.replace('Companion');
    } catch (error) {
      navigation.replace('Companion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
      <View style={{ flex: 1, width: '100%' }}>
        <Text style={styles.title}>{t('frequencyScreen.title')}</Text>
        
        <ScrollView contentContainerStyle={{ paddingVertical: 24 }} showsVerticalScrollIndicator={false}>
          {frequencyKeys.map((key, idx) => (
            <TouchableOpacity
              key={key}
              style={[styles.frequencyBtn, selectedFrequency === key && styles.frequencyBtnSelected]}
              onPress={() => selectFrequency(key)}
              activeOpacity={0.8}
            >
              <View style={styles.radioContainer}>
                <View style={[styles.radioButton, selectedFrequency === key && styles.radioButtonSelected]}>
                  {selectedFrequency === key && (
                    <View style={styles.radioButtonInner} />
                  )}
                </View>
              </View>
              <Text style={[styles.frequencyText, selectedFrequency === key && styles.frequencyTextSelected]}>
                {t(`frequencyScreen.options.${key}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.bottomRow}>
        <TouchableOpacity 
          style={[styles.nextBtn, (selectedFrequency === '' || loading) && styles.nextBtnDisabled]} 
          onPress={handleNext}
          disabled={selectedFrequency === '' || loading}
        >
          <Text style={[styles.nextBtnText, (selectedFrequency === '' || loading) && styles.nextBtnTextDisabled]}>
            {loading ? t('frequencyScreen.saving') : t('frequencyScreen.next')}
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
    marginBottom: 32,
    textAlign: 'left',
    width: '100%',
    letterSpacing: 0.2,
  },
  frequencyBtn: {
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
  frequencyBtnSelected: {
    backgroundColor: 'rgba(74,144,226,0.13)',
    borderColor: '#4A90E2',
  },
  radioContainer: {
    width: 32,
    alignItems: 'center',
    marginRight: 16,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#4A90E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonSelected: {
    borderColor: '#4A90E2',
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4A90E2',
  },
  frequencyText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '500',
  },
  frequencyTextSelected: {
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