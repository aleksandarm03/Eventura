import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import ContactList from "./components/ContactList";
import AddContact from "./components/AddContact";

export default function App() {
  return (
    <View style={styles.container}>
      <ContactList />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
});
