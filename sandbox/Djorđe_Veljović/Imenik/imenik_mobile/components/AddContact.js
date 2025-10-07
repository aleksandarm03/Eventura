import React, { useState } from "react";
import { View, TextInput, Button, StyleSheet, Text, Alert } from "react-native";

export default function AddContact({ onAdd, onCancel }) {
  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [telefon, setTelefon] = useState("");
  const [email, setEmail] = useState("");

  const handleAdd = () => {
    if (!ime || !prezime || !telefon || !email) {
      Alert.alert("Greška", "Molimo popunite sva polja.");
      return;
    }

    const newContact = { ime, prezime, telefon, email };
    onAdd(newContact);

    setIme("");
    setPrezime("");
    setTelefon("");
    setEmail("");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dodaj novi kontakt</Text>
      <TextInput
        style={styles.input}
        placeholder="Ime"
        value={ime}
        onChangeText={setIme}
      />
      <TextInput
        style={styles.input}
        placeholder="Prezime"
        value={prezime}
        onChangeText={setPrezime}
      />
      <TextInput
        style={styles.input}
        placeholder="Telefon"
        value={telefon}
        onChangeText={setTelefon}
        keyboardType="phone-pad"
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Button title="Dodaj" onPress={handleAdd} />
      {}
      <Button title="Otkaži" onPress={onCancel} color="gray" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  title: {
    fontSize: 18,
    marginBottom: 10,
    fontWeight: "bold",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
  },
});
