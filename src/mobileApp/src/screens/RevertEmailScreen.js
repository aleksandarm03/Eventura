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

export default function RevertEmailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { theme } = useTheme();
  
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [hasProcessed, setHasProcessed] = useState(false);

  useEffect(() => {
    const token = route.params?.token;
    const oldEmail = route.params?.oldEmail;
    const userId = route.params?.userId;
    
    if (!token || !oldEmail || !userId) {
      setStatus('error');
      setMessage('Nedostaju potrebni parametri za vraćanje email-a.');
      return;
    }
    
    // Sprečavanje duplih poziva
    if (hasProcessed) {
      return;
    }
    
    setHasProcessed(true);
    
    const revertEmail = async () => {
      try {
        await apiService.revertEmail(token, oldEmail, userId);
        setStatus('success');
        setMessage('Email je uspešno vraćen na staru adresu.');
      } catch (error) {
        setStatus('error');
        setMessage(error.message || 'Greška pri vraćanju email-a.');
      }
    };

    revertEmail();
  }, [route.params, hasProcessed]);

  const handleContinue = () => {
    navigation.navigate('Home');
  };

  const handleLogin = () => {
    navigation.navigate('Login');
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
              {status === 'loading' && 'Vraćanje email adrese'}
              {status === 'success' && 'Email uspešno vraćen!'}
              {status === 'error' && 'Greška pri vraćanju'}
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
                
                <Text style={[styles.continueText, { color: theme.colors.textSecondary }]}>
                  Vaša email adresa je vraćena na prethodnu adresu. Možete nastaviti sa korišćenjem aplikacije.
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
                  Link za vraćanje email-a je nevažeći ili je istekao. 
                  Možete se prijaviti sa trenutnom email adresom ili kontaktirati podršku.
                </Text>
                
                <View style={styles.buttonContainer}>
                  <TouchableOpacity
                    onPress={handleLogin}
                    style={[styles.button, styles.secondaryButton, { backgroundColor: '#667eea' }]}
                  >
                    <Text style={styles.buttonText}>Prijavi se</Text>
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

