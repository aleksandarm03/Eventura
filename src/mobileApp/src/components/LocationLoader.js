import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const LocationLoader = ({ 
  size = 'large', 
  text = 'Učitavanje...', 
  showText = true,
  containerStyle = {},
  textStyle = {}
}) => {
  // Koristi standardne boje za loader umesto tema
  const primaryColor = '#005D87'; // Lepa plava boja (Eventura brand)
  const textColor = '#333'; // Standardna tamna boja za tekst
  
  // Animacija za pin koji skače
  const pinAnimation = useRef(new Animated.Value(0)).current;
  // Animacija za pulsiranje tačkica
  const pulseAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const startAnimation = () => {
      // Resetujemo animacije
      pinAnimation.setValue(0);
      pulseAnimation.setValue(0);

      // Animacija za pin koji skače sa tačke na tačku
      const pinSequence = Animated.sequence([
        Animated.timing(pinAnimation, {
          toValue: 1,
          duration: 1500, // Idemo do krajnje desne tačkice
          useNativeDriver: true,
        }),
        Animated.timing(pinAnimation, {
          toValue: 0,
          duration: 1500, // Vraćamo se nazad ulevo
          useNativeDriver: true,
        }),
      ]);

      // Animacija za pulsiranje tačkica
      const pulseSequence = Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]);

      // Pokretanje svih animacija
      Animated.parallel([
        Animated.loop(pinSequence),
        Animated.loop(pulseSequence),
      ]).start();
    };

    startAnimation();

    return () => {
      // Cleanup animacija
      pinAnimation.stopAnimation();
      pulseAnimation.stopAnimation();
    };
  }, []);

  // Pozicija za pin koji skače
  const getPinPosition = () => {
    return pinAnimation.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0, 50, 100], // Skakanje između tri tačkice (50, 100, 150)
    });
  };

  // Pulsiranje tačkica
  const getDotScale = () => {
    return pulseAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0.8, 1.2],
    });
  };

  const getDotOpacity = () => {
    return pulseAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0.6, 1],
    });
  };

  const iconSize = size === 'large' ? 32 : size === 'small' ? 20 : 26;
  const dotSize = size === 'large' ? 14 : size === 'small' ? 10 : 12;
  const containerHeight = size === 'large' ? 100 : size === 'small' ? 80 : 90;

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={[styles.loaderContainer, { height: containerHeight }]}>
        {/* Tačkice koje ostaju na mestu */}
        <Animated.View
          style={[
            styles.dot,
            {
              left: 50, // Prva tačkica - centrirana
              width: dotSize,
              height: dotSize,
              transform: [
                { scale: getDotScale() }
              ],
              opacity: getDotOpacity(),
              backgroundColor: primaryColor,
            },
          ]}
        />
        
        <Animated.View
          style={[
            styles.dot,
            {
              left: 100, // Druga tačkica - centar
              width: dotSize,
              height: dotSize,
              transform: [
                { scale: getDotScale() }
              ],
              opacity: getDotOpacity(),
              backgroundColor: primaryColor,
            },
          ]}
        />
        
        <Animated.View
          style={[
            styles.dot,
            {
              left: 150, // Treća tačkica - centrirana
              width: dotSize,
              height: dotSize,
              transform: [
                { scale: getDotScale() }
              ],
              opacity: getDotOpacity(),
              backgroundColor: primaryColor,
            },
          ]}
        />

        {/* Pin lokacije koji skače sa tačke na tačku */}
        <Animated.View
          style={[
            styles.pinContainer,
            {
              left: 50, // Početna pozicija - prva tačkica
              transform: [{ translateX: getPinPosition() }],
            },
          ]}
        >
          <Ionicons
            name="location"
            size={iconSize}
            color={primaryColor}
          />
        </Animated.View>
      </View>

      {showText && (
        <Text style={[styles.loadingText, { color: textColor }, textStyle]}>
          {text}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loaderContainer: {
    width: 200,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pinContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    top: 0, // Pin je direktno na tačkicama
  },
  dot: {
    position: 'absolute',
    borderRadius: 50,
    top: 50, // Tačkice su na sredini vertikalno
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default LocationLoader;
