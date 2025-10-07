import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import userPreferencesService from '../services/userPreferencesService';
import { useTheme } from '../context/ThemeContext';

// Sve vrste događaja iz InterestsScreen
const vrsteDogadjaja = [
  { key: 'concert', icon: 'musical-notes', faIcon: 'microphone' },
  { key: 'festival', icon: 'star' },
  { key: 'sports', icon: 'activity' },
  { key: 'educational', icon: 'book' },
  { key: 'business', icon: 'briefcase' },
  { key: 'exhibition', icon: 'image' },
  { key: 'gaming', icon: 'smartphone' },
];

// Svi gradovi iz CitiesScreen
const gradovi = [
  'Beograd',
  'Novi Sad',
  'Niš',
  'Kragujevac',
  'Subotica',
  'Zrenjanin',
  'Pančevo',
  'Čačak',
  'Kraljevo',
  'Novi Pazar'
];

export default function UserPreferencesScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCustomCityModal, setShowCustomCityModal] = useState(false);
  const [customCity, setCustomCity] = useState('');
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [customPrice, setCustomPrice] = useState('');
  const [preferences, setPreferences] = useState({
    vrsteDogadjaja: [],
    mestoDogadjaja: [],
    posetaDogadjajima: '',
    partnerNaDogadjaju: '',
    maksimalnaCena: ''
  });

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      setLoading(true);
      const userPrefs = await userPreferencesService.getUserPreferences();
      setPreferences(userPrefs);
    } catch (error) {
      console.error('Error loading preferences:', error);
      Alert.alert(t('userPreferences.error.loadError'), t('userPreferences.error.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = async (category, key, value) => {
    try {
      setSaving(true);
      
      const updatedPreferences = {
        ...preferences,
        [category]: value
      };
      
      await userPreferencesService.updateSpecificPreferences(category, key, value);
      setPreferences(updatedPreferences);
    } catch (error) {
      console.error('Error updating preference:', error);
      Alert.alert(t('userPreferences.error.saveError'), t('userPreferences.error.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const addCustomCity = () => {
    if (customCity.trim() && !preferences.mestoDogadjaja.includes(customCity.trim())) {
      const newMesta = [...preferences.mestoDogadjaja, customCity.trim()];
      updatePreference('mestoDogadjaja', null, newMesta);
      setCustomCity('');
      setShowCustomCityModal(false);
    }
  };

  const addCustomPrice = () => {
    if (customPrice.trim()) {
      const price = parseInt(customPrice.trim());
      if (!isNaN(price) && price >= 0) {
        updatePreference('maksimalnacena', null, price);
        setCustomPrice('');
        setShowPriceModal(false);
      }
    }
  };

  const renderCustomCityModal = () => (
    <Modal
      visible={showCustomCityModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowCustomCityModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>{t('userPreferences.modals.addCity.title')}</Text>
                     <TextInput
             style={[styles.modalInput, { color: theme.colors.text }]}
             placeholder={t('userPreferences.modals.addCity.placeholder')}
             placeholderTextColor={theme.colors.textSecondary}
             value={customCity}
             onChangeText={setCustomCity}
             autoFocus={true}
           />
          <View style={styles.modalButtons}>
                         <TouchableOpacity
               style={[styles.modalButton, { backgroundColor: theme.colors.surface }]}
               onPress={() => {
                 setShowCustomCityModal(false);
                 setCustomCity('');
               }}
             >
               <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>{t('userPreferences.modals.addCity.cancel')}</Text>
             </TouchableOpacity>
             <TouchableOpacity
               style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
               onPress={addCustomCity}
             >
               <Text style={[styles.modalButtonText, { color: theme.colors.onPrimary }]}>{t('userPreferences.modals.addCity.add')}</Text>
             </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderCustomPriceModal = () => (
    <Modal
      visible={showPriceModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowPriceModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>{t('userPreferences.modals.addPrice.title')}</Text>
                     <TextInput
             style={[styles.modalInput, { color: theme.colors.text }]}
             placeholder={t('userPreferences.modals.addPrice.placeholder')}
             placeholderTextColor={theme.colors.textSecondary}
             value={customPrice}
             onChangeText={setCustomPrice}
             keyboardType="numeric"
             autoFocus={true}
           />
          <View style={styles.modalButtons}>
                         <TouchableOpacity
               style={[styles.modalButton, { backgroundColor: theme.colors.surface }]}
               onPress={() => {
                 setShowPriceModal(false);
                 setCustomPrice('');
               }}
             >
               <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>{t('userPreferences.modals.addPrice.cancel')}</Text>
             </TouchableOpacity>
             <TouchableOpacity
               style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
               onPress={addCustomPrice}
             >
               <Text style={[styles.modalButtonText, { color: theme.colors.onPrimary }]}>{t('userPreferences.modals.addPrice.save')}</Text>
             </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderVrsteDogadjajaSection = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Icon name="calendar" size={24} color={theme.colors.primary} />
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>{t('userPreferences.sections.eventTypes.title')}</Text>
      </View>
      
      {vrsteDogadjaja.map((vrsta, index) => {
        const label = t(`userPreferences.sections.eventTypes.items.${vrsta.key}`);
        // Poredi sa originalnim stringom iz baze, ne sa prevedenim
        const isIncluded = preferences.vrsteDogadjaja.includes(vrsta.key);
        
        return (
          <View key={index} style={styles.preferenceItem}>
            <View style={styles.preferenceInfo}>
              {vrsta.faIcon ? (
                                 <FontAwesome5 name={vrsta.faIcon} size={20} color={theme.colors.textSecondary} />
               ) : (
                 <Icon name={vrsta.icon} size={20} color={theme.colors.textSecondary} />
               )}
              <Text style={[styles.preferenceText, { color: theme.colors.text }]}>{label}</Text>
            </View>
            <Switch
              value={isIncluded}
              onValueChange={(value) => {
                const newVrste = value 
                  ? [...preferences.vrsteDogadjaja, vrsta.key]
                  : preferences.vrsteDogadjaja.filter(v => v !== vrsta.key);
                updatePreference('vrsteDogadjaja', null, newVrste);
              }}
                           trackColor={{ false: theme.colors.surface, true: theme.colors.primary }}
             thumbColor={isIncluded ? theme.colors.onPrimary : theme.colors.surface}
            />
          </View>
        );
      })}
    </View>
  );

  const renderMestoDogadjajaSection = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Icon name="map-pin" size={24} color={theme.colors.primary} />
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>{t('userPreferences.sections.eventLocations.title')}</Text>
      </View>
      
      {gradovi.map((grad, index) => (
                   <View key={index} style={styles.preferenceItem}>
             <View style={styles.preferenceInfo}>
               <Icon name="map" size={20} color={theme.colors.textSecondary} />
                           <Text style={[styles.preferenceText, { color: theme.colors.text }]}>{grad}</Text>
           </View>
          <Switch
            value={preferences.mestoDogadjaja.includes(grad)}
            onValueChange={(value) => {
              const newMesta = value 
                ? [...preferences.mestoDogadjaja, grad]
                : preferences.mestoDogadjaja.filter(m => m !== grad);
              updatePreference('mestoDogadjaja', null, newMesta);
            }}
                       trackColor={{ false: theme.colors.surface, true: theme.colors.primary }}
           thumbColor={preferences.mestoDogadjaja.includes(grad) ? theme.colors.onPrimary : theme.colors.surface}
          />
        </View>
      ))}
      
      {/* Prikaži custom gradove */}
      {preferences.mestoDogadjaja.filter(grad => !gradovi.includes(grad)).map((customGrad, index) => (
                 <View key={`custom-${index}`} style={styles.preferenceItem}>
           <View style={styles.preferenceInfo}>
             <Icon name="map" size={20} color={theme.colors.textSecondary} />
                           <Text style={[styles.preferenceText, { color: theme.colors.text }]}>{customGrad}</Text>
         </View>
          <Switch
            value={true}
            onValueChange={(value) => {
              const newMesta = preferences.mestoDogadjaja.filter(m => m !== customGrad);
              updatePreference('mestoDogadjaja', null, newMesta);
            }}
                       trackColor={{ false: theme.colors.surface, true: theme.colors.primary }}
           thumbColor={theme.colors.onPrimary}
          />
        </View>
      ))}
      
      {/* "Drugo" uvek na kraju */}
             <View style={styles.preferenceItem}>
         <View style={styles.preferenceInfo}>
           <Icon name="map" size={20} color={theme.colors.textSecondary} />
                         <Text style={[styles.preferenceText, { color: theme.colors.text }]}>{t('userPreferences.sections.eventLocations.other')}</Text>
         </View>
        <Switch
          value={preferences.mestoDogadjaja.includes(t('userPreferences.sections.eventLocations.other'))}
          onValueChange={(value) => {
            if (value) {
              setShowCustomCityModal(true);
                         } else {
               // Ukloni sve custom gradove
               const newMesta = preferences.mestoDogadjaja.filter(m => 
                 gradovi.includes(m)
               );
               updatePreference('mestoDogadjaja', null, newMesta);
             }
          }}
                   trackColor={{ false: theme.colors.surface, true: theme.colors.primary }}
         thumbColor={preferences.mestoDogadjaja.includes(t('userPreferences.sections.eventLocations.other')) ? theme.colors.onPrimary : theme.colors.surface}
        />
      </View>
    </View>
  );

  const renderPosetaDogadjajaSection = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Icon name="clock" size={24} color={theme.colors.primary} />
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>{t('userPreferences.sections.visitFrequency.title')}</Text>
      </View>
      
      <View style={styles.subsection}>
        <Text style={[styles.subsectionTitle, { color: theme.colors.text }]}>{t('userPreferences.sections.visitFrequency.subsectionTitle')}</Text>
        <TouchableOpacity 
          style={styles.optionButton}
          onPress={() => {
            const options = [
              t('userPreferences.sections.visitFrequency.options.never'),
              t('userPreferences.sections.visitFrequency.options.rarely'),
              t('userPreferences.sections.visitFrequency.options.occasionally'),
              t('userPreferences.sections.visitFrequency.options.often'),
              t('userPreferences.sections.visitFrequency.options.everyFewMonths')
            ];
            const currentIndex = options.indexOf(preferences.posetaDogadjajima);
            const nextIndex = (currentIndex + 1) % options.length;
            updatePreference('posetaDogadjajima', null, options[nextIndex]);
          }}
                 >
           <Text style={[styles.optionText, { color: theme.colors.text }]}>
             {preferences.posetaDogadjajima || t('userPreferences.sections.visitFrequency.selectOption')}
           </Text>
           <Icon name="chevron-right" size={16} color={theme.colors.textSecondary} />
         </TouchableOpacity>
      </View>
    </View>
  );

  const renderPartnerNaDogadjajuSection = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Icon name="users" size={24} color={theme.colors.primary} />
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>{t('userPreferences.sections.companions.title')}</Text>
      </View>
      
      <View style={styles.subsection}>
        <Text style={[styles.subsectionTitle, { color: theme.colors.text }]}>{t('userPreferences.sections.companions.subsectionTitle')}</Text>
        <TouchableOpacity 
          style={styles.optionButton}
          onPress={() => {
            const options = [
              t('userPreferences.sections.companions.options.alone'),
              t('userPreferences.sections.companions.options.friends'),
              t('userPreferences.sections.companions.options.family'),
              t('userPreferences.sections.companions.options.partner'),
              t('userPreferences.sections.companions.options.colleagues')
            ];
            const currentIndex = options.indexOf(preferences.partnerNaDogadjaju);
            const nextIndex = (currentIndex + 1) % options.length;
            updatePreference('partnerNaDogadjaju', null, options[nextIndex]);
          }}
                 >
           <Text style={[styles.optionText, { color: theme.colors.text }]}>
             {preferences.partnerNaDogadjaju || t('userPreferences.sections.companions.selectOption')}
           </Text>
           <Icon name="chevron-right" size={16} color={theme.colors.textSecondary} />
         </TouchableOpacity>
      </View>
    </View>
  );

  const renderMaksimalnaCenaSection = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Icon name="dollar-sign" size={24} color={theme.colors.primary} />
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>{t('userPreferences.sections.maxPrice.title')}</Text>
      </View>
      
      <View style={styles.subsection}>
        <Text style={[styles.subsectionTitle, { color: theme.colors.text }]}>{t('userPreferences.sections.maxPrice.subsectionTitle')}</Text>
        <TouchableOpacity 
          style={styles.optionButton}
          onPress={() => {
            setShowPriceModal(true);
          }}
                 >
           <Text style={[styles.optionText, { color: theme.colors.text }]}>
             {preferences.maksimalnaCena || t('userPreferences.sections.maxPrice.clickToEnter')}
           </Text>
           <Icon name="chevron-right" size={16} color={theme.colors.textSecondary} />
         </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <LinearGradient
        colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
          <StatusBar style="light" />
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: theme.colors.text }]}>{t('userPreferences.loading')}</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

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
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>{t('userPreferences.headerTitle')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {renderVrsteDogadjajaSection()}
          {renderMestoDogadjajaSection()}
          {renderPosetaDogadjajaSection()}
          {renderPartnerNaDogadjajuSection()}
          {renderMaksimalnaCenaSection()}
          
          {saving && (
            <View style={styles.savingIndicator}>
                          <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={[styles.savingText, { color: theme.colors.primary }]}>{t('userPreferences.saving')}</Text>
            </View>
          )}
        </ScrollView>
        
        {/* Custom City Modal */}
        {renderCustomCityModal()}
        
        {/* Custom Price Modal */}
        {renderCustomPriceModal()}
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
    paddingTop: 35,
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
  section: {
    marginBottom: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
  },
  subsection: {
    marginTop: 15,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 10,
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  preferenceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  preferenceText: {
    fontSize: 16,
    marginLeft: 15,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  optionText: {
    fontSize: 14,
    marginRight: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    marginTop: 10,
  },
  savingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  savingText: {
    fontSize: 14,
    marginLeft: 8,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 300,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    marginHorizontal: 5,
  },
  modalButtonCancel: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  modalButtonConfirm: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  modalButtonText: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
});