import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../context/UserContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import styles from './notificationsStyles';
import { Ionicons } from '@expo/vector-icons';
// import moment from 'moment';
// import 'moment/locale/sr';
import API_CONFIG from '../config.js';
import { useTranslation } from 'react-i18next';
import { LinearGradient } from 'expo-linear-gradient';

const NotificationsScreen = () => {
  const { t, i18n } = useTranslation();
  const { userData, isGuest } = useUser();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();

  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState([]);
  const [readNotifications, setReadNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [activeTab, setActiveTab] = useState('unread');

  // useEffect(() => {
  //   moment.locale(i18n.language);
  // }, [i18n.language]);

  // Funkcija za formatiranje datuma u dd.mm.yyyy format
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${day}.${month}.${year}. ${hours}:${minutes}`;
  };

  const getUserId = () => {
    const id = userData?.id || userData?._id?.$oid || userData?._id || null;
    return id;
  };

  useEffect(() => {
    if (!isGuest && userData) {
      fetchNotifications();
    } else {
      setLoading(false);
    }
  }, [userData, isGuest]);

  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route.params]);

  const fetchNotifications = async () => {
    const userId = getUserId();
    if (!userId) {
      Alert.alert(t('notifications.error'), t('notifications.unknownUserId'));
      setLoading(false);
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(
        `${API_CONFIG.BASE_URL}/api/Notification/user-notifications/${userId}`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
          },
        }
      );

      if (!res.ok)
        throw new Error(t('notifications.serverError', { status: res.status }));

      const data = await res.json();

      if (!Array.isArray(data))
        throw new Error(t('notifications.invalidDataFormat'));

      const mapped = data
        .filter((item) => item != null)
        .map((item) => ({
          id: item.id || item.Id || item._id?.$oid,
          eventId: item.eventId,
          title: item.naziv || t('notifications.notificationDefaultTitle'),
          content: item.tekst,
          sentAt: item.datumSlanja,
          isRead: item.isRead,
        }));

      const sorted = mapped.sort(
        (a, b) => new Date(b.sentAt) - new Date(a.sentAt)
      );

      setNotifications(sorted);
      setUnreadNotifications(sorted.filter((n) => !n.isRead));
      setReadNotifications(sorted.filter((n) => n.isRead));
    } catch (err) {
      Alert.alert(t('notifications.error'), t('notifications.fetchError'));
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    const userId = getUserId();

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadNotifications((prev) => prev.filter((n) => n.id !== id));
    setReadNotifications((prev) => [
      ...prev,
      notifications.find((n) => n.id === id)?.isRead
        ? null
        : { ...notifications.find((n) => n.id === id), isRead: true },
    ].filter(Boolean));

    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/Notification/${id}/mark-read`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: token ? `Bearer ${token}` : '',
          },
          body: JSON.stringify({ userId }),
        }
      );

      if (response.ok) {
        // Refresh notifikacije da osiguramo da se stanje sinhronizuje sa bazom
        await fetchNotifications();
      }
    } catch (err) {
      console.log(t('notifications.updateError'), err);
    }
  };

  const markAsUnread = async (id) => {
    const userId = getUserId();

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: false } : n))
    );
    setReadNotifications((prev) => prev.filter((n) => n.id !== id));
    setUnreadNotifications((prev) => [
      ...prev,
      notifications.find((n) => n.id === id)?.isRead === false
        ? null
        : { ...notifications.find((n) => n.id === id), isRead: false },
    ].filter(Boolean));

    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/Notification/${id}/mark-unread`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: token ? `Bearer ${token}` : '',
          },
          body: JSON.stringify({ userId }),
        }
      );

      if (response.ok) {
        // Refresh notifikacije da osiguramo da se stanje sinhronizuje sa bazom
        await fetchNotifications();
      }
    } catch (err) {
      console.log(t('notifications.updateError'), err);
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      const userId = getUserId();
      const token = await AsyncStorage.getItem('token');
      
      // Koristi soft delete - označi kao obrisanu
      const res = await fetch(
        `${API_CONFIG.BASE_URL}/api/Notification/${notificationId}/mark-deleted`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: token ? `Bearer ${token}` : '',
          },
          body: JSON.stringify({ userId }),
        }
      );

      if (!res.ok) throw new Error(t('notifications.deleteError'));

      // Ukloni iz lokalnog stanja
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      setUnreadNotifications((prev) =>
        prev.filter((n) => n.id !== notificationId)
      );
      setReadNotifications((prev) =>
        prev.filter((n) => n.id !== notificationId)
      );
    } catch (err) {
      Alert.alert(t('notifications.error'), t('notifications.deleteFailed'));
      console.error(err);
    }
  };

  const renderItem = ({ item }) => (
    <View
      style={[
        styles.item,
        item.isRead
          ? { backgroundColor: theme.colors.surface } // tamno plava za pročitane
          : { backgroundColor: theme.colors.card } // svetlija plava za nepročitane
      ]}
    >
      <TouchableOpacity
        style={{ flex: 1 }}
        onPress={() => {
          if (!item.isRead) markAsRead(item.id);
          setSelectedNotification(item);
          setModalVisible(true);
        }}
      >
        <Text
          style={[
            styles.date,
            { color: theme.colors.textSecondary },
            !item.isRead && { fontWeight: 'bold', color: theme.colors.text }
          ]}
        >
          {formatDate(item.sentAt)}
        </Text>

        <Text
          style={[
            styles.content,
            { color: theme.colors.text },
            !item.isRead && { fontWeight: 'bold' }
          ]}
        >
          {item.title}
        </Text>

        <TouchableOpacity
          onPress={() =>
            item.isRead ? markAsUnread(item.id) : markAsRead(item.id)
          }
        >
          <Text style={{ color: theme.colors.primary, marginTop: 4 }}>
            {item.isRead
              ? t('notifications.markAsUnread')
              : t('notifications.markAsRead')}
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() =>
          Alert.alert(
            t('notifications.confirmation'),
            t('notifications.deleteConfirmation'),
            [
              { text: t('notifications.cancel'), style: 'cancel' },
              {
                text: t('notifications.delete'),
                style: 'destructive',
                onPress: () => deleteNotification(item.id),
              },
            ]
          )
        }
        style={styles.deleteButton}
      >
        <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
      </TouchableOpacity>
    </View>
  );

  if (isGuest) {
    return (
      <LinearGradient colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]} style={{ flex: 1 }}>
        <View
          style={[
            styles.container,
            { justifyContent: 'center', alignItems: 'center' },
          ]}
        >
          <Ionicons name="lock-closed-outline" size={100} color={theme.colors.text} />
          <Text style={{ color: theme.colors.text, fontSize: 18, marginTop: 12 }}>
            {t('notifications.loginRequired')}
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            style={{ marginTop: 20 }}
          >
            <Text style={{ color: theme.colors.primary, textDecorationLine: 'underline' }}>
              {t('notifications.login')}
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]} style={{ flex: 1 }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>{t('notifications.title')}</Text>
        </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 10 }}>
                 <TouchableOpacity
           style={[
             styles.tabButton,
             { flex: 1, marginRight: 5 },
             activeTab === 'unread' && styles.activeTab,
           ]}
           onPress={() => setActiveTab('unread')}
         >
           <Text style={[
             styles.tabText, 
             { color: activeTab === 'unread' ? theme.colors.text : theme.colors.textSecondary }
           ]}>
             {t('notifications.unread')}
           </Text>
         </TouchableOpacity>
         <TouchableOpacity
           style={[
             styles.tabButton,
             { flex: 1, marginLeft: 5 },
             activeTab === 'read' && styles.activeTab,
           ]}
           onPress={() => setActiveTab('read')}
         >
           <Text style={[
             styles.tabText, 
             { color: activeTab === 'read' ? theme.colors.text : theme.colors.textSecondary }
           ]}>
             {t('notifications.read')}
           </Text>
         </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={theme.colors.primary} />
      ) : activeTab === 'unread'
        ? unreadNotifications.length === 0
          ? (
            <Text style={[styles.noNotifications, { color: theme.colors.textSecondary }]}>
              {t('notifications.noUnread')}
            </Text>
          )
          : (
            <FlatList
              data={unreadNotifications}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              contentContainerStyle={{ paddingBottom: 16, marginTop: 20 }}
              refreshing={loading}
              onRefresh={fetchNotifications}
            />
          )
        : readNotifications.length === 0
          ? (
            <Text style={[styles.noNotifications, { color: theme.colors.textSecondary }]}>
              {t('notifications.noRead')}
            </Text>
          )
          : (
            <FlatList
              data={readNotifications}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              contentContainerStyle={{ paddingBottom: 16, marginTop: 20 }}
              refreshing={loading}
              onRefresh={fetchNotifications}
            />
          )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.gradientMiddle }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              {selectedNotification?.title}
            </Text>
            <Text style={[styles.modalDate, { color: theme.colors.textSecondary }]}>
              {selectedNotification &&
                formatDate(selectedNotification.sentAt)}
            </Text>
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
              {selectedNotification?.content}
            </Text>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => setModalVisible(false)}
            >
              <Text style={[styles.closeButtonText, { color: theme.colors.onPrimary }]}>
                {t('notifications.close')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      </View>
    </LinearGradient>
  );
};

export default NotificationsScreen;
