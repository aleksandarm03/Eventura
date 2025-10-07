import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../services/apiService';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ChangeEmailScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  
  const [newEmail, setNewEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [message, setMessage] = useState('');
  const { t } = useTranslation();

  const handleRequestEmailChange = async () => {
    if (!newEmail.trim()) {
      Alert.alert(t('settings.categories.security.items.change-email-screen.alerts.error'), t('settings.categories.security.items.change-email-screen.alerts.enter-new-email'));
      return;
    }

    // Validacija email formata
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      Alert.alert(t('settings.categories.security.items.change-email-screen.alerts.error'), t('settings.categories.security.items.change-email-screen.alerts.enter-valid-email'));
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      
      // Proveri token pre slanja zahteva
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        throw new Error('Nema tokena za autentifikaciju');
      }
      
      const result = await apiService.requestEmailChange(newEmail.trim());
      setStatus('success');
      setMessage(t('settings.categories.security.items.change-email-screen.alerts.confirmation-sent'));
    } catch (error) {
      console.error('Email change request error:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      setStatus('error');
      
      // Prikaži korisniku razumljivu poruku
      let userMessage = t('settings.categories.security.items.change-email-screen.alerts.confirmation-sent');
      
      if (error.message.includes('email validan/zauzet')) {
        userMessage = t('settings.categories.security.items.change-email-screen.alerts.used-email');
      } else if (error.message.includes('Novi email je obavezan')) {
        userMessage = t('settings.categories.security.items.change-email-screen.alerts.enter-new-email');
      } else if (error.message.includes('Nije moguće pronaći korisnika iz tokena')) {
        userMessage = t('settings.categories.security.items.change-email-screen.alerts.auth-error');
      } else if (error.message.includes('Neuspešan zahtev')) {
        userMessage = t('settings.categories.security.items.change-email-screen.alerts.bad-request-try-later');
      } else if (error.message.includes('Nema tokena za autentifikaciju')) {
        userMessage = t('settings.categories.security.items.change-email-screen.alerts.auth-error');
      } else if (error.message.includes('API Error: 400')) {
        userMessage = t('settings.categories.security.items.change-email-screen.alerts.used-email');
      }
      
      setMessage(userMessage);
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'loading':
        return <ActivityIndicator size="large" color={theme.colors.primary} />;
      case 'success':
        return <Icon name="check-circle" size={48} color="#4CAF50" />;
      case 'error':
        return <Icon name="alert-circle" size={48} color="#F44336" />;
      default:
        return <Icon name="mail" size={48} color={theme.colors.primary} />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'success':
        return '#4CAF50';
      case 'error':
        return '#F44336';
      default:
        return theme.colors.primary;
    }
  };

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={styles.container}
    >
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoidingView}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity 
                onPress={handleBack}
                style={[styles.backButton, { backgroundColor: theme.colors.surface }]}
              >
                <Icon name="arrow-left" size={24} color={theme.colors.text} />
              </TouchableOpacity>
              <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
                {t('settings.categories.security.items.change-email-screen.title')}
              </Text>
              <View style={styles.placeholder} />
            </View>

            {/* Main Content */}
            <View style={[styles.content, { backgroundColor: theme.colors.surface }]}>
              {/* Status Icon */}
              <View style={styles.statusIconContainer}>
                {getStatusIcon()}
              </View>

              {/* Warning Box */}
              <View style={[styles.warningBox, { backgroundColor: '#FFF3CD', borderColor: '#FFEAA7' }]}>
                <View style={styles.warningContent}>
                  <Text style={[styles.warningTitle, { color: '#856404' }]}>
                    ⚠️ {t('settings.categories.security.items.change-email-screen.warning-message-title')}
                  </Text>
                  <Text style={[styles.warningText, { color: '#856404' }]}>
                    {t('settings.categories.security.items.change-email-screen.warning-message-1')}{' '}
                    <Text style={{ fontWeight: 'bold' }}>{t('settings.categories.security.items.change-email-screen.warning-message-2')}</Text>{' '}
                    {t('settings.categories.security.items.change-email-screen.warning-message-3')}.
                  </Text>
                </View>
              </View>

              {/* Email Input */}
              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
                  {t('settings.categories.security.items.change-email-screen.new-email')}:
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { 
                      backgroundColor: theme.colors.background,
                      color: theme.colors.text,
                      borderColor: theme.colors.border
                    }
                  ]}
                  value={newEmail}
                  onChangeText={setNewEmail}
                  placeholder="johndoe@email.com"
                  placeholderTextColor={theme.colors.textTertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={status !== 'loading'}
                />
              </View>

              {/* Action Buttons */}
              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  onPress={handleBack}
                  style={[styles.button, styles.secondaryButton, { backgroundColor: '#6c757d' }]}
                  disabled={status === 'loading'}
                >
                  <Text style={styles.buttonText}>{t('settings.categories.security.items.change-email-screen.back')}</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={handleRequestEmailChange}
                  style={[
                    styles.button, 
                    styles.primaryButton, 
                    { 
                      backgroundColor: status === 'loading' ? '#ccc' : theme.colors.primary 
                    }
                  ]}
                  disabled={status === 'loading'}
                >
                  {status === 'loading' ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text style={styles.buttonText}>{t('settings.categories.security.items.change-email-screen.send')}</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Status Message */}
              {message && (
                <View style={[
                  styles.messageBox,
                  { 
                    backgroundColor: status === 'error' ? '#F8D7DA' : '#D4EDDA',
                    borderColor: status === 'error' ? '#F5C6CB' : '#C3E6CB'
                  }
                ]}>
                  <Text style={[
                    styles.messageText,
                    { color: status === 'error' ? '#721C24' : '#155724' }
                  ]}>
                    {message}
                  </Text>
                </View>
              )}

              {/* Success Instructions */}
              {status === 'success' && (
                <View style={[styles.instructionsBox, { backgroundColor: '#E7F3FF', borderColor: '#B3D9FF' }]}>
                  <Text style={[styles.instructionsTitle, { color: '#004085' }]}>
                    📧 {t('settings.categories.security.items.change-email-screen.whats-next')}?
                  </Text>
                  <View style={styles.instructionsList}>
                    <Text style={[styles.instructionsItem, { color: '#004085' }]}>
                      1. {t('settings.categories.security.items.change-email-screen.1-step-1')} <Text style={{ fontWeight: 'bold' }}>{t('settings.categories.security.items.change-email-screen.1-step-2')}</Text> {t('settings.categories.security.items.change-email-screen.1-step-3')}
                    </Text>
                    <Text style={[styles.instructionsItem, { color: '#004085' }]}>
                      2. {t('settings.categories.security.items.change-email-screen.2-step')}
                    </Text>
                    <Text style={[styles.instructionsItem, { color: '#004085' }]}>
                      3. {t('settings.categories.security.items.change-email-screen.3-step')}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    margin: 20,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  statusIconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  warningBox: {
    flexDirection: 'row',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
  },
  warningIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
  },
  warningText: {
    fontSize: 14,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButton: {
    backgroundColor: '#667eea',
  },
  secondaryButton: {
    backgroundColor: '#6c757d',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  messageBox: {
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  instructionsBox: {
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  instructionsList: {
    gap: 8,
  },
  instructionsItem: {
    fontSize: 14,
    lineHeight: 20,
  },
});

