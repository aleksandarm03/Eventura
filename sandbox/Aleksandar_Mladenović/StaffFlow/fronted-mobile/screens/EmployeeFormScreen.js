import { useState } from "react";
import { View, TextInput, Button, StyleSheet } from "react-native";
import { addEmployee } from "../api/employees";

export default function EmployeeFormScreen({ navigation }) {
  const [formData, setFormData] = useState({
    fullName: "",
    position: "",
    email: "",
    phone: "",
    date: "",
    salary: ""
  });

  const handleChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async () => {
    try {
     
      if (!formData.fullName || !formData.position || !formData.salary) {
        alert("Ime, pozicija i plata su obavezna polja!");
        return;
      }

      const success = await addEmployee(formData);
      if (success) {
        navigation.goBack( ); 
      } else {
        alert("Greška prilikom dodavanja zaposlenog");
      }
    } catch (error) {
      console.error("Submit error:", error);
      alert("Došlo je do greške prilikom slanja podataka");
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder="Ime i prezime*"
        value={formData.fullName}
        onChangeText={(text) => handleChange("fullName", text)}
        style={styles.input}
      />
      <TextInput
        placeholder="Pozicija*"
        value={formData.position}
        onChangeText={(text) => handleChange("position", text)}
        style={styles.input}
      />
      <TextInput
        placeholder="Email"
        value={formData.email}
        onChangeText={(text) => handleChange("email", text)}
        style={styles.input}
        keyboardType="email-address"
      />
      <TextInput
        placeholder="Telefon"
        value={formData.phone}
        onChangeText={(text) => handleChange("phone", text)}
        style={styles.input}
        keyboardType="phone-pad"
      />
      <TextInput
        placeholder="Datum (YYYY-MM-DD)"
        value={formData.date}
        onChangeText={(text) => handleChange("date", text)}
        style={styles.input}
      />
      <TextInput
        placeholder="Plata*"
        value={formData.salary}
        onChangeText={(text) => handleChange("salary", text)}
        style={styles.input}
        keyboardType="numeric"
      />
      <Button title="Sačuvaj" onPress={handleSubmit} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    padding: 20,
    backgroundColor: '#fff',
    flex: 1
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 12,
    marginBottom: 15,
    borderRadius: 5,
    fontSize: 16
  },
});