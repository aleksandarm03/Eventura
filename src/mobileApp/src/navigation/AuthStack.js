import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "../context/ThemeContext";

// Import svih ekrana
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import EditPasswordScreen from "../screens/EditPasswordScreen";
import EditProfileScreen from "../screens/EditProfileScreen";
import EventDetails from "../screens/EventDetails";
import EventsScreen from "../screens/EventsScreen";
import PaymentScreen from "../screens/PaymentScreen";
import TicketScreen from "../screens/TicketScreen";
import WalletScreen from "../screens/WalletScreen";
import CalendarScreen from "../screens/CalendarScreen";
import TicketView from "../screens/TicketView"; 
import SplashScreen from "../screens/SplashScreen";
import PayCard from "../screens/PayCardScreen"; 
import ForbiddenScreen from '../screens/ForbiddenScreen';
import CartScreen from "../screens/CartScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import SettingsScreen from "../screens/SettingsScreen";
import InterestsScreen from "../screens/InterestsScreen";
import CitiesScreen from "../screens/CitiesScreen";
import FrequencyScreen from "../screens/FrequencyScreen";
import CompanionScreen from "../screens/CompanionScreen";
import MaxPriceScreen from "../screens/MaxPriceScreen";
import UserPreferencesScreen from "../screens/UserPreferencesScreen";
import TransactionsScreen from "../screens/TransactionsScreen";
import ThemeSettingsScreen from "../screens/ThemeSettingsScreen";
import LanguageScreen from "../screens/LanguageScreen";
import PrivacyPolicyScreen from "../screens/PrivacyPolicyScreen";
import AboutAppScreen from "../screens/AboutAppScreen";
import HelpScreen from "../screens/HelpScreen";
import DeactivateAccountScreen from "../screens/DeactivateAccountScreen";
import ForgotPasswordScreen from "../screens/ForgotPasswordScreen";
import OrganizerScannerScreen from "../screens/OrganizerScannerScreen";
import SimpleCacheManagementScreen from "../screens/SimpleCacheManagementScreen";
import FavoritesScreen from "../screens/FavoritesScreen";
import ChangeEmailScreen from "../screens/ChangeEmailScreen";
import ConfirmEmailChangeScreen from "../screens/ConfirmEmailChangeScreen";
import RevertEmailScreen from "../screens/RevertEmailScreen";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { theme } = useTheme();
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: "none",
        contentStyle: { backgroundColor: theme.colors.gradientMiddle },
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="EditPassword" component={EditPasswordScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="EventDetails" component={EventDetails} />
      <Stack.Screen name="Events" component={EventsScreen} />
      <Stack.Screen name="Payment" component={PaymentScreen} />
      <Stack.Screen name="Ticket" component={TicketScreen} />
      <Stack.Screen name="TicketView" component={TicketView} />
      <Stack.Screen name="Wallet" component={WalletScreen} />
      <Stack.Screen name="Calendar" component={CalendarScreen} />
      <Stack.Screen name="PayCard" component={PayCard} />
      <Stack.Screen name="Forbidden" component={ForbiddenScreen} />
      <Stack.Screen name="Cart" component={CartScreen}/>
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="InterestsScreen" component={InterestsScreen} />
      <Stack.Screen name="Cities" component={CitiesScreen} />
      <Stack.Screen name="Frequency" component={FrequencyScreen} />
      <Stack.Screen name="Companion" component={CompanionScreen} />
      <Stack.Screen name="MaxPrice" component={MaxPriceScreen} />
      <Stack.Screen name="UserPreferences" component={UserPreferencesScreen} />
      <Stack.Screen name="Transactions" component={TransactionsScreen} />
      <Stack.Screen name="Favorites" component={FavoritesScreen} />
      <Stack.Screen name="ThemeSettings" component={ThemeSettingsScreen} />
      <Stack.Screen name="LanguageScreen" component={LanguageScreen} />
      <Stack.Screen name="PrivacyPolicyScreen" component={PrivacyPolicyScreen} />
      <Stack.Screen name="AboutAppScreen" component={AboutAppScreen} />
      <Stack.Screen name="Help" component={HelpScreen} />
      <Stack.Screen name="DeactivateAccountScreen" component={DeactivateAccountScreen} />
      <Stack.Screen name="ForgotPasswordScreen" component={ForgotPasswordScreen} />
      <Stack.Screen name="OrganizerScanner" component={OrganizerScannerScreen} options={{ headerShown: true, title: 'Ticket Scanner' }} />
      <Stack.Screen name="ChangeEmail" component={ChangeEmailScreen} />
      <Stack.Screen name="ConfirmEmailChange" component={ConfirmEmailChangeScreen} />
      <Stack.Screen name="RevertEmail" component={RevertEmailScreen} />
    </Stack.Navigator>
  );
}
