import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Platform,
  Image,
  Keyboard,
  Alert
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from "react-i18next";
import apiService from '../services/apiService';
import { useUser } from '../context/UserContext';

export default function AddCash() {
    const [isEditing, setIsEditing] = useState(false);
    const [cardNumber, setCardNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvv, setCvv] = useState('');
    const [amount, setAmount] = useState('');

    const navigation = useNavigation();
    const { t } = useTranslation();
    const { userData } = useUser();

    const handlePay = async () => {
        if (!amount || parseFloat(amount) <= 0) {
            Alert.alert('Greška', 'Unesite validan iznos');
            return;
        }

        try {
            const result = await apiService.fetchWithAuth('/api/user/add-balance', {
                method: 'POST',
                body: JSON.stringify({ amount: parseFloat(amount) })
            });

            if (result.message === 'Balans uspešno dopunjen.') {
                Alert.alert('Uspeh', 'Balans je uspešno dopunjen!');
                navigation.goBack();
            } else {
                Alert.alert('Greška', result.message || 'Greška pri dopuni balansa');
            }
        } catch (error) {
            Alert.alert('Greška', 'Greška pri dopuni balansa');
        }
    };

    return (
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.inner}
        >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={{ flex: 1 }}>
            <View style={styles.value}>
              <Text style={styles.label}>{t('addCash.title')}</Text>
              <TextInput
                style={styles.amountBox}
                placeholder= {t('addCash.amount')}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.cardPay}>
              <View style={styles.inputCard}>
                <Text style={styles.labelPay}>{t('addCash.cardNumber')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={t('addCash.input')}
                  keyboardType="number-pad"
                  value={cardNumber}
                  onChangeText={setCardNumber}
                />
              </View>
     
              <View style={styles.cardIcons}>
                <Image source={require('../../assets/visa.png')} style={styles.icon} />
                <Image source={require('../../assets/mastercard.png')} style={styles.icon} />
                <Image source={require('../../assets/dina.png')} style={styles.icon} />
              </View>
     
              <View style={styles.row}>
                <View style={styles.column}>
                  <Text style={styles.labelPay}>{t('addCash.expiry')}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="MM/YY"
                    value={expiry}
                    onChangeText={setExpiry}
                    keyboardType="number-pad"
                    maxLength={5}
                  />
                </View>
                <View style={styles.column}>
                  <Text style={styles.labelPay}>{t('addCash.cvv')}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="XXX"
                    value={cvv}
                    onChangeText={setCvv}
                    keyboardType="number-pad"
                    secureTextEntry={true}
                    maxLength={4}
                  />
                </View>
              </View>
            </View>
 
            <TouchableOpacity 
              style={styles.primaryButton} 
              onPress={handlePay}
            >
              <Text style={styles.buttonText}>
                {t('addCash.pay')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.goBack()}>
              <Text style={styles.secondaryButtonText}>{t('addCash.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableWithoutFeedback>
 
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }
 
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#f6f9fc',
    },
    inner: {
      flex: 1,
      padding: 24,
      justifyContent: 'center',
    },
    value: {
        flexDirection: "row",        
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: "#ffffff",
        borderRadius: 12,
        padding: 20,
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: "#d0d0d0",
    },
    label: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#333',
    },
    amountBox: {
      backgroundColor: '#eee',
      padding: 14,
      borderRadius: 10,
      alignItems: 'center',
      fontSize: 16,
      fontWeight: 'bold',
    },
    amountText: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#222',
    },
    cardPay: {
        backgroundColor: "#ffffff",
        borderRadius: 12,
        padding: 15,
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: "#d0d0d0",
    },
    labelPay: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
    inputCard: {
      width: '100%',
      marginRight: 12,
      marginLeft: 12,
    },
    input: {
      backgroundColor: '#fff',
      borderColor: '#ccc',
      borderWidth: 1,
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 12,
      fontSize: 16,
      marginTop: 3,
      marginBottom: 5,
    },
    cardIcons: {
      flexDirection: 'row',
      justifyContent: 'space-evenly',
      alignItems: 'center',
      marginBottom: 24,
    },
    icon: {
      width: 60,
      height: 44,
      resizeMode: 'contain',
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    column: {
      flex: 1,
      marginRight: 12,
    },
    primaryButton: {
      backgroundColor: '#005D87',
      paddingVertical: 14,
      borderRadius: 10,
      alignItems: 'center',
      marginTop: 32,
    },
    secondaryButton: {
      backgroundColor: '#fff',
      paddingVertical: 14,
      borderRadius: 10,
      alignItems: 'center',
      marginTop: 12,
      borderWidth: 1,
      borderColor: '#001f33',
    },
    buttonText: {
      color: '#fff',
      fontWeight: 'bold',
      fontSize: 16,
    },
    secondaryButtonText: {
      color: '#001f33',
      fontWeight: 'bold',
      fontSize: 16,
    },
    disabledButton: {
      backgroundColor: '#ccc',
    },
  });