import { StyleSheet, Dimensions, Platform } from "react-native";
import theme from "../theme/theme";

const { width, height } = Dimensions.get('window');

export default StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  topSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 60,
  },
  bottomSection: {
    paddingBottom: 32,
    width: "100%",
  },
  input: {
    borderRadius: 12,
    width: "100%",
    backgroundColor: '#2a2a3e',
    marginBottom: 16,
    color: '#ffffff',
    placeholderTextColor: 'rgba(255, 255, 255, 0.8)',
  },
  button: {
    width: "100%",
    paddingVertical: 4,
    borderRadius: 12,
  },
  // Animation styles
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
  formContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: height * 0.15,
  },
  buttonsContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "android" ? 48 : 32,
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
  loginButton: {
    backgroundColor: 'transparent',
  },
  guestButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#4A90E2',
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: Math.min(width * 0.045, 18),
    fontWeight: '600',
    zIndex: 1,
  },
  guestButtonText: {
    color: '#ffffff',
    fontSize: Math.min(width * 0.045, 18),
    fontWeight: '600',
    zIndex: 1,
  },
});
