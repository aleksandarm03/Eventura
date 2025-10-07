import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import Navbar from '../components/Navbar';
import LocationLoader from '../components/LocationLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import MeniFooter from '../components/MeniFooter';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import LottieView from 'lottie-react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import API_CONFIG from '../config.js';
import { useTranslation } from 'react-i18next';

const PaymentScreen = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { isGuest, userData, token, setUserData } = useUser();
  const navigation = useNavigation();

  // Form state
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Maskirani prikaz broja kartice
  const handleCardNumber = (text) => {
    // Samo brojevi, automatski razmak na svaka 4
    let cleaned = text.replace(/\D/g, '');
    let formatted = cleaned.replace(/(.{4})/g, '$1 ').trim();
    setCardNumber(formatted);
  };

  // Maskirani prikaz datuma
  const handleExpiry = (text) => {
    let cleaned = text.replace(/\D/g, '');
    if (cleaned.length > 4) cleaned = cleaned.slice(0, 4);
    if (cleaned.length > 2) cleaned = cleaned.slice(0,2) + '/' + cleaned.slice(2);
    setExpiry(cleaned);
  };

  // Maskirani prikaz CVV
  const handleCvv = (text) => {
    let cleaned = text.replace(/\D/g, '');
    if (cleaned.length > 3) cleaned = cleaned.slice(0,3);
    setCvv(cleaned);
  };

  // Validacija
  const validate = () => {
    let newErrors = {};
    if (!/^\d{4} \d{4} \d{4} \d{4}$/.test(cardNumber)) newErrors.cardNumber = t('payment.validation.cardNumber');
    if (!/^\d{2}\/\d{2}$/.test(expiry)) newErrors.expiry = t('payment.validation.expiry');
    if (!/^\d{3}$/.test(cvv)) newErrors.cvv = t('payment.validation.cvv');
    if (!amount || isNaN(amount) || Number(amount) < 1) newErrors.amount = t('payment.validation.amount');
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return false;
    } else {
      setErrors({}); // Očisti greške ako je validacija uspešna
      return true;
    }
  };

  // Simulacija dopune balansa
  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    setErrors({}); // Očisti greške na početku
    const url = `${API_CONFIG.BASE_URL}/api/User/add-balance`;
    try {
      // Poziv backend-a (pretpostavljeni endpoint)
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ amount: Number(amount) })
      });
      let backendJson = null;
      try { backendJson = await res.json(); } catch(e) { backendJson = null; }
      if (res.ok) {
        // Ažuriraj lokalni balans
        const updatedUser = { ...userData, balans: (userData?.balans || 0) + Number(amount) };
        setUserData(updatedUser);
        setErrors({}); // Očisti greške
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setCardNumber('');
          setExpiry('');
          setCvv('');
          setAmount('');
        }, 2000);
      } else {
        setErrors({ amount: t('payment.error.topUpError') });
      }
    } catch (e) {
      setErrors({ amount: t('payment.error.topUpError') });
    }
    setLoading(false);
  };

  if (isGuest) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.primary }} edges={['left', 'right']}> 
        <LinearGradient
          colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
          style={{ flex: 1 }}
        >
          <View style={{flex:1, justifyContent:'center', alignItems:'center', padding:24}}>
            <Navbar />
            <View style={{backgroundColor: theme.colors.surface, borderRadius:100, padding:18, elevation:6, shadowColor: theme.colors.shadow}}>
              <LottieView source={require('../../assets/lock.json')} autoPlay loop style={{width:120, height:120}} />
            </View>
            <Text style={{fontSize:22, fontWeight:'bold', color: theme.colors.onPrimary, marginTop:30, textAlign:'center'}}>{t('payment.accessDenied')}</Text>
            <Text style={{fontSize:16, color: theme.colors.onPrimary, marginTop:10, textAlign:'center', opacity:0.8}}>{t('payment.accessDeniedMessage')}</Text>
            <TouchableOpacity style={{backgroundColor: theme.colors.accent, padding:14, borderRadius:10, marginTop:30, width:200, alignItems:'center', elevation:2}} onPress={()=>navigation.navigate('Login')}><Text style={{color: theme.colors.onPrimary, fontWeight:'bold'}}>{t('payment.login')}</Text></TouchableOpacity>
            <TouchableOpacity style={{backgroundColor: theme.colors.surface, padding:14, borderRadius:10, marginTop:14, width:200, alignItems:'center', borderWidth:1, borderColor: theme.colors.primary}} onPress={()=>navigation.navigate('Register')}><Text style={{color: theme.colors.primary, fontWeight:'bold'}}>{t('payment.register')}</Text></TouchableOpacity>
          </View>
          <MeniFooter />
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.primary }} edges={['left', 'right']}>
      <LinearGradient
        colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
        style={{ flex: 1 }}
      >
        <Navbar />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={[styles.balanceCardModern, { backgroundColor: theme.colors.surface, shadowColor: theme.colors.shadow, borderColor: theme.colors.border }]}>
          <View style={[styles.balanceIconCircle, { backgroundColor: theme.colors.primary                       , shadowColor: theme.colors.shadow }]}>
            <Ionicons name="wallet" size={28} color={theme.colors.onPrimary} />
          </View>
          <View style={{flex:1}}>
            <Text style={[styles.balanceUser, { color: theme.colors.text }]}>{userData?.ime || ''} {userData?.prezime || ''}</Text>
            <Text style={[styles.balanceAmountModern, { color: theme.colors.text }]}>{userData?.balans?.toLocaleString('sr-RS')} RSD</Text>
            <Text style={[styles.balanceLabelModern, { color: theme.colors.textSecondary }]}>{t('payment.currentBalance')}</Text>
          </View>
        </View>
        <View style={[styles.formCardModern, { backgroundColor: theme.colors.surface, shadowColor: theme.colors.shadow, borderColor: theme.colors.border, borderWidth: 1.2   }]}>
          <Text style={[styles.labelModern, { color: theme.colors.text }]}>{t('payment.cardNumber')}</Text>
          <TextInput
            style={[
              styles.inputModern, 
              { 
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text
              },
              errors.cardNumber && { borderColor: theme.colors.error }
            ]}
            placeholder={t('payment.cardNumberPlaceholder')}
            placeholderTextColor={theme.colors.textTertiary}
            keyboardType="numeric"
            value={cardNumber}
            onChangeText={handleCardNumber}
            maxLength={19}
            selectionColor={theme.colors.primary}
          />
          {errors.cardNumber && <Text style={[styles.errorModern, { color: theme.colors.error }]}>{errors.cardNumber}</Text>}

          <View style={{flexDirection:'row', gap:16, marginTop:6}}>
            <View style={{flex:1}}>
              <Text style={[styles.labelModern, { color: theme.colors.text }]}>{t('payment.expiryDate')}</Text>
              <TextInput
                style={[
                  styles.inputModern, 
                  { 
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    color: theme.colors.text
                  },
                  errors.expiry && { borderColor: theme.colors.error }
                ]}
                placeholder={t('payment.expiryPlaceholder')}
                placeholderTextColor={theme.colors.textTertiary}
                keyboardType="numeric"
                value={expiry}
                onChangeText={handleExpiry}
                maxLength={5}
                selectionColor={theme.colors.primary}
              />
              {errors.expiry && <Text style={[styles.errorModern, { color: theme.colors.error }]}>{errors.expiry}</Text>}
            </View>
            <View style={{flex:1}}>
              <Text style={[styles.labelModern, { color: theme.colors.text }]}>{t('payment.cvv')}</Text>
              <TextInput
                style={[
                  styles.inputModern, 
                  { 
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    color: theme.colors.text
                  },
                  errors.cvv && { borderColor: theme.colors.error }
                ]}
                placeholder={t('payment.cvvPlaceholder')}
                placeholderTextColor={theme.colors.textTertiary}
                keyboardType="numeric"
                value={cvv}
                onChangeText={handleCvv}
                maxLength={3}
                secureTextEntry
                selectionColor={theme.colors.primary}
              />
              {errors.cvv && <Text style={[styles.errorModern, { color: theme.colors.error }]}>{errors.cvv}</Text>}
            </View>
          </View>

          <Text style={[styles.labelModern, { color: theme.colors.text }]}>{t('payment.amount')}</Text>
          <TextInput
            style={[
              styles.inputModern, 
              { 
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text
              },
              errors.amount && { borderColor: theme.colors.error }
            ]}
            placeholder={t('payment.amountPlaceholder')}
            placeholderTextColor={theme.colors.textTertiary}
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
            selectionColor={theme.colors.primary}
          />
          {errors.amount && <Text style={[styles.errorModern, { color: theme.colors.error }]}>{errors.amount}</Text>}

          <TouchableOpacity style={[styles.buttonModern, { backgroundColor: theme.colors.primary, shadowColor: theme.colors.shadow }]} onPress={handleSubmit} disabled={loading} activeOpacity={0.85}>
            {loading ? <LocationLoader size="small" showText={false} /> : <Text style={styles.buttonTextModern}>{t('payment.topUpBalance')}</Text>}
          </TouchableOpacity>
        </View>
        {success && (
          <View style={styles.successModal}>
            <LottieView source={require('../../assets/success.json')} autoPlay loop={false} style={{width:120, height:120}} />
            <Text style={styles.successText}>{t('payment.success.title')}</Text>
          </View>
        )}
      </KeyboardAvoidingView>
      <MeniFooter />
        </LinearGradient>
      </SafeAreaView>
    );
};

const styles = StyleSheet.create({
  balanceCardModern: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    margin: 20,
    marginBottom: 14,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#005D87',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.10,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1.2,
    borderColor: '#e0e6ed',
  },
  balanceIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#e6f1fa',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 18,
    shadowColor: '#005D87',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
    elevation: 2,
  },
  balanceUser: {
    color: '#005D87',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
    opacity: 0.85,
  },
  balanceAmountModern: {
    color: '#16213e',
    fontSize: 26,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 2,
  },
  balanceLabelModern: {
    color: '#b0b8c1',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 0,
  },
  formCardModern: {
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 18,
    padding: 22,
    shadowColor: '#005D87',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  labelModern: {
    fontSize: 14,
    color: '#16213e',
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 3,
    letterSpacing: 0.3,
  },
  inputModern: {
    backgroundColor: '#f6fafd',
    borderRadius: 10,
    padding: 13,
    fontSize: 16,
    marginBottom: 2,
    borderWidth: 1.2,
    borderColor: '#e0e6ed',
    color: '#222',
    fontWeight: '500',
  },
  inputErrorModern: {
    borderColor: '#e74c3c',
  },
  errorModern: {
    color: '#e74c3c',
    fontSize: 13,
    marginBottom: 2,
    marginLeft: 2,
  },
  buttonModern: {
    backgroundColor: '#005D87',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 22,
    shadowColor: '#005D87',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.13,
    shadowRadius: 6,
    elevation: 2,
  },
  buttonTextModern: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 17,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  successModal: {
    position: 'absolute',
    top: '35%',
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 20,
    marginHorizontal: 40,
    padding: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 10,
  },
  successText: {
    color: '#005D87',
    fontWeight: 'bold',
    fontSize: 18,
    marginTop: 18,
    textAlign: 'center',
  },
});

export default PaymentScreen;