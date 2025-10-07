import { StyleSheet, Dimensions, Platform } from "react-native";
import theme from "../theme/theme";

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  topSection: {
    justifyContent: "flex-end",
    alignItems: "center",
    paddingBottom: 80,
  },
  bottomSection: {
    width: "100%",
    paddingBottom: 32,
  },
  input: {
    width: "100%",
    backgroundColor: '#2a2a3e',
    marginBottom: 16,
    borderRadius: 12,
    color: '#ffffff',
    placeholderTextColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  passwordContainer: {
    position: 'relative',
    width: "100%",
    marginBottom: 16,
  },
  eyeIcon: {
    position: 'absolute',
    right: 16,
    top: 12,
    zIndex: 1,
  },
  button: {
    width: "100%",
    paddingVertical: 4,
    borderRadius: 12,
  },
  // User Type Selection Styles
  userTypeContainer: {
    width: "100%",
    marginBottom: 16,
    backgroundColor: '#2a2a3e',
    borderRadius: 12,
    padding: 16,
  },
  userTypeLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  radioContainer: {
    width: "100%",
  },
  radioLabel: {
    color: '#ffffff',
    fontSize: 14,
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
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonsContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "android" ? 48 : 32,
  },
  registerButton: {
    backgroundColor: 'transparent',
    overflow: 'hidden',
    elevation: 0,
    shadowOpacity: 0,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  buttonGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
  },
  registerButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default styles;
