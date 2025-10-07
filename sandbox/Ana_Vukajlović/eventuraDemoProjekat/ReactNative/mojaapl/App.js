import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ScrollView,
} from "react-native";


const API_URL = "http://192.168.1.11:7176/api/students";

export default function App() {
  const [students, setStudents] = useState([]);
  const [formData, setFormData] = useState({
    id: null,
    ime: "",
    prezime: "",
    indeks: "",
    godine: "",
  });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error("Greška pri učitavanju studenata");
      const data = await response.json();
      setStudents(data);
    } catch (err) {
      Alert.alert("Greška", err.message);
    }
  };

  const handleChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData({ id: null, ime: "", prezime: "", indeks: "", godine: "" });
    setIsEditing(false);
  };

  const handleAdd = async () => {
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ime: formData.ime,
          prezime: formData.prezime,
          indeks: formData.indeks,
          godine: Number(formData.godine),
        }),
      });
      if (!res.ok) throw new Error("Greška pri dodavanju");
      await fetchStudents();
      resetForm();
    } catch (err) {
      Alert.alert("Greška", err.message);
    }
  };

  const handleUpdate = async () => {
    try {
      const res = await fetch(`${API_URL}/${formData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ime: formData.ime,
          prezime: formData.prezime,
          indeks: formData.indeks,
          godine: Number(formData.godine),
        }),
      });
      if (!res.ok) throw new Error("Greška pri izmeni");
      await fetchStudents();
      resetForm();
    } catch (err) {
      Alert.alert("Greška", err.message);
    }
  };

  const handleDelete = async (id) => {
    Alert.alert("Potvrda", "Da li želiš da obrišeš studenta?", [
      { text: "Ne" },
      {
        text: "Da",
        onPress: async () => {
          try {
            const res = await fetch(`${API_URL}/${id}`, {
              method: "DELETE",
            });
            if (!res.ok) throw new Error("Greška pri brisanju");
            await fetchStudents();
          } catch (err) {
            Alert.alert("Greška", err.message);
          }
        },
      },
    ]);
  };

  const handleEdit = (student) => {
    setFormData(student);
    setIsEditing(true);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Studenti</Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Ime studenta"
          value={formData.ime}
          onChangeText={(text) => handleChange("ime", text)}
        />
        <TextInput
          style={styles.input}
          placeholder="Prezime studenta"
          value={formData.prezime}
          onChangeText={(text) => handleChange("prezime", text)}
        />
        <TextInput
          style={styles.input}
          placeholder="Indeks studenta"
          value={formData.indeks}
          onChangeText={(text) => handleChange("indeks", text)}
        />
        <TextInput
          style={styles.input}
          placeholder="Godine"
          value={formData.godine.toString()}
          onChangeText={(text) => handleChange("godine", text)}
          keyboardType="numeric"
        />

        <TouchableOpacity
          style={styles.button}
          onPress={isEditing ? handleUpdate : handleAdd}
        >
          <Text style={styles.buttonText}>
            {isEditing ? "Sačuvaj izmene" : "Dodaj studenta"}
          </Text>
        </TouchableOpacity>

        {isEditing && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: "#999" }]}
            onPress={resetForm}
          >
            <Text style={styles.buttonText}>Otkaži</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={students}
        keyExtractor={(item) => item.id?.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text>{`${item.ime} ${item.prezime} (${item.indeks}) - ${item.godine} god.`}</Text>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: "#4caf50" }]}
                onPress={() => handleEdit(item)}
              >
                <Text style={styles.btnText}>Update</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: "#f44336" }]}
                onPress={() => handleDelete(item.id)}
              >
                <Text style={styles.btnText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 50,
    flexGrow: 1,
  },
  header: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "center",
  },
  form: {
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    marginVertical: 6,
    borderRadius: 5,
  },
  button: {
    backgroundColor: "#007bff",
    padding: 10,
    borderRadius: 5,
    marginTop: 6,
  },
  buttonText: {
    color: "white",
    textAlign: "center",
  },
  card: {
    backgroundColor: "#f9f9f9",
    padding: 12,
    marginVertical: 6,
    borderRadius: 6,
  },
  actions: {
    flexDirection: "row",
    marginTop: 6,
  },
  actionBtn: {
    padding: 8,
    marginRight: 10,
    borderRadius: 4,
  },
  btnText: {
    color: "white",
  },
});
