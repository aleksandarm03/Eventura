import "react-native-gesture-handler";
import React from "react";
import "./src/i18n/i18n"; 
import { Provider as PaperProvider } from "react-native-paper";
import { NavigationContainer } from "@react-navigation/native";
import AppNavigator from "./src/navigation/AuthStack";
import { UserProvider } from "./src/context/UserContext";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { View, ActivityIndicator } from 'react-native';
import ToastManager from "./src/components/ToastManager";
import * as Linking from 'expo-linking';

// Override console.error da filtrira očekivane SignalR greške
const originalConsoleError = console.error;
console.error = (...args) => {
    const message = args.join(' ');
    if (message.includes('Connection disconnected with error') || 
        message.includes('Server returned an error on close')) {
        return; // Ne logujemo očekivane greške
    }
    originalConsoleError.apply(console, args);
};

function AppContent() {
  const { theme, isLoading } = useTheme();
  
  // Prikaži loading spinner dok se tema učitava
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff' }}>
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  }

  // Deep linking konfiguracija
  const linking = {
    prefixes: [Linking.createURL('/')],
    config: {
      screens: {
        ConfirmEmailChange: {
          path: 'confirm-email-change',
          parse: {
            token: (token) => token,
          },
        },
        RevertEmail: {
          path: 'revert-email',
          parse: {
            token: (token) => token,
            oldEmail: (oldEmail) => oldEmail,
            userId: (userId) => userId,
          },
        },
      },
    },
  };
  
  return (
    <PaperProvider theme={theme}>
      <NavigationContainer linking={linking}>
        <AppNavigator />
        <ToastManager />
      </NavigationContainer>
    </PaperProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <UserProvider>
          <AppContent />
        </UserProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
