import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Pressable, Text, Platform, Animated, Dimensions } from 'react-native';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';  
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from "react-i18next";
import { useUser } from '../context/UserContext';

import stylesGuest from '../screens/guestStyles';

const TABS = [
  { key: 'Events', icon: <Ionicons name="calendar" size={26} color="#fff" />, label: 'footer.events', route: 'Events' },
  { key: 'Ticket', icon: <MaterialCommunityIcons name="ticket-confirmation" size={26} color="#fff" />, label: 'footer.tickets', route: 'Ticket' },
  { key: 'Payment', icon: <Ionicons name="card" size={30} color="#fff" />, label: 'footer.payment', route: 'Payment' },
  { key: 'Cart', icon: <MaterialIcons name="shopping-cart" size={26} color="#fff" />, label: 'footer.cart', route: 'Cart' },
];

const { width } = Dimensions.get('window');

const MeniFooter = () => {
  const { t } = useTranslation();
  const { isGuest } = useUser();

  const navigation = useNavigation();
  const route = useRoute();
  const anims = useRef(TABS.map(() => new Animated.Value(0))).current;

  const insets = useSafeAreaInsets();

  const [showGuestOverlay, setShowGuestOverlay] = useState(false);

  const handleGuest = ({ routeName, params }) => {
    if (isGuest && routeName !== 'Events') {
      setShowGuestOverlay(true);
      return;
    }
    navigation.navigate(routeName, params);
  };

  useEffect(() => {
    TABS.forEach((tab, idx) => {
      const isActive = route.name === tab.route;
      Animated.spring(anims[idx], {
        toValue: isActive ? 1 : 0,
        useNativeDriver: true,
        friction: 7,
        tension: 80,
      }).start();
    });
  }, [route.name]);

  const activeIdx = TABS.findIndex(tab => tab.route === route.name);
  const tabWidth = width / TABS.length;
  const floatingLeft = activeIdx * tabWidth + tabWidth / 2 - 28;

  return (
    <>
      <SafeAreaView style={styles.footerWrapper} edges={['left', 'right', 'bottom']}>
        <View style={styles.absoluteContainer} pointerEvents="box-none">
          {activeIdx !== -1 && (
            <Animated.View
              style={[
                styles.floatingCircleContainer,
                {
                  left: floatingLeft,
                  marginTop: -28,
                  transform: [
                    { translateY: anims[activeIdx].interpolate({ inputRange: [0, 1], outputRange: [0, -28] }) },
                    { scale: anims[activeIdx].interpolate({ inputRange: [0, 1], outputRange: [1, 1.28] }) },
                  ],
                },
              ]}
              pointerEvents="box-none"
            >
              <LinearGradient
                colors={['#1a1a2e', '#16213e', '#0f3460']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.floatingCircle}
              >
                {TABS[activeIdx].icon}
              </LinearGradient>
            </Animated.View>
          )}

          <LinearGradient
            colors={['#1a1a2e', '#16213e', '#0f3460']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.footer}
          >
            {TABS.map((tab, idx) => {
              const isActive = route.name === tab.route;
              if (isActive) {
                return <View key={tab.key} style={styles.prorez} pointerEvents="none" />;
              }
              return (
                <Pressable
                  key={tab.key}
                  style={styles.item}
                  onPress={() =>
                    handleGuest({
                      routeName: tab.route,
                    })
                  }
                >
                  <View>
                    {tab.icon}
                  </View>
                  <Text style={styles.label}>{t(tab.label)}</Text>
                </Pressable>
              );
            })}
          </LinearGradient>
        </View>

        {showGuestOverlay && (
          <View style={stylesGuest.overlay1}>
            <View style={stylesGuest.modalContent}>
              <Text style={stylesGuest.modalText}>
                {t('guest.text1')}
                {'\n'}
                {t('guest.text2')}
              </Text>

              <View style={stylesGuest.buttonRow}>
                <Pressable style={stylesGuest.button} onPress={() => setShowGuestOverlay(false)}>
                  <Text style={stylesGuest.buttonText}>{t('guest.close')}</Text>
                </Pressable>
                <Pressable style={[stylesGuest.button, stylesGuest.primaryButton]} onPress={() => navigation.navigate('Login')}>
                  <Text style={stylesGuest.buttonText}>{t('guest.login')}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </SafeAreaView>

      {/* Ovaj LinearGradient popunjava prostor ispod sistemskih dugmića */}
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
            height: insets.bottom,
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
    }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  footerWrapper: {
    backgroundColor: 'transparent',
    alignItems: 'stretch',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    width: '100%',
    pointerEvents: 'box-none',
  },
  absoluteContainer: {
    width: '100%',
    height: 1000,
    position: 'relative',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: 80,
    width: '100%',
    marginBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 10,
    paddingHorizontal: 18,
    paddingTop: 18,
    overflow: 'visible',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
    position: 'relative',
  },
  label: {
    fontSize: 13,
    color: '#fff',
    marginTop: 2,
    fontWeight: '600',
  },
  floatingCircleContainer: {
    position: 'absolute',
    bottom: 0,
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    marginTop: -28,
  },
  floatingCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 12,
  },
  prorez: {
    flex: 1,
    height: 28,
    backgroundColor: 'transparent',
  },
});

export default MeniFooter;
