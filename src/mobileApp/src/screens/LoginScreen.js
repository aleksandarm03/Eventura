import React, { useState, useEffect, useRef } from "react";
import {
  View,
  SafeAreaView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Text,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator,
  Animated,
  Dimensions,
  StatusBar,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { TextInput, Button } from "react-native-paper";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTranslation } from "react-i18next";
import { IconButton } from "react-native-paper";
import theme from "../theme/theme";
import styles from "./loginStyles";
import config from "../config";
import { useUser } from '../context/UserContext';
import { Ionicons } from '@expo/vector-icons';


const { width, height } = Dimensions.get('window');

export default function LoginScreen({ navigation }) {
  const { t } = useTranslation();
  const { reloadUserData, signInAsGuest, userData, token } = useUser();

  const handleBack = () => {
  navigation.goBack();
};

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secure, setSecure] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const formOpacity = useRef(new Animated.Value(0)).current;
  const formTranslateY = useRef(new Animated.Value(50)).current;
  const buttonsOpacity = useRef(new Animated.Value(0)).current;
  const buttonsTranslateY = useRef(new Animated.Value(50)).current;
  
  // Enhanced animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const particleAnim1 = useRef(new Animated.Value(0)).current;
  const particleAnim2 = useRef(new Animated.Value(0)).current;
  const particleAnim3 = useRef(new Animated.Value(0)).current;
  const particleAnim4 = useRef(new Animated.Value(0)).current;
  const particleAnim5 = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    startAnimation();
  }, []);

  const startAnimation = () => {
    // Start particle animations
    Animated.loop(
      Animated.sequence([
        Animated.timing(particleAnim1, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(particleAnim1, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(particleAnim2, {
          toValue: 1,
          duration: 4000,
          useNativeDriver: true,
        }),
        Animated.timing(particleAnim2, {
          toValue: 0,
          duration: 4000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(particleAnim3, {
          toValue: 1,
          duration: 3500,
          useNativeDriver: true,
        }),
        Animated.timing(particleAnim3, {
          toValue: 0,
          duration: 3500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(particleAnim4, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(particleAnim4, {
          toValue: 0,
          duration: 2500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(particleAnim5, {
          toValue: 1,
          duration: 5000,
          useNativeDriver: true,
        }),
        Animated.timing(particleAnim5, {
          toValue: 0,
          duration: 5000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Glow animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.3,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Shimmer animation
    Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      })
    ).start();

    Animated.sequence([
      // Step 1: Background elements
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
      
      // Step 2: Form and Buttons animation together
      Animated.delay(300),
      Animated.parallel([
        Animated.timing(formOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(formTranslateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 6,
        }),
        Animated.timing(buttonsOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(buttonsTranslateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 6,
        }),
      ]),
    ]).start();
  };

  const handleLogin = async () => {
    setError("");
    if (!email || !password) {
      setError(t("login.errorEmptyFields") || "Popunite email i lozinku.");
      return;
    }
    setLoading(true);
    try {
      // Dodaj timeout za login fetch
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 sekundi timeout
      
      const response = await fetch(`${config.BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, lozinka: password }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        setError(t("login.invalidCredentials"));
        setLoading(false);
        return;
      }
      const data = await response.json();
      const jwtToken = data.token || data.Token;
      const refreshToken = data.refreshToken || data.RefreshToken;
      if (!jwtToken) {
        setError(t("login.error.invalidResponse") || "Greška na serveru.");
        setLoading(false);
        return;
      }
      
      await AsyncStorage.setItem("token", jwtToken);
      if (refreshToken) {
        await AsyncStorage.setItem("refreshToken", refreshToken);
      }
      await AsyncStorage.setItem("email", email);
      
      // Proveri CRM status iz baze
      try {
        // Dodaj mali delay da se osigura da je token sačuvan
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Dohvati korisničke podatke da proverimo CRM status
        const userResponse = await fetch(`${config.BASE_URL}/api/user/me`, {
          headers: { 'Authorization': `Bearer ${jwtToken}` }
        });
        
        if (userResponse.ok) {
          const userData = await userResponse.json();
          
          // Ako CRM nije true, vodi na InterestsScreen
          if (!userData.crm) {
            navigation.navigate("InterestsScreen");
          } else {
            navigation.navigate("Events");
          }
        } else {
          // Ako ne možemo da dohvatimo podatke, vodi na Events
          navigation.navigate("Events");
        }
      } catch (error) {
        console.error('Error checking CRM status:', error);
        navigation.navigate("Events");
      }
      
      // Pozovi updateExpoPushToken nakon što se userData učita
      // PRIVREMENO ISKLJUČENO ZA TESTIRANJE
      // setTimeout(async () => {
      //   const userId = userData?.id || userData?._id;
      //   if (userId && jwtToken) {
      //     await updateExpoPushToken(userId, jwtToken);
      //   }
      // }, 500);
      
      // Učitaj korisničke podatke nakon navigacije
      await reloadUserData();
    } catch (error) {
      if (error.name === 'AbortError') {
        setError("Vremensko ograničenje - server ne odgovara. Pokušajte ponovo.");
      } else {
        setError(t("login.invalidCredentials"));
      }
    }
    setLoading(false);
  };

  const handleGuest = () => {
    Animated.sequence([
      Animated.timing(buttonScaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      signInAsGuest();
      navigation.navigate("Events");
    });
  };

  const particle1Interpolate = particleAnim1.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -30],
  });

  const particle2Interpolate = particleAnim2.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -40],
  });

  const particle3Interpolate = particleAnim3.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -25],
  });

  const particle4Interpolate = particleAnim4.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -35],
  });

  const particle5Interpolate = particleAnim5.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  const glowInterpolate = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const shimmerInterpolate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-width, width],
  });

  return (
    <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.container}
      >
        <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
        
        {/* Floating Particles */}
        <Animated.View
          style={[
            styles.particle,
            styles.particle1,
            {
              transform: [{ translateY: particle1Interpolate }],
              opacity: particleAnim1,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.particle,
            styles.particle2,
            {
              transform: [{ translateY: particle2Interpolate }],
              opacity: particleAnim2,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.particle,
            styles.particle3,
            {
              transform: [{ translateY: particle3Interpolate }],
              opacity: particleAnim3,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.particle,
            styles.particle4,
            {
              transform: [{ translateY: particle4Interpolate }],
              opacity: particleAnim4,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.particle,
            styles.particle5,
            {
              transform: [{ translateY: particle5Interpolate }],
              opacity: particleAnim5,
            },
          ]}
        />

        {/* Background Decorative Elements */}
        <Animated.View
          style={[
            styles.backgroundElement,
            styles.element1,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.backgroundElement,
            styles.element2,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        />

        <SafeAreaView style={{ flex: 1 }}>
        <TouchableOpacity
        onPress={() => navigation.navigate("Splash")}
        style={{
          position: 'absolute',
          top: Platform.OS === 'ios' ? 70 : 40,
          left: 16,
          zIndex: 10,
        }}
      >
        <Ionicons name="arrow-back" size={28} color="#fff" />
          </TouchableOpacity>
          <KeyboardAvoidingView 
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <ScrollView 
              contentContainerStyle={{ flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Login Form */}
              <Animated.View
                style={[
                  styles.formContainer,
                  {
                    opacity: formOpacity,
                    transform: [{ translateY: formTranslateY }],
                  },
                ]}
              >
                <View style={styles.topSection}>
                  <TextInput
                    mode="outlined"
                    label={t("login.email")}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={[styles.input, { color: '#ffffff' }]}
                    outlineColor="rgba(255, 255, 255, 0.5)"
                    activeOutlineColor="#ffffff"
                    theme={{
                      colors: {
                        onSurfaceVariant: '#ffffff',
                        onSurface: '#ffffff',
                        primary: '#ffffff',
                        text: '#ffffff',
                        placeholder: 'rgba(255, 255, 255, 0.7)'
                      }
                    }}
                  />

                  <TextInput
                    mode="outlined"
                    label={t("login.password")}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={secure}
                    right={
                      <TextInput.Icon icon={secure ? "eye-off" : "eye"} onPress={() => setSecure(!secure)} />
                    }
                    style={[styles.input, { color: '#ffffff' }]}
                    outlineColor="rgba(255, 255, 255, 0.5)"
                    activeOutlineColor="#ffffff"
                    theme={{
                      colors: {
                        onSurfaceVariant: '#ffffff',
                        onSurface: '#ffffff',
                        primary: '#ffffff',
                        text: '#ffffff',
                        placeholder: 'rgba(255, 255, 255, 0.7)'
                      }
                    }}
                  />

                  <TouchableOpacity onPress={() => navigation.navigate('ForgotPasswordScreen')} style={{ alignSelf: 'flex-end', marginBottom: 8 }}>
                    <Text style={{ color: '#4A90E2', fontSize: 14 }}>{t("login.forgot-password")}</Text>
                  </TouchableOpacity>

                  {error ? <Text style={{ color: "red", marginTop: 8 }}>{error}</Text> : null}
                </View>
              </Animated.View>

              {/* Action Buttons */}
              <Animated.View
                style={[
                  styles.buttonsContainer,
                  {
                    opacity: buttonsOpacity,
                    transform: [{ translateY: buttonsTranslateY }],
                  },
                ]}
              >
                {loading && (
                  <ActivityIndicator size="large" color="#fff" style={{ marginBottom: 16 }} />
                )}
                <TouchableOpacity 
                  style={[styles.button, styles.loginButton]} 
                  onPress={handleLogin}
                  activeOpacity={0.8}
                  disabled={loading}
                >
                  <Animated.View
                    style={[
                      styles.buttonContent,
                      {
                        transform: [{ scale: buttonScaleAnim }],
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={['#4A90E2', '#357ABD']}
                      style={styles.buttonGradient}
                    />
                    <Text style={styles.loginButtonText}>{t("login.loginButton")}</Text>
                  </Animated.View>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.button, styles.guestButton]} 
                  onPress={handleGuest}
                  activeOpacity={0.8}
                  disabled={loading}
                >
                  <Animated.View
                    style={[
                      styles.buttonContent,
                      {
                        transform: [{ scale: buttonScaleAnim }],
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={['transparent', 'rgba(74, 144, 226, 0.1)']}
                      style={styles.buttonGradient}
                    />
                    <Text style={styles.guestButtonText}>{t("login.guestLoginButton")}</Text>
                  </Animated.View>
                </TouchableOpacity>


              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </TouchableWithoutFeedback>
  );
}


