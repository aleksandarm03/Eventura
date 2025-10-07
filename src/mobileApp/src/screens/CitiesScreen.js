import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ScrollView, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import config from '../config';

const { width, height } = Dimensions.get('window');

const cityKeys = [
  'beograd',
  'noviSad',
  'nis',
  'kragujevac',
  'subotica',
  'zrenjanin',
  'pancevo',
  'cacak',
  'kraljevo',
  'noviPazar',
  'other'
];

// Mapiranje ključeva na originalne stringove za backend
const cityKeyToOriginal = {
  'beograd': 'Beograd',
  'noviSad': 'Novi Sad',
  'nis': 'Niš',
  'kragujevac': 'Kragujevac',
  'subotica': 'Subotica',
  'zrenjanin': 'Zrenjanin',
  'pancevo': 'Pančevo',
  'cacak': 'Čačak',
  'kraljevo': 'Kraljevo',
  'noviPazar': 'Novi Pazar',
  'other': 'Drugo'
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

export default function CitiesScreen({ navigation }) {
  const { t } = useTranslation();
  const [selectedCities, setSelectedCities] = useState([]);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customCity, setCustomCity] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleCity = (cityKey) => {
    if (cityKey === 'other') {
      setShowCustomInput(!showCustomInput);
      if (selectedCities.includes('other')) {
        setSelectedCities(prev => prev.filter(c => c !== 'other'));
        setCustomCity('');
      } else {
        setSelectedCities(prev => [...prev, 'other']);
      }
    } else {
      setSelectedCities(prev =>
        prev.includes(cityKey) ? prev.filter(c => c !== cityKey) : [...prev, cityKey]
      );
    }
  };

  const addCustomCity = () => {
    if (customCity.trim() && !selectedCities.includes(customCity.trim())) {
      setSelectedCities(prev => [...prev, customCity.trim()]);
      setCustomCity('');
      setShowCustomInput(false);
    }
  };

  const removeCustomCity = (city) => {
    setSelectedCities(prev => prev.filter(c => c !== city));
  };

  const handleNext = async () => {
    setLoading(true);
    try {
      await AsyncStorage.setItem('selectedCities', JSON.stringify(selectedCities));
      
      const token = await AsyncStorage.getItem('token');
      const email = await AsyncStorage.getItem('email');
      if (token && email) {
        const userId = await getUserIdFromApi(token, email);
        if (userId) {
          // Mapiraj ključeve nazad na originalne stringove za backend
          const originalCities = selectedCities.map(key => 
            cityKeyToOriginal[key] || key
          );
          const requestBody = {
            'preferencijekorisnika.mestodogadjaja': originalCities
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
      navigation.replace('Frequency');
    } catch (error) {
      navigation.replace('Frequency');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
      <View style={{ flex: 1, width: '100%' }}>
        <Text style={styles.title}>{t('citiesScreen.title')}</Text>
        
        <ScrollView contentContainerStyle={{ paddingVertical: 24 }} showsVerticalScrollIndicator={false}>
          {/* Predefinisani gradovi */}
          {cityKeys.map((cityKey, idx) => (
            <TouchableOpacity
              key={cityKey}
              style={[styles.cityBtn, selectedCities.includes(cityKey) && styles.cityBtnSelected]}
              onPress={() => toggleCity(cityKey)}
              activeOpacity={0.8}
            >
              <View style={styles.iconWrap}>
                <Ionicons 
                  name={cityKey === 'other' ? 'add-circle-outline' : 'location'} 
                  size={24} 
                  color={selectedCities.includes(cityKey) ? '#4A90E2' : '#4A90E2'} 
                />
              </View>
              <Text style={[styles.cityText, selectedCities.includes(cityKey) && styles.cityTextSelected]}>
                {t(`citiesScreen.cities.${cityKey}`)}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Custom input za grad */}
          {showCustomInput && (
            <View style={styles.customInputContainer}>
              <TextInput
                style={styles.customInput}
                placeholder={t('citiesScreen.customCityPlaceholder')}
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={customCity}
                onChangeText={setCustomCity}
                onSubmitEditing={addCustomCity}
              />
              <TouchableOpacity 
                style={styles.addCustomBtn}
                onPress={addCustomCity}
                disabled={!customCity.trim()}
              >
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          )}

          {/* Prikaz izabranih custom gradova */}
          {selectedCities.filter(city => city !== 'other' && !cityKeys.includes(city)).map((city, idx) => (
            <View key={`custom-${idx}`} style={styles.customCityItem}>
              <View style={styles.customCityInfo}>
                <View style={styles.iconWrap}>
                  <Ionicons name="location" size={24} color="#4A90E2" />
                </View>
                <Text style={styles.customCityText}>{city}</Text>
              </View>
              <TouchableOpacity 
                style={styles.removeCustomBtn}
                onPress={() => removeCustomCity(city)}
              >
                <Ionicons name="close-circle" size={20} color="#ff6b6b" />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.bottomRow}>
        <TouchableOpacity 
          style={[styles.nextBtn, (selectedCities.length === 0 || loading) && styles.nextBtnDisabled]} 
          onPress={handleNext}
          disabled={selectedCities.length === 0 || loading}
        >
          <Text style={[styles.nextBtnText, (selectedCities.length === 0 || loading) && styles.nextBtnTextDisabled]}>
            {loading ? t('citiesScreen.saving') : t('citiesScreen.next')}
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
  cityBtn: {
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
  cityBtnSelected: {
    backgroundColor: 'rgba(74,144,226,0.13)',
    borderColor: '#4A90E2',
  },
  iconWrap: {
    width: 32,
    alignItems: 'center',
    marginRight: 16,
  },
  cityText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '500',
  },
  cityTextSelected: {
    color: '#4A90E2',
    fontWeight: '700',
  },
  customInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#4A90E2',
  },
  customInput: {
    flex: 1,
    color: '#fff',
    fontSize: 17,
    fontWeight: '500',
  },
  addCustomBtn: {
    backgroundColor: '#4A90E2',
    borderRadius: 20,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  customCityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(74,144,226,0.13)',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#4A90E2',
  },
  customCityInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  customCityText: {
    color: '#4A90E2',
    fontSize: 17,
    fontWeight: '700',
  },
  removeCustomBtn: {
    padding: 4,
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