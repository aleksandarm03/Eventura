import React, { useEffect, useState } from "react";
import { View, Text, FlatList, Button, StyleSheet, Alert, Platform } from "react-native";
import axios from "axios";
import UpdateContact from "./UpdateContact";
import AddContact from "./AddContact";

export default function ContactList() {
  const [contacts, setContacts] = useState([]);
  const [editingContact, setEditingContact] = useState(null);
  const [addingContact, setAddingContact] = useState(false);

  const fetchContacts = async () => {
    try {
      const response = await axios.get("http://192.168.0.25:5280/api/contacts");
      setContacts(response.data);
    } catch (error) {
      console.error("Greška pri učitavanju kontakata:", error);
      Alert.alert("Greška", "Ne mogu da učitam kontakte.");
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const deleteContact = async (id) => {
    try {
      await axios.delete(`http://192.168.0.25:5280/api/contacts/${id}`);
      fetchContacts();
    } catch (error) {
      console.error("Greška pri brisanju:", error);
      Alert.alert("Greška", "Ne mogu da obrišem kontakt.");
    }
  };

  const handleDelete = (id) => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm("Da li ste sigurni da želite da obrišete ovaj kontakt?");
      if (confirmed) {
        deleteContact(id);
      }
    } else {
      Alert.alert(
        "Potvrda",
        "Da li ste sigurni da želite da obrišete ovaj kontakt?",
        [
          { text: "Otkaži", style: "cancel" },
          {
            text: "Obriši",
            style: "destructive",
            onPress: () => deleteContact(id),
          },
        ],
        { cancelable: true }
      );
    }
  };

  const handleAdd = async (newContact) => {
    try {
      await axios.post("http://192.168.0.25:5280/api/contacts", newContact);
      Alert.alert("Uspeh", "Kontakt je dodat.");
      setAddingContact(false);
      fetchContacts();
    } catch (error) {
      console.error("Greška pri dodavanju:", error);
      Alert.alert("Greška", "Ne mogu da dodam kontakt.");
    }
  };

  const handleUpdate = () => {
    setEditingContact(null);
    fetchContacts();
  };

  if (editingContact) {
    return (
      <UpdateContact
        contact={editingContact}
        onUpdated={handleUpdate}
        onCancel={() => setEditingContact(null)}
      />
    );
  }

  if (addingContact) {
    return (
      <AddContact
        onAdd={handleAdd}
        onCancel={() => setAddingContact(false)}
      />
    );
  }

  const renderItem = ({ item }) => (
    <View style={styles.contactItem}>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.ime} {item.prezime}</Text>
        <Text>{item.telefon}</Text>
        <Text>{item.email}</Text>
      </View>
      <View style={styles.buttons}>
        <Button title="Izmeni" color="#27ae60" onPress={() => setEditingContact(item)} />
        <View style={{ width: 10 }} />
        <Button title="Obriši" color="#e74c3c" onPress={() => handleDelete(item.id)} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, padding: 10 }}>
      <Text style={styles.title}>Spisak kontakata</Text>

      <Button title="Dodaj novi kontakt" onPress={() => setAddingContact(true)} />

      {contacts.length === 0 ? (
        <Text style={{ marginTop: 20 }}>Nema kontakata.</Text>
      ) : (
        <FlatList
          style={{ marginTop: 20 }}
          data={contacts}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginVertical: 15,
    textAlign: "center",
  },
  contactItem: {
    backgroundColor: "#f0f4f7",
    padding: 15,
    marginVertical: 6,
    borderRadius: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 4,
  },
  buttons: {
    flexDirection: "row",
  },
});
