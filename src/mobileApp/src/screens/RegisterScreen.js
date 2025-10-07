import React, { useState, useEffect, useRef } from "react";
import {
  View,
  TouchableWithoutFeedback,
  Keyboard,
  SafeAreaView,
  Animated,
  Platform,
  Text,
  Alert,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  TextInput,
} from "react-native";
import { Button, IconButton, RadioButton } from "react-native-paper";
import { LinearGradient } from "expo-linear-gradient";
import theme from "../theme/theme";
import styles from "./registerStyles";
import { useTranslation } from "react-i18next";
import config from "../config";
import Constants from "expo-constants";
import { useUser } from '../context/UserContext';
import LocationLoader from '../components/LocationLoader';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function RegisterScreen({ navigation }) {
  const { t } = useTranslation();
  const { reloadUserData, userData } = useUser();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [secure, setSecure] = useState(true);
  const [secureConfirm, setSecureConfirm] = useState(true);
  const [error, setError] = useState("");
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userType, setUserType] = useState("KORISNIK"); // Tip korisnika je uvek KORISNIK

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
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  // Background elements
  const backgroundElement1 = useRef(new Animated.Value(0)).current;
  const backgroundElement2 = useRef(new Animated.Value(0)).current;

const handleBack = () => {
  navigation.goBack();
};

  useEffect(() => {
    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(formOpacity, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.timing(formTranslateY, {
        toValue: 0,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.timing(buttonsOpacity, {
        toValue: 1,
        duration: 1400,
        useNativeDriver: true,
      }),
      Animated.timing(buttonsTranslateY, {
        toValue: 0,
        duration: 1400,
        useNativeDriver: true,
      }),
      Animated.timing(backgroundElement1, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      }),
      Animated.timing(backgroundElement2, {
        toValue: 1,
        duration: 2500,
        useNativeDriver: true,
      }),
    ]).start();

    // Particle animations
    const particleAnimation = () => {
      Animated.parallel([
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
        ]),
        Animated.sequence([
          Animated.timing(particleAnim2, {
            toValue: 1,
            duration: 3500,
            useNativeDriver: true,
          }),
          Animated.timing(particleAnim2, {
            toValue: 0,
            duration: 3500,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(particleAnim3, {
            toValue: 1,
            duration: 4000,
            useNativeDriver: true,
          }),
          Animated.timing(particleAnim3, {
            toValue: 0,
            duration: 4000,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(particleAnim4, {
            toValue: 1,
            duration: 4500,
            useNativeDriver: true,
          }),
          Animated.timing(particleAnim4, {
            toValue: 0,
            duration: 4500,
            useNativeDriver: true,
          }),
        ]),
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
        ]),
      ]).start(() => particleAnimation());
    };

    particleAnimation();

    // Pulse animation
    const pulseAnimation = () => {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ]).start(() => pulseAnimation());
    };

    pulseAnimation();
  }, []);

  const handleRegister = async () => {
    setFormSubmitted(true);

    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      setError(t("register.error.requiredFields"));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("register.error.passwordMismatch"));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError(t("register.error.invalidEmail"));
      return;
    }

    const passwordValid =
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /\d/.test(password);

    if (!passwordValid) {
      setError(t("register.error.weakPassword"));
      return;
    }
    setLoading(true);
    try {
      // Ispravljena struktura podataka da odgovara web aplikaciji
      const requestBody = {
        Ime: firstName,
        Prezime: lastName,
        Email: email,
        Lozinka: password,
        Pol: "Nepoznato",
        Grad: "Nepoznato",
        Telefon: "",
        Role: userType, // ORGANIZATOR ili DOBAVLJAC
        PreferencijeKorisnika: {
          vrsteDogadjaja: [],
          mestoDogadjaja: [],
          posetaDogadjajima: "",
          partnerNaDogadjaju: ""
        }
      };
      
      // Dodaj timeout za registraciju fetch
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 sekundi timeout
      
      const response = await fetch(`${config.BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        const msg = await response.text();
        if (msg.toLowerCase().includes("email")) {
          setError(t("register.error.emailExists"));
        } else {
          setError(t("register.error.generic"));
        }
        setLoading(false);
        return;
      }

      const responseData = await response.json();
      
      // Proveri da li je verifikacioni email poslat
      if (responseData && responseData.message && responseData.message.includes("Verifikacioni email je poslat")) {
        // Prikaži poruku o uspešno poslatom email-u
        if (Platform.OS === "web") {
          alert("Verifikacioni email je poslat na vašu email adresu. Molimo proverite svoj inbox i kliknite na link za verifikaciju.");
        } else {
          Alert.alert(
            "Uspešna registracija",
            "Verifikacioni email je poslat na vašu email adresu. Molimo proverite svoj inbox i kliknite na link za verifikaciju.",
            [
              {
                text: "U redu",
                onPress: () => navigation.navigate("Login"),
              },
            ]
          );
        }
        setLoading(false);
        return;
      }
      
      // Nema potrebe za flag-ovima - koristimo CRM polje iz baze
      
      // Nakon uspešne registracije, uvek prebaci na Login
      // Korisnik će se prijaviti i onda će se proveriti da li treba da odgovori na preferencije
      if (Platform.OS === "web") {
        alert("Uspešna registracija! Sada se možete prijaviti sa vašim podacima.");
        navigation.navigate("Login");
      } else {
        Alert.alert(
          "Uspešna registracija",
          "Vaš nalog je uspešno kreiran! Sada se možete prijaviti sa vašim podacima.",
          [
            {
              text: "U redu",
              onPress: () => navigation.navigate("Login"),
            },
          ]
        );
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        setError("Vremensko ograničenje - server ne odgovara. Pokušajte ponovo.");
      } else {
        setError(t("register.error.connection"));
      }
    }
    setLoading(false);
  };

  const handleBackButton = () => {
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
      navigation.navigate("Splash");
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

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.container}
      >
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        
        {loading ? (
        <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <LocationLoader size="large" text={t("register.loading")} />
        </SafeAreaView>
        ) : (
        <>
        
        {/* Animated Background Elements */}
        <Animated.View
          style={[
            styles.backgroundElement,
            styles.element1,
            {
              opacity: backgroundElement1,
              transform: [{ scale: backgroundElement1 }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.backgroundElement,
            styles.element2,
            {
              opacity: backgroundElement2,
              transform: [{ scale: backgroundElement2 }],
            },
          ]}
        />

        {/* Animated Particles */}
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

        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView 
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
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

            <ScrollView 
              contentContainerStyle={{ flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Registration Form */}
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
                    placeholder={t("register.firstName")}
                    value={firstName}
                    onChangeText={(text) => {
                      setFirstName(text);
                      setError("");
                    }}
                    style={[styles.input, { placeholderTextColor: '#ffffff' }]}
                    placeholderTextColor="#ffffff"
                  />

                  <TextInput
                    placeholder={t("register.lastName")}
                    value={lastName}
                    onChangeText={(text) => {
                      setLastName(text);
                      setError("");
                    }}
                    style={[styles.input, { placeholderTextColor: '#ffffff' }]}
                    placeholderTextColor="#ffffff"
                  />

                  <TextInput
                    placeholder={t("register.email")}
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      setError("");
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={[styles.input, { placeholderTextColor: '#ffffff' }]}
                    placeholderTextColor="#ffffff"
                  />

                  <View style={styles.passwordContainer}>
                    <TextInput
                      placeholder={t("register.password")}
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        setError("");
                      }}
                      secureTextEntry={secure}
                      style={[styles.input, { placeholderTextColor: '#ffffff' }]}
                      placeholderTextColor="#ffffff"
                    />
                    <TouchableOpacity
                      style={styles.eyeIcon}
                      onPress={() => setSecure(!secure)}
                    >
                      <Ionicons name={secure ? "eye-off" : "eye"} size={24} color="#ffffff" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.passwordContainer}>
                    <TextInput
                      placeholder={t("register.confirmPassword")}
                      value={confirmPassword}
                      onChangeText={(text) => {
                        setConfirmPassword(text);
                        setError("");
                      }}
                      secureTextEntry={secureConfirm}
                      style={[styles.input, { placeholderTextColor: '#ffffff' }]}
                      placeholderTextColor="#ffffff"
                    />
                    <TouchableOpacity
                      style={styles.eyeIcon}
                      onPress={() => setSecureConfirm(!secureConfirm)}
                    >
                      <Ionicons name={secureConfirm ? "eye-off" : "eye"} size={24} color="#ffffff" />
                    </TouchableOpacity>
                  </View>

                  {error ? (
                    <Text style={{ color: "red", marginTop: 4, alignSelf: "flex-start" }}>
                      {error}
                    </Text>
                  ) : null}
                </View>
              </Animated.View>

              {/* Action Button */}
              <Animated.View
                style={[
                  styles.buttonsContainer,
                  {
                    opacity: buttonsOpacity,
                    transform: [{ translateY: buttonsTranslateY }],
                  },
                ]}
              >
                <TouchableOpacity 
                  style={[styles.button, styles.registerButton]} 
                  onPress={handleRegister}
                  activeOpacity={0.8}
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
                    <Text style={styles.registerButtonText}>
                      {t("register.create")}
                    </Text>
                  </Animated.View>
                </TouchableOpacity>
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
        </>
)}
      </LinearGradient>
    </TouchableWithoutFeedback>
  );
}
