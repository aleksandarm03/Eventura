import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import config from '../config';
import signalRService from '../services/signalRService';

const UserContext = createContext();

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error('useUser must be used within a UserProvider');
  return context;
};

export const UserProvider = ({ children }) => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [token, setToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [isConnectingSignalR, setIsConnectingSignalR] = useState(false);

  const userDataRef = useRef(null);

  // ---------------- TOKEN LOGIKA ----------------
  const updateToken = async (newToken, newRefreshToken = null) => {
    try {
      setToken(newToken);
      await AsyncStorage.setItem('token', newToken);
      if (newRefreshToken) {
        setRefreshToken(newRefreshToken);
        await AsyncStorage.setItem('refreshToken', newRefreshToken);
      }
    } catch (err) {
      console.error('Error updating token:', err);
    }
  };

  const refreshAccessToken = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedRefresh = await AsyncStorage.getItem('refreshToken');
      if (!storedToken || !storedRefresh) return null;

      const response = await fetch(`${config.BASE_URL}/api/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: storedToken, refreshToken: storedRefresh }),
      });

      if (!response.ok) throw new Error('Failed to refresh token');

      const data = await response.json();
      await updateToken(data.token, data.refreshToken);
      return data.token;
    } catch (err) {
      console.error('Refresh token failed:', err);
      await clearUserData();
      return null;
    }
  };

  // --------------- CENTRALIZOVANI FETCH ----------------
  const authFetch = async (url, options = {}, retry = true) => {
    const storedToken = await AsyncStorage.getItem('token');
    const headers = { ...options.headers, Authorization: `Bearer ${storedToken}` };
    const response = await fetch(url, { ...options, headers });

    if (response.status === 401 && retry) {
      const newToken = await refreshAccessToken();
      if (!newToken) throw new Error('Unauthorized, token refresh failed');
      return authFetch(url, options, false);
    }

    return response;
  };

  // ---------------- KORISNIK ----------------
  const fetchUserData = async (forceRefresh = false) => {
    try {
      if (userData && !forceRefresh && isInitialized) return;

      setLoading(true);
      setError('');

      const storedToken = await AsyncStorage.getItem('token');
      setToken(storedToken);
      if (!storedToken) {
        setIsGuest(true);
        setLoading(false);
        setIsInitialized(true);
        return;
      }

      setIsGuest(false);
      await AsyncStorage.removeItem('guestMode');

      const response = await authFetch(`${config.BASE_URL}/api/user/me`);
      if (!response.ok) throw new Error('Greška pri dohvatanju podataka o korisniku');

      const user = await response.json();
      setUserData(user);
      userDataRef.current = user;

      // SignalR konekcija
      if (user && !signalRService.isConnectionActive() && !isConnectingSignalR) {
        connectToSignalR(storedToken, user.id).catch(console.error);
      }
    } catch (err) {
      console.error('fetchUserData error:', err);
      setError('Greška pri učitavanju podataka');
    } finally {
      setLoading(false);
      setIsInitialized(true);
    }
  };

  // ---------------- SIGNALR ----------------
  const connectToSignalR = async (authToken, userId) => {
    try {
      if (signalRService.isConnectionActive() || isConnectingSignalR) return;
      setIsConnectingSignalR(true);
      await signalRService.connect(authToken);
      await signalRService.joinUserGroup(userId);
    } catch (err) {
      console.error('SignalR connect failed:', err);
    } finally {
      setIsConnectingSignalR(false);
    }
  };

  const disconnectFromSignalR = async () => {
    try {
      if (signalRService.isConnectionActive()) {
        if (userDataRef.current) await signalRService.leaveUserGroup(userDataRef.current.id);
        signalRService.disconnect();
      }
    } catch (err) {
      console.error('SignalR disconnect failed:', err);
    }
  };

  // ---------------- UPDATE / CLEAR ----------------
  const updateUserData = async (updateData) => {
    try {
      setError('');
      const response = await authFetch(`${config.BASE_URL}/api/user/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      });
      if (!response.ok) throw new Error('Greška pri ažuriranju podataka');
      const updatedUser = await response.json();
      setUserData(updatedUser);
      return true;
    } catch (err) {
      console.error('updateUserData error:', err);
      setError('Greška pri čuvanju podataka');
      return false;
    }
  };

  const clearUserData = async () => {
    try {
      await disconnectFromSignalR();
      setUserData(null);
      userDataRef.current = null;
      setToken(null);
      setRefreshToken(null);
      setIsConnectingSignalR(false);
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('refreshToken');
      await AsyncStorage.removeItem('user');
    } catch (err) {
      console.error('clearUserData error:', err);
    }
  };

  const reloadUserData = async () => await fetchUserData(true);

  const signInAsGuest = async () => {
    setIsGuest(true);
    setUserData(null);
    userDataRef.current = null;
    setIsInitialized(true);
    setLoading(false);
    await AsyncStorage.setItem('guestMode', 'true');
  };

  // ---------------- APP STATE ----------------
  useEffect(() => {
    const loadGuestMode = async () => {
      const guest = await AsyncStorage.getItem('guestMode');
      if (guest === 'true') signInAsGuest();
      else fetchUserData();
    };

    loadGuestMode();

    const handleAppStateChange = async (nextAppState) => {
      if (nextAppState === 'active') {
        const storedToken = await AsyncStorage.getItem('token');
        if (!signalRService.isConnectionActive() && storedToken && userDataRef.current && isInitialized) {
          await connectToSignalR(storedToken, userDataRef.current.id);
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [isInitialized, isConnectingSignalR]);

  useEffect(() => { userDataRef.current = userData; }, [userData]);

  useEffect(() => {
    const handleReconnected = () => { setIsConnectingSignalR(false); };
    signalRService.addListener('reconnected', handleReconnected);
    return () => signalRService.removeListener('reconnected', handleReconnected);
  }, []);

  // ---------------- PROVIDER VALUE ----------------
  const value = {
    userData,
    setUserData,
    loading,
    error,
    isInitialized,
    isGuest,
    token,
    refreshToken,
    fetchUserData,
    updateUserData,
    clearUserData,
    reloadUserData,
    signInAsGuest,
    updateToken,
    refreshAccessToken,
    authFetch, // koristimo za sve fetch pozive prema backendu
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
