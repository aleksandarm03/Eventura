import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Animated, AppState } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Sidebar from './Sidebar';
import { useUser } from '../context/UserContext';

const Navbar = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [logoScale] = useState(new Animated.Value(1));
  const { userData, isGuest } = useUser();

  // Cache profilnu sliku da se ne učitava ponovo
  const userImageSource = useMemo(() => {
    if (userData?.slika) {
      // Proveri da li je base64 string i dodaj prefiks ako je potreban
      let imageUri = userData.slika;
      if (imageUri && !imageUri.startsWith('data:image') && !imageUri.startsWith('http')) {
        imageUri = `data:image/jpeg;base64,${imageUri}`;
      }
      return { uri: imageUri };
    }
    return require('../../assets/profil-image.jpg');
  }, [userData]);

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleLogoPress = () => {
    // Animirani efekat za logo
    Animated.sequence([
      Animated.timing(logoScale, {
        toValue: 1.1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.navbar, { paddingTop: insets.top }]}
      >
        {/* User ikona/slika */}
        {!isGuest && (
          <TouchableOpacity onPress={toggleSidebar} style={styles.userButton}>
            {userImageSource ? (
                             <Image
                 source={userImageSource}
                 style={styles.userImage}
                 resizeMode="cover"
                 cachePolicy="memory-disk"
               />
            ) : (
              <Ionicons name="person" size={24} color="#fff" />
            )}
          </TouchableOpacity>
        )}

        {/* Logo Eventura*/}
        <TouchableOpacity onPress={handleLogoPress} style={styles.logoContainer}>
          <Animated.View style={{ transform: [{ scale: logoScale }] }}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </Animated.View>
        </TouchableOpacity>
      </LinearGradient>

      {/* Sidebar */}
      {sidebarVisible && (
        <View style={styles.sidebarOverlay}>
          <TouchableOpacity
            style={styles.sidebarBackdrop}
            onPress={toggleSidebar}
            activeOpacity={1}
          />
          <View style={styles.sidebarContainer}>
            <Sidebar onClose={toggleSidebar} />
          </View>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  userButton: {
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  userImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#fff',
  },
  logoContainer: {
    padding: 4,
  },
  logoImage: {
    width: 120,
    height: 40,
  },
  sidebarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  sidebarBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sidebarContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
  },
});

export default Navbar;
