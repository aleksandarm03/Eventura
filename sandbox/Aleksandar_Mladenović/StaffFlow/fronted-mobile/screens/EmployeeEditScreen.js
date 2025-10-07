import { useState, useEffect } from "react";
import { View, TextInput, Button, StyleSheet, Alert } from "react-native";
import { updateEmployee, getEmployeeById } from "../api/employees";

export default function EmployeeEditScreen({ route, navigation }) {
  const { employee, onSave } = route.params; 
  const [formData, setFormData] = useState(employee); // Inicijalno stanje = trenutni zaposleni
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchEmployee = async () => {
      setIsLoading(true);
      try {
        const data = await getEmployeeById(employee.id);
        setFormData(data);
      } catch (error) {
        Alert.alert("Greška", "Nije moguće učitati podatke zaposlenog");
      } finally {
        setIsLoading(false);
      }
    };
    fetchEmployee();
  }, [employee.id]);

  const handleChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  
  const handleSubmit = async () => {
    if (!formData.fullName || !formData.position || !formData.salary) {
      Alert.alert("Greška", "Ime, pozicija i plata su obavezna polja!");
      navigation.goBack()
      return;

    }

    try {
      console.log("Rdi")
      setIsLoading(true);
      const updatedEmployee = await updateEmployee(employee.id, formData);
      onSave(updatedEmployee); // Ažurira listu u EmployeeListScreen
      navigation.goBack();
    } catch (error) {
      Alert.alert("Greška", "Ažuriranje nije uspelo");
    } finally {
      setIsLoading(false);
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
      <Button
        title="Sačuvaj izmene"
        onPress={handleSubmit}
        disabled={isLoading}
      />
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