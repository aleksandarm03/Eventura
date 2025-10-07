import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import LottieView from 'lottie-react-native';

const ForbiddenScreen = () => {
  return (
    <View style={styles.container}>
      <LottieView
        source={require('../../assets/lock.json')}
        autoPlay
        loop
        style={{ width: 220, height: 220 }}
      />
      <Text style={styles.text}>Nemate dozvolu za pristup ovoj stranici.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  text: {
    marginTop: 24,
    fontSize: 20,
    color: '#333',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default ForbiddenScreen; 