import React, { useState } from "react";
import { View, TextInput, Button, StyleSheet, Alert, Text } from "react-native";
import axios from "axios";

export default function UpdateContact({ contact, onUpdated, onCancel }) {
  const [ime, setIme] = useState(contact.ime);
  const [prezime, setPrezime] = useState(contact.prezime);
  const [telefon, setTelefon] = useState(contact.telefon);
  const [email, setEmail] = useState(contact.email);

  const handleUpdate = async () => {
    if (!ime || !prezime || !telefon || !email) {
      Alert.alert("Greška", "Popunite sva polja.");
      return;
    }

    try {
      await axios.put(`http://192.168.0.25:5280/api/contacts/${contact.id}`, {
        ime,
        prezime,
        telefon,
        email,
      });
      onUpdated();
    } catch (error) {
      console.error("Greška pri izmeni:", error);
      Alert.alert("Greška", "Nije moguće izmeniti kontakt.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Izmeni kontakt</Text>
      <TextInput
        style={styles.input}
        value={ime}
        onChangeText={setIme}
        placeholder="Ime"
      />
      <TextInput
        style={styles.input}
        value={prezime}
        onChangeText={setPrezime}
        placeholder="Prezime"
      />
      <TextInput
        style={styles.input}
        value={telefon}
        onChangeText={setTelefon}
        placeholder="Telefon"
        keyboardType="phone-pad"
      />
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        keyboardType="email-address"
      />
      <View style={styles.buttons}>
        <Button title="Sačuvaj" onPress={handleUpdate} color="#27ae60" />
        <View style={{ width: 10 }} />
        {}
        <Button title="Otkaži" onPress={onCancel} color="#e74c3c" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 15,
    backgroundColor: "white",
    borderRadius: 6,
    margin: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
    fontSize: 16,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "center",
  },
});
