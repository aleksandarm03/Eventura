import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StatusBar,
} from "react-native";

import { TextInput, Button, ProgressBar } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import config from '../config';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import Navbar from '../components/Navbar';
import MeniFooter from '../components/MeniFooter';

export default function PromeniLozinkuScreen({ navigation }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { clearUserData } = useUser();
  const [trenutnaLozinka, setTrenutnaLozinka] = useState("");
  const [novaLozinka, setNovaLozinka] = useState("");
  const [potvrdaLozinke, setPotvrdaLozinke] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const minLenght = novaLozinka.length >= 8;
  const hasUpper = /[A-Z]/.test(novaLozinka);
  const hasNumber = /[\d]/.test(novaLozinka);
  const allRequiredMet = minLenght && hasUpper && hasNumber;
  const trenutnaUneta = trenutnaLozinka.trim().length > 0;
  const novaRazlicitaOdTrenutne = novaLozinka !== trenutnaLozinka;
  const lozinkeSePoklapaju = novaLozinka === potvrdaLozinke;
  const potvrdiDugmeOmoguceno =
    allRequiredMet && lozinkeSePoklapaju && trenutnaUneta && novaRazlicitaOdTrenutne;

  // Funkcija za dekodiranje JWT token-a
  const decodeToken = (token) => {
    try {
      if (!token) return null;
      
      const base64Url = token.split('.')[1];
      if (!base64Url) return null;
      
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));

      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error('Token decode error:', error);
      return null;
    }
  };

  // Funkcija za promenu lozinke
  const handleChangePassword = async () => {
    if (!potvrdiDugmeOmoguceno) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        setError(t('changePassword.noToken'));
        setLoading(false);
        return;
      }

      const payload = decodeToken(token);
      if (!payload) {
        setError(t('changePassword.tokenError'));
        setLoading(false);
        return;
      }

      const userId = payload.id || payload.userId;
      if (!userId) {
        setError(t('changePassword.noUserId'));
        setLoading(false);
        return;
      }

      // Šalji zahtev za promenu lozinke
      const response = await fetch(`${config.BASE_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: userId,
          currentPassword: trenutnaLozinka,
          newPassword: novaLozinka
        })
      });

      let data = null;
      const responseText = await response.text();

      try {
        if (responseText) {
          data = JSON.parse(responseText);
        }
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        console.error('Response text was:', responseText);
      }

      if (response.ok) {
        Alert.alert(
          t('changePassword.success'),
          t('changePassword.success') + ' ' + t('changePassword.logoutMessage'),
          [
            {
              text: t('changePassword.ok'),
              onPress: async () => {
                try {
                  // Obriši token
                  await AsyncStorage.removeItem('token');
                  
                  // Obriši korisničke podatke iz Context-a
                  clearUserData();
                  
                  // Navigiraj na login i resetuj stack
                  navigation.reset({
                    index: 0,
                    routes: [{ name: 'Login' }],
                  });
                } catch (error) {
                  console.error('Error during logout:', error);
                  // Fallback - samo navigiraj na login
                  navigation.navigate('Login');
                }
              }
            }
          ]
        );
      } else {
        const errorMessage = data?.message || responseText || t('changePassword.error');
        setError(errorMessage);
      }
    } catch (error) {
      console.error('Error changing password:', error);
      setError(t('changePassword.connectionError'));
    } finally {
      setLoading(false);
    }
  };

  const getStrenghtLabel = () => {
    if (!allRequiredMet) return t("changePassword.passwordStrength.notStrongEnough");

    const length = novaLozinka.length;
    if (length <= 9) return t("changePassword.passwordStrength.weak");
    if (length > 9 && length <= 12) return t("changePassword.passwordStrength.good");
    return t("changePassword.passwordStrength.excellent");
  };

  const getStrenghtColor = () => {
    if (!allRequiredMet) return "#ff4dd";
    const length = novaLozinka.length;
    if (length <= 9) return "#ff9900";
    if (length > 9 && length <= 12) return "#ffd700";
    return "#00cc66";
  };

  const getProgress = () => {
    if (!allRequiredMet) return 0.25;
    const length = novaLozinka.length;
    if (length <= 9) return 0.4;
    if (length > 9 && length <= 12) return 0.7;
    return 1.0;
  };

  const [showTrenutna, setShowTrenutna] = useState(false);
  const [showNova, setShowNova] = useState(false);
  const [showPotvrda, setShowPotvrda] = useState(false);

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={{ flex: 1 }}
    >
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />
      <SafeAreaView style={{ flex: 1 }} edges={['left', 'right', 'bottom']}>
        <Navbar navigation={navigation} />
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS == "ios" ? "padding" : undefined}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={[styles.header, { color: theme.colors.text }]}>{t("changePassword.title")}</Text>

          {error ? (
            <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
          ) : null}

          <TextInput
            label={t("changePassword.currentPassword")}
            secureTextEntry={!showTrenutna}
            value={trenutnaLozinka}
            onChangeText={(text) => {
              setTrenutnaLozinka(text);
              setError("");
            }}
            style={[styles.input, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            labelStyle={{ color: theme.colors.textSecondary }}
            textColor={theme.colors.text}
            right={
              <TextInput.Icon
                icon={showTrenutna ? "eye" : "eye-off"}
                onPress={() => setShowTrenutna(!showTrenutna)}
                color={theme.colors.textSecondary}
              />
            }
          />

          <TextInput
            label={t("changePassword.newPassword")}
            secureTextEntry={!showNova}
            value={novaLozinka}
            onChangeText={(text) => {
              setNovaLozinka(text);
              setError("");
            }}
            style={[styles.input, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            labelStyle={{ color: theme.colors.textSecondary }}
            textColor={theme.colors.text}
            right={
              <TextInput.Icon
                icon={showNova ? "eye" : "eye-off"}
                onPress={() => setShowNova(!showNova)}
                color={theme.colors.textSecondary}
              />
            }
          />

          {novaLozinka.length > 0 && !novaRazlicitaOdTrenutne && (
            <Text style={{ color: theme.colors.error, fontSize: 13, marginTop: -10, marginBottom: 10 }}>
              {t("changePassword.requirements.different")}
            </Text>
          )}

          <TextInput
            label={t("changePassword.confirmPassword")}
            secureTextEntry={!showPotvrda}
            value={potvrdaLozinke}
            onChangeText={(text) => {
              setPotvrdaLozinke(text);
              setError("");
            }}
            style={[styles.input, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            labelStyle={{ color: theme.colors.textSecondary }}
            textColor={theme.colors.text}
            right={
              <TextInput.Icon
                icon={showPotvrda ? "eye" : "eye-off"}
                onPress={() => setShowPotvrda(!showPotvrda)}
                color={theme.colors.textSecondary}
              />
            }
          />

          <View style={[styles.checklist, { borderColor: theme.colors.border }]}>
            <Text style={[styles.checkItem, { color: theme.colors.textSecondary }, minLenght && { color: theme.colors.success, fontWeight: "bold" }]}>
              {t("changePassword.requirements.minLength")}
            </Text>
            <Text style={[styles.checkItem, { color: theme.colors.textSecondary }, hasUpper && { color: theme.colors.success, fontWeight: "bold" }]}>
              {t("changePassword.requirements.uppercase")}
            </Text>
            <Text style={[styles.checkItem, { color: theme.colors.textSecondary }, hasNumber && { color: theme.colors.success, fontWeight: "bold" }]}>
              {t("changePassword.requirements.number")}
            </Text>
            <Text style={[styles.checkItem, { color: theme.colors.success, fontWeight: "bold" }]}>
              {t("changePassword.requirements.match")}
            </Text>

            <View style={styles.strengthBox}>
              <Text style={{ color: theme.colors.text, fontWeight: "bold", marginBottom: 4 }}>
                {t("changePassword.passwordStrength.label")}: {getStrenghtLabel()}
              </Text>
              <ProgressBar
                progress={getProgress()}
                color={theme.colors.primary}
                style={[styles.progressBar, { backgroundColor: theme.colors.surface }]}
              />
            </View>
          </View>

          <View style={[styles.buttonsContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 8, padding: 16 }]}>
            <Button
              mode="contained"
              onPress={handleChangePassword}
              style={[styles.button, { backgroundColor: theme.colors.primary }]}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              disabled={!potvrdiDugmeOmoguceno || loading}
              loading={loading}
            >
              {loading ? t('changePassword.loading') : t("changePassword.changePassword")}
            </Button>

            <Button
              mode="outlined"
              onPress={() => navigation.goBack()}
              style={[styles.button, { borderColor: theme.colors.primary }]}
              textColor={theme.colors.primary}
              disabled={loading}
            >
              {t("changePassword.cancel")}
            </Button>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
        <MeniFooter activeIndex={4} />
      </SafeAreaView>
    </LinearGradient>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 120,
    backgroundColor: 'transparent',
  },
  header: {
    fontSize: 24,
    marginBottom: 20,
    textAlign: "center",
    fontWeight: "bold",
  },
  input: {
    marginBottom: 15,
    backgroundColor: "transparent",
    borderRadius: 10,
    borderWidth: 1,
  },
  buttonsContainer: {
    marginTop: 30,
    backgroundColor: "transparent",
  },
  button: {
    marginVertical: 8,
    borderRadius: 8,
    backgroundColor: "transparent",
  },

  checklist: {
    marginTop: 20,
    padding: 15,
    backgroundColor: "transparent",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
  },
  checkItem: {
    fontSize: 14,
    marginBottom: 4,
  },
  strengthBox: {
    marginTop: 15,
  },
  progressBar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "transparent",
  },
  errorText: {
    fontSize: 14,
    marginBottom: 15,
    textAlign: "center",
  },
});
