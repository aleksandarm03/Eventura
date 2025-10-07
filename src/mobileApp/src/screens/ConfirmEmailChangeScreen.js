import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../services/apiService';

export default function ConfirmEmailChangeScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { theme } = useTheme();
  
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [hasProcessed, setHasProcessed] = useState(false);

  useEffect(() => {
    const token = route.params?.token;
    if (!token) {
      setStatus('error');
      setMessage('Token za potvrdu promene email-a nije pronađen.');
      return;
    }
    
    // Sprečavanje duplih poziva
    if (hasProcessed) {
      return;
    }
    
    setHasProcessed(true);
    
    const confirmEmailChange = async () => {
      try {
        await apiService.confirmEmailChange(token);
        setStatus('success');
        setMessage('Email je uspešno promenjen! Poslali smo vam upozorenje na vašu staru email adresu.');
      } catch (error) {
        setStatus('error');
        setMessage(error.message || 'Greška pri potvrdi promene email-a.');
      }
    };

    confirmEmailChange();
  }, [route.params?.token, hasProcessed]);

  const handleContinue = () => {
    navigation.navigate('Home');
  };

  const handleTryAgain = () => {
    navigation.navigate('ChangeEmail');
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

  return (
    <LinearGradient
      colors={theme.gradientColors}
      style={styles.container}
    >
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Content */}
          <View style={[styles.content, { backgroundColor: theme.colors.surface }]}>
            {/* Status Icon */}
            <View style={styles.statusIconContainer}>
              {getStatusIcon()}
            </View>

            {/* Status Title */}
            <Text style={[styles.statusTitle, { color: theme.colors.text }]}>
              {status === 'loading' && 'Potvrđivanje promene email-a'}
              {status === 'success' && 'Email uspešno promenjen!'}
              {status === 'error' && 'Greška pri potvrdi'}
            </Text>

            {/* Loading State */}
            {status === 'loading' && (
              <View style={styles.loadingContainer}>
                <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                  Molimo sačekajte...
                </Text>
              </View>
            )}

            {/* Success State */}
            {status === 'success' && (
              <>
                <View style={[styles.messageBox, { backgroundColor: '#D4EDDA', borderColor: '#C3E6CB' }]}>
                  <Text style={[styles.messageText, { color: '#155724' }]}>
                    {message}
                  </Text>
                </View>
                
                <View style={[styles.notificationBox, { backgroundColor: '#FFF3CD', borderColor: '#FFEAA7' }]}>
                  <Icon name="bell" size={20} color="#856404" style={styles.notificationIcon} />
                  <View style={styles.notificationContent}>
                    <Text style={[styles.notificationTitle, { color: '#856404' }]}>
                      🔔 Važno obaveštenje
                    </Text>
                    <Text style={[styles.notificationText, { color: '#856404' }]}>
                      Poslali smo vam upozorenje na vašu <Text style={{ fontWeight: 'bold' }}>staru email adresu</Text> sa linkom za vraćanje. 
                      Ako niste vi inicirali ovu promenu, kliknite na link u email-u da vratite na staru adresu.
                    </Text>
                  </View>
                </View>
                
                <Text style={[styles.continueText, { color: theme.colors.textSecondary }]}>
                  Možete nastaviti sa korišćenjem aplikacije sa vašom novom email adresom.
                </Text>
                
                <TouchableOpacity
                  onPress={handleContinue}
                  style={[styles.button, { backgroundColor: theme.colors.primary }]}
                >
                  <Text style={styles.buttonText}>Nastavi na početnu</Text>
                </TouchableOpacity>
              </>
            )}

            {/* Error State */}
            {status === 'error' && (
              <>
                <View style={[styles.messageBox, { backgroundColor: '#F8D7DA', borderColor: '#F5C6CB' }]}>
                  <Text style={[styles.messageText, { color: '#721C24' }]}>
                    {message}
                  </Text>
                </View>
                
                <Text style={[styles.errorText, { color: theme.colors.textSecondary }]}>
                  Link za potvrdu promene email-a je nevažeći ili je istekao. 
                  Možete pokušati ponovo sa novim zahtevom za promenu email-a.
                </Text>
                
                <View style={styles.buttonContainer}>
                  <TouchableOpacity
                    onPress={handleTryAgain}
                    style={[styles.button, styles.secondaryButton, { backgroundColor: '#667eea' }]}
                  >
                    <Text style={styles.buttonText}>Promeni email</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    onPress={handleContinue}
                    style={[styles.button, styles.secondaryButton, { backgroundColor: '#6c757d' }]}
                  >
                    <Text style={styles.buttonText}>Početna</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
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
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIconContainer: {
    marginBottom: 20,
  },
  statusTitle: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    marginTop: 10,
  },
  messageBox: {
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
    width: '100%',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  notificationBox: {
    flexDirection: 'row',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
    width: '100%',
  },
  notificationIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
  },
  notificationText: {
    fontSize: 14,
    lineHeight: 20,
  },
  continueText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    minWidth: 200,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  secondaryButton: {
    flex: 1,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

