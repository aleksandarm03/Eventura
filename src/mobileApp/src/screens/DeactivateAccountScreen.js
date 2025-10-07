import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useUser } from '../context/UserContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import config from '../config';

export default function DeactivateAccountScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { userData, clearUserData } = useUser();
  const [loading, setLoading] = useState(false);

  const handleRequestDeactivation = async () => {
    Alert.alert(
      t('deactivateAccount.confirmTitle'),
      t('deactivateAccount.confirmMessage'),
      [
        {
          text: t('common.cancel'),
          style: 'cancel',
        },
        {
          text: t('deactivateAccount.requestDeactivation'),
          style: 'destructive',
          onPress: async () => {
            await requestDeactivation();
          },
        },
      ]
    );
  };

  const requestDeactivation = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert(t('common.error'), t('deactivateAccount.noToken'));
        return;
      }

      const response = await fetch(`${config.BASE_URL}/api/user/request-deactivation`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        Alert.alert(
          t('deactivateAccount.successTitle'),
          t('deactivateAccount.successMessage'),
          [
            {
              text: t('common.ok'),
              onPress: () => {
                // Odjavi korisnika nakon uspešnog slanja zahteva
                handleLogout();
              },
            },
          ]
        );
      } else {
        const errorData = await response.json();
        Alert.alert(t('common.error'), errorData.message || t('deactivateAccount.errorMessage'));
      }
    } catch (error) {
      console.error('Deactivation request error:', error);
      Alert.alert(t('common.error'), t('deactivateAccount.errorMessage'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('token');
      clearUserData();
      navigation.navigate('Login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <StatusBar style="light" />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            {t('deactivateAccount.title')}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Warning Section */}
          <View style={[styles.warningSection, { backgroundColor: theme.colors.overlay }]}>
            <Icon name="alert-triangle" size={48} color="#e74c3c" />
            <Text style={[styles.warningTitle, { color: theme.colors.text }]}>
              {t('deactivateAccount.warningTitle')}
            </Text>
            <Text style={[styles.warningText, { color: theme.colors.textSecondary }]}>
              {t('deactivateAccount.warningText')}
            </Text>
          </View>

          {/* Information Section */}
          <View style={[styles.infoSection, { backgroundColor: theme.colors.overlay }]}>
            <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
              {t('deactivateAccount.infoTitle')}
            </Text>
            <View style={styles.infoItem}>
              <Icon name="mail" size={20} color={theme.colors.primary} />
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                {t('deactivateAccount.emailStep')}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Icon name="link" size={20} color={theme.colors.primary} />
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                {t('deactivateAccount.linkStep')}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Icon name="trash-2" size={20} color={theme.colors.primary} />
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                {t('deactivateAccount.deleteStep')}
              </Text>
            </View>
          </View>

          {/* User Info */}
          <View style={[styles.userSection, { backgroundColor: theme.colors.overlay }]}>
            <Text style={[styles.userSectionTitle, { color: theme.colors.text }]}>
              {t('deactivateAccount.accountInfo')}
            </Text>
            <View style={styles.userInfo}>
              <Text style={[styles.userLabel, { color: theme.colors.textSecondary }]}>
                {t('common.email')}:
              </Text>
              <Text style={[styles.userValue, { color: theme.colors.text }]}>
                {userData?.email || 'N/A'}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userLabel, { color: theme.colors.textSecondary }]}>
                {t('common.name')}:
              </Text>
              <Text style={[styles.userValue, { color: theme.colors.text }]}>
                {userData?.ime && userData?.prezime ? `${userData.ime} ${userData.prezime}` : 'N/A'}
              </Text>
            </View>
          </View>

          {/* Action Button */}
          <TouchableOpacity
            style={[styles.deactivateButton, { backgroundColor: '#e74c3c' }]}
            onPress={handleRequestDeactivation}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Icon name="trash-2" size={20} color="#fff" />
                <Text style={styles.deactivateButtonText}>
                  {t('deactivateAccount.requestDeactivation')}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Cancel Button */}
          <TouchableOpacity
            style={[styles.cancelButton, { borderColor: theme.colors.border }]}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>
              {t('common.cancel')}
            </Text>
          </TouchableOpacity>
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
  warningSection: {
    alignItems: 'center',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 15,
    marginBottom: 10,
    textAlign: 'center',
  },
  warningText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  infoSection: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 15,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    marginLeft: 12,
    flex: 1,
  },
  userSection: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 30,
  },
  userSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 15,
  },
  userInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  userLabel: {
    fontSize: 14,
  },
  userValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  deactivateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 15,
  },
  deactivateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  cancelButton: {
    borderWidth: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
});
