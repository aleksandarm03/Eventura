import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  StatusBar,
  Platform,
  Image,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTranslation } from "react-i18next";
import { useUser } from '../context/UserContext';
import * as Linking from 'expo-linking';
import config from '../config';

const { width, height } = Dimensions.get('window');

const SplashScreen = () => {
  const navigation = useNavigation();
  const { t, i18n } = useTranslation();
  const { reloadUserData, signInAsGuest } = useUser();
  
  // Language selector state
  const [language, setLanguage] = useState(i18n.language);
  const [showDropdown, setShowDropdown] = useState(false);
  
  // Loading state for token verification
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  
  const languages = [
    { code: "engleski", label: "English", flag: require("../../assets/us.jpg") },
    { code: "srpski", label: "Srpski", flag: require("../../assets/srb.webp") },
  ];
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslateY = useRef(new Animated.Value(50)).current;
  const buttonsOpacity = useRef(new Animated.Value(0)).current;
  const buttonsTranslateY = useRef(new Animated.Value(50)).current;
  
  // Calendar/Ticket icons animation
  const calendarScale = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  
  // New animations for enhanced effects
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const particleAnim1 = useRef(new Animated.Value(0)).current;
  const particleAnim2 = useRef(new Animated.Value(0)).current;
  const particleAnim3 = useRef(new Animated.Value(0)).current;
  const particleAnim4 = useRef(new Animated.Value(0)).current;
  const particleAnim5 = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => 
  {
    loadLanguage();
    startAnimation();
    checkAuthStatus();
    handleDeepLink();
  }, []
);

  const handleDeepLink = async () => {
    try {
      // Proveri da li je aplikacija otvorena sa deep link-om
      const initialURL = await Linking.getInitialURL();
      if (initialURL) {
        handleURL(initialURL);
      }

      // Slušaj za nove deep link-ove dok je aplikacija otvorena
      const subscription = Linking.addEventListener('url', (event) => {
        handleURL(event.url);
      });

      return () => subscription?.remove();
    } catch (error) {
      console.error('Error handling deep link:', error);
    }
  };

  const handleURL = (url) => {
    try {
      const parsedURL = Linking.parse(url);

      if (parsedURL.path === 'confirm-email-change') {
        const token = parsedURL.queryParams?.token;
        if (token) {
          navigation.navigate('ConfirmEmailChange', { token });
        }
      } else if (parsedURL.path === 'revert-email') {
        const token = parsedURL.queryParams?.token;
        const oldEmail = parsedURL.queryParams?.oldEmail;
        const userId = parsedURL.queryParams?.userId;
        if (token && oldEmail && userId) {
          navigation.navigate('RevertEmail', { token, oldEmail, userId });
        }
      }
    } catch (error) {
      console.error('Error parsing URL:', error);
    }
  };

  const checkAuthStatus = async () => {
    try 
    {
      const token = await AsyncStorage.getItem('token');
      if (token) 
      {
        await reloadUserData();
        
        // Proveri CRM status iz baze podataka
        try {
          const userResponse = await fetch(`${config.BASE_URL}/api/user/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          
          if (userResponse.ok) {
            const userData = await userResponse.json();
            
            // Ako CRM nije true, vodi na InterestsScreen
            if (!userData.crm) {
              navigation.replace('InterestsScreen');
            } else {
              navigation.replace('Events');
            }
          } else {
            // Ako ne možemo da dohvatimo podatke, vodi na Events
            navigation.replace('Events');
          }
        } catch (error) {
          console.error('Error checking CRM status in SplashScreen:', error);
          navigation.replace('Events');
        }
      } else {
        // Ako nema token-a, završi loading i prikaži auth dugmiće
        setIsCheckingAuth(false);
      }
    } 
    catch (error)
     {
      console.error('Error checking auth status:', error);
      // Ako dođe do greške, završi loading i prikaži auth dugmiće
      setIsCheckingAuth(false);
    }
  };

  const loadLanguage = async () => {
    const savedLang = await AsyncStorage.getItem("lang");
    if (savedLang && savedLang !== language) {
      setLanguage(savedLang);
      i18n.changeLanguage(savedLang);
    }
  };

  const changeLanguage = async (lang) => {
    if (lang === language) return;
    setLanguage(lang);
    await i18n.changeLanguage(lang);
    await AsyncStorage.setItem("lang", lang);
    setShowDropdown(false);
  };

  const currentLanguage = languages.find((lang) => lang.code === language);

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
        Animated.spring(calendarScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 40,
          friction: 5,
        }),
      ]),
      
      // Step 2: Logo and Buttons animation together
      Animated.delay(450),
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(logoTranslateY, {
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

    // Continuous floating animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleSignIn = () => {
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
      navigation.navigate('Login');
    });
  };

  const handleRegister = () => {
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
      navigation.navigate('Register');
    });
  };

  const handleGuest = () => {
    signInAsGuest();
    navigation.navigate('Events');
  };

  const floatInterpolate = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -15],
  });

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
    <TouchableWithoutFeedback onPress={() => setShowDropdown(false)}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.container}
      >
        <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
        
        {/* Language Selector */}
        <View style={styles.languageContainer}>
          <View style={{ position: "relative" }}>
            <TouchableOpacity
              onPress={() => setShowDropdown(!showDropdown)}
              style={styles.languageButton}
            >
              <Image
                source={currentLanguage.flag}
                style={styles.languageFlag}
              />
              <Text style={styles.languageText}>
                {currentLanguage.label}
              </Text>
            </TouchableOpacity>

            {showDropdown && (
              <View style={styles.languageDropdown}>
                {languages
                  .filter((lang) => lang.code !== language)
                  .map((lang) => (
                    <TouchableOpacity
                      key={lang.code}
                      onPress={() => changeLanguage(lang.code)}
                      style={styles.languageOption}
                    >
                      <Image
                        source={lang.flag}
                        style={styles.languageFlag}
                      />
                      <Text style={styles.languageOptionText}>{lang.label}</Text>
                    </TouchableOpacity>
                  ))}
              </View>
            )}
          </View>
        </View>
        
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

        {/* Animated Calendar with Glow */}
        <Animated.View
          style={[
            styles.iconContainer,
            styles.calendarContainer,
            {
              transform: [
                { scale: calendarScale },
                { translateY: floatInterpolate },
              ],
            },
          ]}
        >
          <View style={styles.bigCalendar}>
            <View style={styles.calendarTop}>
              <View style={styles.calendarRing} />
              <View style={styles.calendarRing} />
            </View>
            <View style={styles.calendarHeader}>
              <Text style={styles.calendarMonth}>{t('splashScreen.july')}</Text>
            </View>
            <View style={styles.calendarGrid}>
              <View style={styles.calendarRow}>
                <View style={[styles.calendarDay, { backgroundColor: '#ff6b6b' }]}>
                  <Text style={styles.dayText}>3</Text>
                </View>
                <View style={[styles.calendarDay, { backgroundColor: '#4ecdc4' }]}>
                  <Text style={styles.dayText}>5</Text>
                </View>
                <View style={[styles.calendarDay, { backgroundColor: '#45b7d1' }]}>
                  <Text style={styles.dayText}>12</Text>
                </View>
              </View>
              <View style={styles.calendarRow}>
                <View style={[styles.calendarDay, { backgroundColor: '#96ceb4' }]}>
                  <Text style={styles.dayText}>18</Text>
                </View>
                <View style={[styles.calendarDay, { backgroundColor: '#feca57' }]}>
                  <Text style={styles.dayText}>25</Text>
                </View>
                <View style={styles.calendarDay}>
                  <Text style={styles.dayTextGray}>29</Text>
                </View>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Main Logo with Pulse Effect */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [
                { translateY: logoTranslateY },
                { scale: pulseAnim },
              ],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.logoGlow,
              {
                opacity: glowInterpolate,
              },
            ]}
          />
          <Text style={styles.logoText}>Eventura</Text>
          <Text style={styles.tagline}>{t('splashScreen.title')}</Text>

        </Animated.View>

        {/* Loading State or Action Buttons */}
        {isCheckingAuth ? (
          <Animated.View
            style={[
              styles.loadingContainer,
              {
                opacity: buttonsOpacity,
                transform: [{ translateY: buttonsTranslateY }],
              },
            ]}
          >
            <ActivityIndicator size="large" color="#4A90E2" />
            <Text style={styles.loadingText}>{t('splashScreen.checkingAuth')}</Text>
          </Animated.View>
        ) : (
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
              style={[styles.button, styles.signInButton]} 
              onPress={handleSignIn}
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
                  colors={['transparent', 'rgba(74, 144, 226, 0.1)']}
                  style={styles.buttonGradient}
                />
                <Text style={styles.signInButtonText}>{t('splashScreen.signIn')}</Text>
              </Animated.View>
            </TouchableOpacity>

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
                <Text style={styles.registerButtonText}>{t('splashScreen.register')}</Text>
              </Animated.View>
            </TouchableOpacity>

            {/* Join as guest link */}
            <TouchableOpacity onPress={handleGuest} activeOpacity={0.7} style={styles.guestLinkContainer}>
              <Text style={styles.guestLinkText}>{t('splashScreen.guest')}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </LinearGradient>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  // Language Selector Styles
  languageContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    right: 20,
    zIndex: 100,
  },
  languageButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  languageFlag: {
    width: 24,
    height: 16,
    resizeMode: "contain",
    marginRight: 8,
  },
  languageText: {
    fontSize: 14,
    color: "#ffffff",
  },
  languageDropdown: {
    position: "absolute",
    top: 45,
    right: 0,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    minWidth: 120,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  languageOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.1)",
  },
  languageOptionText: {
    fontSize: 14,
    color: "#fff",
  },
  // Background Pattern
  backgroundPattern: {
    position: 'absolute',
    width: width * 2,
    height: height * 2,
    top: -height * 0.5,
    left: -width * 0.5,
    opacity: 0.03,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#4A90E2',
    borderRadius: width,
  },
  // Particle styles
  particle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  particle1: {
    backgroundColor: '#4A90E2',
    top: '20%',
    left: '10%',
  },
  particle2: {
    backgroundColor: '#E74C3C',
    top: '30%',
    right: '15%',
  },
  particle3: {
    backgroundColor: '#4ecdc4',
    top: '40%',
    left: '20%',
  },
  particle4: {
    backgroundColor: '#feca57',
    top: '50%',
    right: '10%',
  },
  particle5: {
    backgroundColor: '#ff6b6b',
    top: '60%',
    left: '30%',
  },
  backgroundElement: {
    position: 'absolute',
    borderRadius: 100,
    opacity: 0.1,
  },
  element1: {
    width: Math.min(width * 0.8, 300),
    height: Math.min(width * 0.8, 300),
    backgroundColor: '#4A90E2',
    top: '10%',
    left: -Math.min(width * 0.4, 150),
  },
  element2: {
    width: Math.min(width * 0.5, 200),
    height: Math.min(width * 0.5, 200),
    backgroundColor: '#E74C3C',
    bottom: '10%',
    right: -Math.min(width * 0.25, 100),
  },
  iconContainer: {
    position: 'absolute',
  },
  calendarContainer: {
    top: '18%',
    left: '5%',
  },
  // Big Calendar Styles
  bigCalendar: {
    width: Math.min(width * 0.22, 90),
    height: Math.min(width * 0.25, 100),
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#4A90E2',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  calendarTop: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
  },
  calendarRing: {
    width: 6,
    height: 6,
    backgroundColor: '#666',
    borderRadius: 3,
  },
  calendarHeader: {
    backgroundColor: '#4A90E2',
    marginHorizontal: 8,
    marginTop: 4,
    paddingVertical: 4,
    borderRadius: 4,
    alignItems: 'center',
  },
  calendarMonth: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  calendarGrid: {
    flex: 1,
    padding: 8,
  },
  calendarRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 6,
  },
  calendarDay: {
    width: 20,
    height: 18,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0',
  },
  dayText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  dayTextGray: {
    color: '#999',
    fontSize: 10,
    fontWeight: 'bold'
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    left: 0,
    right: 0,
    transform: [{ translateY: -50 }],
    width: '100%',
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  logoText: {
    fontSize: Math.min(width * 0.12, 48),
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 2,
    textShadowColor: 'rgba(255, 255, 255, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
    width: '100%',
  },
  tagline: {
    fontSize: Math.min(width * 0.045, 18),
    color: '#a0a0a0',
    textAlign: 'center',
    letterSpacing: 1,
    fontStyle: 'italic',
    width: '100%',
  },
  logoGlow: {
    position: 'absolute',
    width: Math.min(width * 0.5, 200),
    height: Math.min(width * 0.5, 200),
    borderRadius: Math.min(width * 0.25, 100),
    top: -Math.min(width * 0.125, 50),
    left: -Math.min(width * 0.125, 50),
  },
  shimmer: {
    position: 'absolute',
    width: 50,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    transform: [{ skewX: '-20deg' }],
  },
  loadingContainer: {
    position: 'absolute',
    bottom: '12%',
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    color: '#ffffff',
    fontSize: Math.min(width * 0.04, 16),
    marginTop: 15,
    textAlign: 'center',
    opacity: 0.8,
  },
  buttonsContainer: {
    position: 'absolute',
    bottom: '12%',
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  button: {
    width: '85%',
    height: Math.min(height * 0.07, 55),
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    position: 'relative',
    overflow: 'hidden',
  },
  buttonContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  buttonGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
  },
  signInButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#4A90E2',
  },
  registerButton: {
    backgroundColor: 'transparent',
  },
  signInButtonText: {
    color: '#4A90E2',
    fontSize: Math.min(width * 0.045, 18),
    fontWeight: '600',
    zIndex: 1,
  },
  registerButtonText: {
    color: '#ffffff',
    fontSize: Math.min(width * 0.045, 18),
    fontWeight: '600',
    zIndex: 1,
  },
  guestLinkContainer: {
    marginTop: 10,
    alignItems: 'center',
  },
  guestLinkText: {
    color: '#4A90E2',
    fontSize: 16,
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
});

export default SplashScreen;