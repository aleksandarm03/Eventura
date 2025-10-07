import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

const PromoCode = () => {
  const { t } = useTranslation();
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState(false);

  const handleApplyPromo = () => {
    const trimmedCode = promoCode.trim().toUpperCase();

    if (trimmedCode === "LETO2025") {
      setPromoApplied(true);
      setPromoError(false);
    } else {
      setPromoApplied(false);
      setPromoError(true);
    }

    setPromoCode("");
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t('wallet.promoCode')}</Text>

      <View style={styles.promoRow}>
        <TextInput
          style={styles.input}
          placeholder={t('wallet.enterPromoCode')}
          value={promoCode}
          onChangeText={setPromoCode}
          placeholderTextColor="#999"
        />
        <TouchableOpacity style={styles.applyButton} onPress={handleApplyPromo}>
          <Text style={styles.applyText}>{t('wallet.apply')}</Text>
        </TouchableOpacity>
      </View>

      {promoApplied && (
        <View style={styles.successBox}>
          <Text style={styles.successMain}>{t('wallet.promoSuccess')}</Text>
          <Text style={styles.successSub}>{t('wallet.promoDiscount')}</Text>
        </View>
      )}

      {promoError && (
        <View style={styles.errorBox}>
          <Text style={styles.errorMain}>{t('wallet.promoError')}</Text>
          <Text style={styles.errorSub}>{t('wallet.promoErrorSub')}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#d0d0d0",
  },
  title: {
    fontWeight: "bold",
    fontSize: 26,
    marginBottom: 12,
    color: "#000",
  },
  promoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#333",
    marginRight: 8,
  },
  applyButton: {
    backgroundColor: "#005D87",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  applyText: {
    color: "#fff",
    fontWeight: "600",
  },
  successBox: {
    marginTop: 12,
    backgroundColor: "#d4f4d2",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  successMain: {
    color: "green",
    fontSize: 14,
    fontWeight: "bold",
  },
  successSub: {
    color: "green",
    fontSize: 14,
  },
  errorBox: {
    marginTop: 12,
    backgroundColor: "#f8d7da",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  errorMain: {
    color: "#d00000",
    fontSize: 14,
    fontWeight: "bold",
  },
  errorSub: {
    color: "#d00000",
    fontSize: 14,
  },
});

export default PromoCode;
