import React, { useState } from 'react';
import { 
    View, 
    Text, 
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard,
    TextInput,
    Image,
    TouchableOpacity,
} from 'react-native';

import Navbar from '../components/Navbar';
import AddCash from '../components/AddCash';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation,useRoute } from '@react-navigation/native';
import { useTranslation } from "react-i18next";
import { useUser } from '../context/UserContext';
import LottieView from 'lottie-react-native';


const PayCard = () => {
    const { t } = useTranslation();
    const { isGuest } = useUser();

    const route = useRoute();
    const { event } = route.params;

    const [cardNumber, setCardNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvv, setCvv] = useState('');
    const [amount, setAmount] = useState('');
    const navigation = useNavigation();
 
    const handlePay = () => {
        //todo: provera
      alert('Uplata uspešna!');
    };

  if (isGuest) {
    return (
      <SafeAreaView style={styles.container}>
        <Navbar />
        <View style={{flex:1, justifyContent:'center', alignItems:'center', padding:24}}>
          <LottieView source={require('../../assets/lock.json')} autoPlay loop style={{width:180, height:180}} />
          <Text style={{fontSize:20, fontWeight:'bold', color:'#005D87', marginTop:20, textAlign:'center'}}>Morate biti prijavljeni da biste kupili kartu</Text>
          <Text style={{fontSize:16, color:'#333', marginTop:10, textAlign:'center'}}>Prijavite se ili napravite nalog da biste koristili ovu funkciju.</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={()=>navigation.navigate('Login')}><Text style={styles.buttonText}>Prijava</Text></TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={()=>navigation.navigate('Register')}><Text style={styles.secondaryButtonText}>Registracija</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
        <Navbar></Navbar>
        <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
        >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={{ flex: 1 }}>
            <View style={styles.value}>
            <Text style={styles.label}>{t("payCard.value")}</Text>
            <Text style={styles.amountBox}>
                {event.price}
            </Text>
            </View>
            <View style={styles.cardPay}>
            <View style={styles.inputCard}>
                <Text style={styles.labelPay}>{t("payCard.cardNumber")}</Text>
                <TextInput
                style={styles.input}
                placeholder= {t("payCard.enterCard")}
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
                <Text style={styles.labelPay}>{t("payCard.valid")}</Text>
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
                <Text style={styles.labelPay}>{t("payCard.cvvNum")}</Text>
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

            <TouchableOpacity style={styles.primaryButton}>
            <Text style={styles.buttonText}>{t("payCard.pay")}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.goBack()}>
            <Text style={styles.secondaryButtonText}>{t("payCard.back")}</Text>
            </TouchableOpacity>
        </View>
        </TouchableWithoutFeedback>

        </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
 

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
      paddingLeft: 22,
      paddingRight: 22,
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
      marginTop: 10,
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
  });
 
export default PayCard;
