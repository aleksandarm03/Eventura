import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { LinearGradient } from 'expo-linear-gradient';

import styles from './transactionsStyles';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import ForbiddenScreen from './ForbiddenScreen';
import apiService from '../services/apiService';
import Navbar from '../components/Navbar';
import BalanceChart from '../components/BalanceChart';
import LocationLoader from '../components/LocationLoader';

export default function TransactionsScreen({ navigation }) {
    const { t } = useTranslation();
    const { isGuest, userData } = useUser();
    const { theme } = useTheme();

    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [currentBalance, setCurrentBalance] = useState(0);
    const [lastFetchTime, setLastFetchTime] = useState(null);

    const fetchTransactions = async (forceRefresh = false) => {
        if (!userData?.id) return;

        const now = Date.now();
        const fiveMinutes = 5 * 60 * 1000;

        if (!forceRefresh && lastFetchTime && (now - lastFetchTime) < fiveMinutes) {
            setLoading(false);
            return;
        }

        try {
            const data = await apiService.fetchWithAuth(`/api/Transaction/user/${userData.id}`);
            setTransactions(data || []);
            setLastFetchTime(now);
        } catch (error) {
            console.error(t('transactions.error.fetchErrorLog'), error);
            Alert.alert(t('transactions.error.title'), t('transactions.error.fetchError'));
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchTransactions(true);
        setRefreshing(false);
    };

    const calculateCurrentBalance = (transactions) => {
        return transactions.reduce((balance, tx) => {
            if (tx.status === 'SUCCESS' && tx.amount != null) return balance + Number(tx.amount);
            return balance;
        }, 0);
    };

    const formatDate = (dateString) => {
        if (!dateString) return t('transactions.unknownDate');
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return t('transactions.unknownDate');
        return date.toLocaleDateString('sr-RS', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatAmount = (amount) => {
        if (amount == null || isNaN(amount)) return `0 ${t('transactions.amount')}`;
        return `${Number(amount).toLocaleString('sr-RS')} ${t('transactions.amount')}`;
    };

    useEffect(() => { fetchTransactions(); }, [userData?.id]);
    useEffect(() => { setCurrentBalance(calculateCurrentBalance(transactions)); }, [transactions]);

    if (isGuest) return <ForbiddenScreen />;

    if (loading) {
        return (
            <LinearGradient colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]} style={styles.container}>
                <SafeAreaView style={{ flex: 1 }} edges={['left', 'right', 'bottom']}>
                    <Navbar navigation={navigation} />
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <LocationLoader 
                            size="large" 
                            text={t('transactions.loading')} 
                            containerStyle={{ justifyContent: 'center', alignItems: 'center' }}
                        />
                    </View>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    const renderHeader = () => (
        <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginHorizontal: 20,
            marginTop: 10,
        }}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 5 }}>
                <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
            </TouchableOpacity>

            <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={[styles.balanceLabel, { color: theme.colors.text }]}>{t('transactions.currentBalance')}</Text>
                <Text style={[styles.balanceAmount, { color: theme.colors.text }]}>{formatAmount(currentBalance)}</Text>
            </View>

            <View style={{ width: 24 }} />
        </View>
    );

    const renderTransactions = () => {
        if (transactions.length === 0) {
            return (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, marginTop: 50 }}>
                    <Ionicons name="wallet-outline" size={80} color={theme.colors.textSecondary} />
                    <Text style={{ fontSize: 18, color: theme.colors.textSecondary, marginTop: 20, textAlign: 'center' }}>
                        {t('transactions.noTransactions')}
                    </Text>
                    <Text style={{ fontSize: 14, color: theme.colors.textTertiary, marginTop: 10, textAlign: 'center' }}>
                        {t('transactions.noTransactionsSubtitle')}
                    </Text>
                </View>
            );
        }

        return (
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={{ paddingBottom: 80 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[theme.colors.primary]}
                        tintColor={theme.colors.primary}
                    />
                }
            >
                <View style={styles.content}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{t('transactions.transactionHistory')}</Text>
                    {[...transactions].reverse().map((tx, index) => (
                        <View key={`${tx.id || 'unknown'}_${index}`} style={styles.transactionItem}>
                            <View style={styles.transactionHeader}>
                                <View style={styles.transactionInfo}>
                                    <Text style={[styles.transactionTitle, { color: theme.colors.text }]}>
                                        {tx.description || `${t('transactions.transaction')} #${tx.id}`}
                                    </Text>
                                    <Text style={[styles.transactionDate, { color: theme.colors.textSecondary }]}>{formatDate(tx.createdAt)}</Text>
                                </View>
                                <View style={styles.transactionAmount}>
                                    <Text style={[
                                        styles.amountText,
                                        { color: (tx.amount || 0) >= 0 ? '#4CAF50' : '#F44336' }
                                    ]}>
                                        {(tx.amount || 0) >= 0 ? '+' : ''}{formatAmount(tx.amount)}
                                    </Text>
                                    <View style={[
                                        styles.statusBadge,
                                        { backgroundColor: tx.status === 'SUCCESS' ? '#4CAF50' :
                                                          tx.status === 'PENDING' ? '#FF9800' : '#F44336' }
                                    ]}>
                                        <Text style={[styles.statusText, { color: theme.colors.onPrimary }]}>
                                            {tx.status === 'SUCCESS' ? t('transactions.status.success') :
                                             tx.status === 'PENDING' ? t('transactions.status.pending') :
                                             t('transactions.status.failed')}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    ))}
                </View>
            </ScrollView>
        );
    };

    return (
        <LinearGradient colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]} style={styles.container}>
            <SafeAreaView style={{ flex: 1 }} edges={['left', 'right', 'bottom']}>
                <Navbar navigation={navigation} />
                {renderHeader()}
                <BalanceChart transactions={[...transactions].reverse()} />
                {renderTransactions()}
            </SafeAreaView>
        </LinearGradient>
    );
}
