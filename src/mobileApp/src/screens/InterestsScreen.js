import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ScrollView, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import config from '../config';

const { width, height } = Dimensions.get('window');

const categoryKeys = [
  { key: 'concert', icon: <Ionicons name="musical-notes" size={24} color="#4A90E2" /> },
  { key: 'festival', icon: <MaterialIcons name="festival" size={24} color="#4A90E2" /> },
  { key: 'sports', icon: <Ionicons name="football" size={24} color="#4A90E2" /> },
  { key: 'educational', icon: <Ionicons name="school" size={24} color="#4A90E2" /> },
  { key: 'business', icon: <FontAwesome5 name="briefcase" size={22} color="#4A90E2" /> },
  { key: 'exhibition', icon: <Ionicons name="color-palette" size={24} color="#4A90E2" /> },
  { key: 'gaming', icon: <FontAwesome5 name="gamepad" size={22} color="#4A90E2" /> },
];

// Mapiranje ključeva na originalne stringove za backend
const categoryKeyToOriginal = {
  'concert': 'Koncert',
  'festival': 'Festival',
  'sports': 'Sportski događaj',
  'educational': 'Edukativni događaj',
  'business': 'Poslovni događaj',
  'exhibition': 'Izložba i umetnički performans',
  'gaming': 'Gejming i e-sport događaj'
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

export default function InterestsScreen({ navigation }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);

  const toggleCategory = (key) => {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleNext = async () => {
    setLoading(true);
    try {
      await AsyncStorage.setItem('interestsDone', '1');
      await AsyncStorage.setItem('selectedInterests', JSON.stringify(selected));
      const token = await AsyncStorage.getItem('token');
      const email = await AsyncStorage.getItem('email');
      
      if (token && email) {
        try {
          const userId = await getUserIdFromApi(token, email);
          
          if (userId) {
            // Mapiraj ključeve nazad na originalne stringove za backend
            const originalInterests = selected.map(key => 
              categoryKeyToOriginal[key] || key
            );
            const requestBody = {
              'preferencijekorisnika.vrstedogadjaja': originalInterests
            };
            
            const response = await fetch(`${config.BASE_URL}/api/user/${userId}`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify(requestBody)
            });
            
            if (!response.ok) {
              const errorText = await response.text();
              console.error('API Error:', errorText);
            }
          }
        } catch (apiError) {
          console.error('API Error details:', apiError);
        }
      }
      navigation.replace('Cities');
    } catch (error) {
      console.error('General error:', error);
      navigation.replace('Cities');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    try {
      await AsyncStorage.setItem('interestsDone', '1');
      await AsyncStorage.setItem('selectedInterests', JSON.stringify([]));
      navigation.replace('Events');
    } catch (error) {
      console.error('Error saving skip state:', error);
      navigation.replace('Events');
    }
  };

  return (
    <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
      <View style={{ flex: 1, width: '100%' }}>
        <Text style={styles.title}>{t('interestsScreen.title')}</Text>
        <ScrollView contentContainerStyle={{ paddingVertical: 24 }} showsVerticalScrollIndicator={false}>
          {categoryKeys.map((cat, idx) => (
            <TouchableOpacity
              key={cat.key}
              style={[styles.categoryBtn, selected.includes(cat.key) && styles.categoryBtnSelected]}
              onPress={() => toggleCategory(cat.key)}
              activeOpacity={0.8}
            >
              <View style={styles.iconWrap}>{cat.icon}</View>
              <Text style={[styles.categoryText, selected.includes(cat.key) && styles.categoryTextSelected]}>{t(`interestsScreen.categories.${cat.key}`)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <View style={styles.bottomRow}>
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
          <Text style={styles.skipBtnText}>{t('interestsScreen.skip')}</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.nextBtn, loading && styles.nextBtnDisabled]} 
          onPress={handleNext}
          disabled={loading}
        >
          <Text style={[styles.nextBtnText, loading && styles.nextBtnTextDisabled]}>
            {loading ? t('interestsScreen.saving') : t('interestsScreen.next')}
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
  categoryBtn: {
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
  categoryBtnSelected: {
    backgroundColor: 'rgba(74,144,226,0.13)',
    borderColor: '#4A90E2',
  },
  iconWrap: {
    width: 32,
    alignItems: 'center',
    marginRight: 16,
  },
  categoryText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '500',
  },
  categoryTextSelected: {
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