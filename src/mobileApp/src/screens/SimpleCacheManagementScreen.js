import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../context/ThemeContext';
import simpleCacheService from '../services/simpleCacheService';
import { useTranslation } from 'react-i18next';

export default function SimpleCacheManagementScreen({ navigation }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [cacheInfo, setCacheInfo] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadCacheInfo = () => {
    setLoading(true);
    try {
      const info = simpleCacheService.getCacheInfo();
      setCacheInfo(info);
    } catch (error) {
      console.error('Error loading cache info:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearAllCache = () => {
    Alert.alert(
      'Obriši keš',
      'Da li ste sigurni da želite da obrišete sve keširane podatke? Ovo će ubrzati učitavanje aplikacije.',
      [
        { text: 'Otkaži', style: 'cancel' },
        {
          text: 'Obriši',
          style: 'destructive',
          onPress: () => {
            setRefreshing(true);
            try {
              simpleCacheService.clear();
              loadCacheInfo();
              Alert.alert('Uspešno', 'Keš je obrisan.');
            } catch (error) {
              Alert.alert('Greška', 'Greška pri brisanju keša.');
            } finally {
              setRefreshing(false);
            }
          }
        }
      ]
    );
  };

  const clearExpiredCache = () => {
    setRefreshing(true);
    try {
      simpleCacheService.clearExpired();
      loadCacheInfo();
      Alert.alert('Uspešno', 'Istekli keš je obrisan.');
    } catch (error) {
      Alert.alert('Greška', 'Greška pri brisanju isteklog keša.');
    } finally {
      setRefreshing(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('sr-RS');
  };

  const formatTTL = (ttl) => {
    const minutes = Math.floor(ttl / (1000 * 60));
    return `${minutes} min`;
  };

  useEffect(() => {
    loadCacheInfo();
  }, []);

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backButton}
          >
            <Icon name="arrow-left" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Upravljanje kešom
          </Text>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Cache Statistics */}
          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Statistika keša
            </Text>
            
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Icon name="database" size={24} color={theme.colors.primary} />
                <Text style={[styles.statNumber, { color: theme.colors.text }]}>
                  {cacheInfo.length}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Ukupno stavki
                </Text>
              </View>
              
              <View style={styles.statItem}>
                <Icon name="clock" size={24} color={theme.colors.primary} />
                <Text style={[styles.statNumber, { color: theme.colors.text }]}>
                  {cacheInfo.filter(item => !item.isExpired).length}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Aktivne stavke
                </Text>
              </View>
              
              <View style={styles.statItem}>
                <Icon name="alert-triangle" size={24} color="#FF6B6B" />
                <Text style={[styles.statNumber, { color: theme.colors.text }]}>
                  {cacheInfo.filter(item => item.isExpired).length}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Istekle stavke
                </Text>
              </View>
            </View>
          </View>

          {/* Cache Actions */}
          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Akcije
            </Text>
            
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
              onPress={clearExpiredCache}
              disabled={refreshing}
            >
              <Icon name="trash-2" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>
                {refreshing ? 'Brisanje...' : 'Obriši istekli keš'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#FF6B6B' }]}
              onPress={clearAllCache}
              disabled={refreshing}
            >
              <Icon name="trash" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>
                {refreshing ? 'Brisanje...' : 'Obriši sav keš'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Cache Items */}
          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Stavke u kešu
            </Text>
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                  Učitavanje...
                </Text>
              </View>
            ) : cacheInfo.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Icon name="database" size={48} color={theme.colors.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  Nema keširanih podataka
                </Text>
              </View>
            ) : (
              cacheInfo.map((item, index) => (
                <View key={index} style={[styles.cacheItem, { borderColor: theme.colors.border }]}>
                  <View style={styles.cacheItemHeader}>
                    <Text style={[styles.cacheItemKey, { color: theme.colors.text }]}>
                      {item.key}
                    </Text>
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: item.isExpired ? '#FF6B6B' : '#4CAF50' }
                    ]}>
                      <Text style={styles.statusText}>
                        {item.isExpired ? 'Istekao' : 'Aktivan'}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.cacheItemDetails}>
                    <Text style={[styles.cacheItemDetail, { color: theme.colors.textSecondary }]}>
                      Kreiran: {formatTimestamp(item.timestamp)}
                    </Text>
                    <Text style={[styles.cacheItemDetail, { color: theme.colors.textSecondary }]}>
                      TTL: {formatTTL(item.ttl)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 20,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
  },
  cacheItem: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  cacheItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cacheItemKey: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  cacheItemDetails: {
    gap: 4,
  },
  cacheItemDetail: {
    fontSize: 12,
  },
});
