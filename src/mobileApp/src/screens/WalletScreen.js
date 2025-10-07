import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from "react-native";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import MeniFooter from "../components/MeniFooter";
import styles from "./walletStyles";
import { useUser } from '../context/UserContext';
import LottieView from 'lottie-react-native';
import ForbiddenScreen from './ForbiddenScreen';

export default function WalletScreen({ navigation }) {
  const { t } = useTranslation();
  const { isGuest } = useUser();
  if (isGuest) {
    return <ForbiddenScreen />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <Navbar />

      <ScrollView style={styles.scroll}>
        <View style={styles.cardCenter}>
          <Text style={styles.balance}>3800 RSD</Text>
          <Text style={styles.subtext}>{t("wallet.availableBalance")}</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.navigate("Payment")}
          >
            <Text style={styles.buttonText}>{t("wallet.addFunds")}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>{t("wallet.transactionHistory")}</Text>

          <View style={{ marginBottom: 20 }}>
            <View style={styles.txRow}>
              <View>
                <Text style={styles.txTitle}>{t("wallet.transaction1Title")}</Text>
                <Text style={styles.txDate}>{t("wallet.transaction1Date")}</Text>
              </View>
              <View style={styles.txAmountWrapper}>
                <Text style={styles.txNegative}>{t("wallet.transaction1Amount")}</Text>
              </View>
            </View>
            <View style={styles.txDivider} />
          </View>

          <View style={{ marginBottom: 6 }}>
            <View style={styles.txRow}>
              <View>
                <Text style={styles.txTitle}>{t("wallet.transaction2Title")}</Text>
                <Text style={styles.txDate}>{t("wallet.transaction2Date")}</Text>
              </View>
              <View style={styles.txAmountWrapper}>
                <Text style={styles.txPositive}>{t("wallet.transaction2Amount")}</Text>
              </View>
            </View>
            <View style={styles.txDivider} />
          </View>
        </View>
      </ScrollView>

      <MeniFooter />
    </SafeAreaView>
  );
}
