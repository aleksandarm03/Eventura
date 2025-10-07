import React from 'react';
import { View, StyleSheet, Modal } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import LocationLoader from './LocationLoader';

const LoadingOverlay = ({ 
  visible = false, 
  size = 'large', 
  text = 'Učitavanje...',
  showText = true,
  transparent = true,
  onRequestClose = null
}) => {
  const { theme } = useTheme();
  const backgroundColor = transparent ? 'rgba(0, 0, 0, 0.5)' : theme?.colors?.background || '#fff';

  return (
    <Modal
      visible={visible}
      transparent={transparent}
      animationType="fade"
      onRequestClose={onRequestClose}
    >
      <View style={[styles.overlay, { backgroundColor }]}>
        <View style={styles.loaderContainer}>
          <LocationLoader
            size={size}
            text={text}
            showText={showText}
            containerStyle={styles.locationLoaderContainer}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 30,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  locationLoaderContainer: {
    minWidth: 120,
    minHeight: 120,
  },
});

export default LoadingOverlay;
