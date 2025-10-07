import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { useTranslation } from "react-i18next";
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../context/UserContext';
import ratingService from '../services/ratingService';
/* INSTALIRATI: npm install react-native-vector-icons @expo/vector-icons react-native-side-menu */
const { width } = Dimensions.get('window');

const Sidebar = ({ onClose }) => {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { userData, clearUserData, isGuest } = useUser();
  const isOrganizer = userData?.uloga === 'ORGANIZATOR' || userData?.role === 'ORGANIZATOR';

  // Rating state
  const [averageRating, setAverageRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);
  const [userRating, setUserRating] = useState(null);
  const [hasRated, setHasRated] = useState(false);
  const userId = userData?.id;
  const [ratingExpanded, setRatingExpanded] = useState(false);

  // Cache profilnu sliku da se ne učitava ponovo
  const userImageSource = useMemo(() => {
    if (userData?.slika) {
      // Proveri da li je base64 string i dodaj prefiks ako je potreban
      let imageUri = userData.slika;
      if (imageUri && !imageUri.startsWith('data:image') && !imageUri.startsWith('http')) {
        imageUri = `data:image/jpeg;base64,${imageUri}`;
      }
      return { uri: imageUri };
    }
    return require('../../assets/profil-image.jpg');
  }, [userData]);

  // Load rating data
  useEffect(() => {
    let isActive = true;
    const load = async () => {
      try {
        const [avg, count] = await Promise.all([
          ratingService.getAverageRating().catch(() => 0),
          ratingService.getRatingsCount().catch(() => 0)
        ]);
        if (!isActive) return;
        setAverageRating(Number(avg || 0).toFixed(1));
        setTotalRatings(Number(count || 0));
        if (userId) {
          try {
            const r = await ratingService.getUserRating(userId);
            if (!isActive) return;
            if (r && typeof r.value === 'number') {
              setUserRating(r.value);
              setHasRated(true);
            } else {
              setUserRating(null);
              setHasRated(false);
            }
          } catch {}
        } else {
          setUserRating(null);
          setHasRated(false);
        }
      } catch {}
    };
    load();
    return () => { isActive = false; };
  }, [userId]);

  const handleRate = async (value) => {
    if (!userId) {
      onClose?.();
      navigation.navigate('Login');
      return;
    }
    try {
      await ratingService.setUserRating(userId, value);
      setUserRating(value);
      setHasRated(true);
      const [avg, count] = await Promise.all([
        ratingService.getAverageRating().catch(() => averageRating),
        ratingService.getRatingsCount().catch(() => totalRatings)
      ]);
      setAverageRating(Number(avg || 0).toFixed(1));
      setTotalRatings(Number(count || 0));
    } catch (e) {}
  };

  const handleResetRating = async () => {
    if (!userId) return;
    try {
      await ratingService.deleteUserRating(userId);
      setUserRating(null);
      setHasRated(false);
      const [avg, count] = await Promise.all([
        ratingService.getAverageRating().catch(() => averageRating),
        ratingService.getRatingsCount().catch(() => totalRatings)
      ]);
      setAverageRating(Number(avg || 0).toFixed(1));
      setTotalRatings(Number(count || 0));
    } catch (e) {}
  };

  const menuItems = [
    {
      icon: 'camera',
      text: t('menu.scanner'),
      onPress: () => {
        navigation.navigate('OrganizerScanner');
        onClose();
      }
    },
    {
      icon: 'bell',
      text: t("user.notifications"),
      onPress: () => {
        navigation.navigate("Notifications");
        onClose();
      }
    },
    {
      icon: 'heart',
      text: t("events.favorites"),
      onPress: () => {
        navigation.navigate("Favorites");
        onClose();
      }
    },
    // Uklonjena stavka 'Način plaćanja' (icon: 'credit-card')
    {
      icon: 'dollar-sign',
      text: t("user.transactions"),
      onPress: () => {
        navigation.navigate("Transactions");
        onClose();
      }
    },
    {
      icon: 'settings',
      text: t("user.settings"),
      onPress: () => {
        onClose();
        navigation.navigate("Settings");
      }
    },
    {
      icon: 'log-out',
      text: t("user.logout"),
      onPress: async () => {
        try {
          // Obriši token
          await AsyncStorage.removeItem('token');
          // Obriši korisničke podatke iz Context-a
          clearUserData();
          onClose();
          navigation.navigate("Login");
        } catch (error) {
          console.error('Error during logout:', error);
        }
      }
    }
  ];

  if (isGuest) {
    return (
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.container}
      >
        <ScrollView style={styles.scrollView}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Icon name="x" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={{alignItems:'center', marginTop: 40}}>
            <Icon name="user" size={60} color="#fff" />
            <Text style={{color:'#fff', fontSize:18, marginTop:10, marginBottom:20}}>
              {t("login.loginForMoreOptions")}
            </Text>
            <TouchableOpacity onPress={() => { onClose(); navigation.navigate('Login'); }} style={{backgroundColor:'#fff', padding:12, borderRadius:8, marginBottom:10}}>
              <Text style={{color:'#16213e', fontWeight:'bold'}}>{t("login.login")}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { onClose(); navigation.navigate('Register'); }} style={{backgroundColor:'#fff', padding:12, borderRadius:8}}>
              <Text style={{color:'#16213e', fontWeight:'bold'}}>{t("login.register")}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#1a1a2e', '#16213e', '#0f3460']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView}>
        {/* Header za zatvaranje sidebar-a */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Icon name="x" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Profil sa pravim podacima */}
        <View style={styles.profileSection}>
          {userImageSource ? (
                         <Image
               source={userImageSource}
               style={styles.userImage}
               resizeMode="cover"
               // Dodaj cache da se ne učitava ponovo
               cachePolicy="memory-disk"
             />
                     ) : (
                                                       <Image
                 source={require('../../assets/profil-image.jpg')}
                 style={styles.userImage}
                 resizeMode="cover"
               />
           )}
          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {userData ? `${userData.ime} ${userData.prezime}` : t("user.name")}
            </Text>
            <Text style={styles.userEmail}>
              {userData?.email || t("user.email")}
            </Text>
            {userData?.grad && (
              <Text style={styles.userLocation}>
                {userData.grad}
              </Text>
            )}
          </View>
          <TouchableOpacity 
            onPress={() => {
              onClose();
              navigation.navigate("EditProfile");
            }} 
            style={styles.editProfileButton}
          >
            <Text style={styles.editProfileText}>{t("user.editProfile")}</Text>
          </TouchableOpacity>
        </View>

        {/* Meni opcije */}
        <View style={styles.menuContainer}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={item.onPress}
            >
              <Icon name={item.icon} size={20} color="#fff" />
              <Text style={styles.menuText}>{item.text}</Text>
              <Icon name="chevron-right" size={16} color="#fff" style={styles.arrow} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Rate Us */}
        <View style={styles.ratingContainer}>
          <TouchableOpacity style={styles.ratingHeader} onPress={() => setRatingExpanded(prev => !prev)}>
            <Text style={styles.ratingTitle}>{t('rateUs.title')}</Text>
            <Icon name={ratingExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#fff" />
          </TouchableOpacity>
          {ratingExpanded && (
            <>
              <View style={styles.ratingStarsRow}>
                <Text style={styles.star}>{'★'.repeat(Math.floor(Number(averageRating)))}</Text>
                {Number(averageRating) - Math.floor(Number(averageRating)) >= 0.5 && (
                  <Text style={styles.halfStar}>★</Text>
                )}
                <Text style={styles.emptyStars}>{'★'.repeat(5 - Math.ceil(Number(averageRating)))}</Text>
                <Text style={styles.avgText}>{averageRating}/5.0</Text>
                <Text style={styles.countText}>({totalRatings})</Text>
              </View>
              <View style={styles.interactiveRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    onPress={() => !hasRated && handleRate(star)}
                    disabled={hasRated}
                    style={styles.starButton}
                  >
                    <Text style={[
                      styles.starIcon,
                      (userRating || 0) >= star ? styles.starFilled : styles.starEmpty
                    ]}>★</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {hasRated && (
                <TouchableOpacity onPress={handleResetRating} style={styles.resetBtn}>
                  <Text style={styles.resetText}>Promeni ocenu</Text>
                </TouchableOpacity>
              )}
              {!userId && (
                <Text style={styles.loginHint}>Prijavite se da biste ocenili</Text>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    width: width * 0.8,
    height: '100%',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: 50,
    paddingRight: 20,
    paddingBottom: 20,
  },
  closeButton: {
    padding: 8,
  },
  profileSection: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  userImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 15,
  },
  userInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
    marginBottom: 3,
  },
  userLocation: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.6,
  },
  editProfileButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  editProfileText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  menuContainer: {
    paddingHorizontal: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginBottom: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
  },
  menuText: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 15,
    flex: 1,
  },
  arrow: {
    marginLeft: 'auto',
  },
  ratingContainer: {
    marginTop: 16,
    marginHorizontal: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 14,
  },
  ratingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  ratingStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  star: { color: '#f6b817', fontSize: 16 },
  halfStar: { color: '#f6b817', opacity: 0.6, fontSize: 16 },
  emptyStars: { color: '#888', fontSize: 16 },
  avgText: { color: '#ddd', marginLeft: 8, fontSize: 12 },
  countText: { color: '#aaa', marginLeft: 6, fontSize: 12 },
  interactiveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 4,
  },
  starButton: {
    flex: 1,
    alignItems: 'center',
  },
  starIcon: {
    fontSize: 28,
  },
  starFilled: {
    color: '#f6b817',
  },
  starEmpty: {
    color: '#666',
  },
  resetBtn: {
    marginTop: 10,
    alignSelf: 'flex-end',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
  resetText: { color: '#fff', fontSize: 12 },
  loginHint: { color: '#ccc', fontSize: 12, marginTop: 8 }
});

export default Sidebar; 