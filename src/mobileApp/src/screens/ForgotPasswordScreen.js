import React, { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, Alert, TouchableOpacity } from "react-native";
import { TextInput, Button } from "react-native-paper";
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from "react-i18next";
import { useTheme } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import config from '../config';

export default function ForgotPasswordScreen({ navigation }) {
  const { t } = useTranslation();
  const { theme: currentTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSend = async () => {
    if (!email) {
      setError(t("forgot_password.errors.email_required"));
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`${config.BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (!response.ok) throw new Error();
      setSuccess(t("forgot_password.success.email_sent"));
    } catch {
      setError(t("forgot_password.errors.send_failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={[currentTheme.colors.gradientStart, currentTheme.colors.gradientMiddle, currentTheme.colors.gradientEnd]} style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS == "ios" ? "padding" : undefined}>
        <View style={styles.content}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.navigate('Login')}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={[styles.header, { color: currentTheme.colors.text }]}>{t("forgot_password.title")}</Text>
          {success ? (
            <>
              <Text style={[styles.success, { color: currentTheme.colors.success }]}>{success}</Text>
              <Button mode="contained" style={styles.button} onPress={() => navigation.navigate('Login')}>
                {t("forgot_password.back_to_login")}
              </Button>
            </>
          ) : (
            <>
              <Text style={[styles.info, { color: currentTheme.colors.text }]}>{t("forgot_password.instructions")}</Text>
              <TextInput
                label={t("forgot_password.email_label")}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
                mode="outlined"
                outlineColor="rgba(255, 255, 255, 0.5)"
                activeOutlineColor="#ffffff"
                textColor="#ffffff"
                labelTextColor="rgba(255, 255, 255, 0.7)"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                theme={{
                  colors: {
                    onSurfaceVariant: "rgba(255, 255, 255, 1)",
                    outline: "rgba(255, 255, 255, 0.5)",
                    primary: "#ffffff"
                  }
                }}
              />
              {error ? <Text style={[styles.error, { color: currentTheme.colors.error }]}>{error}</Text> : null}
              <Button mode="contained" style={styles.button} onPress={handleSend} loading={loading} disabled={loading}>
                {t("forgot_password.send_instructions")}
              </Button>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  backButton: { 
    position: 'absolute', 
    top: 50, 
    left: 20, 
    zIndex: 1,
    padding: 8
  },
  header: { fontSize: 24, color: 'white', marginBottom: 24, fontWeight: 'bold' },
  info: { color: 'white', marginBottom: 16, textAlign: 'center' },
  input: { width: 280, marginBottom: 16, backgroundColor: '#2a2a3e', borderRadius: 8 },
  button: { width: 200, marginTop: 8, borderRadius: 8 },
  error: { color: '#ffcccc', marginBottom: 16, textAlign: 'center' },
  success: { color: '#b6ffb6', marginBottom: 16, textAlign: 'center' },
});
