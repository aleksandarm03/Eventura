import { useEffect, useState } from "react";
import { View, Text, Button, FlatList, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { getEmployees, deleteEmployee } from "../api/employees";

export default function EmployeeListScreen({ navigation }) {
  const [employees, setEmployees] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Učitavanje zaposlenih
  const loadEmployees = async () => {
    try {
      setRefreshing(true);
      const data = await getEmployees();
      setEmployees(data);
    } catch (error) {
      Alert.alert("Greška", "Nije moguće učitati listu zaposlenih");
    } finally {
      setRefreshing(false);
    }
  };
  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadEmployees);
    return unsubscribe;
  }, [navigation]);

  // Brisanje zaposlenog sa potvrdom
  const handleDelete = async (id) => {
    try {
      await deleteEmployee(id);
      setEmployees(currentEmployees => currentEmployees.filter(e => e.id !== id));
      Alert.alert("Obaveštenje", "Zaposleni je uspešno obrisan");
    } catch (error) {
      Alert.alert("Greška", "Brisanje nije uspelo");
    }
  };



  // Navigacija ka formi za izmenu
  const handleEdit = (employee) => {
    navigation.navigate("EditEmployee", {
      employee,
      onSave: (updatedEmployee) => {
        setEmployees(employees.map(e =>
          e.id === updatedEmployee.id ? updatedEmployee : e
        ));
      }
    });
  };

  // Prikaz detalja
  const handleDetails = (employee) => {
    navigation.navigate("EmployeeDetails", { employee });
  };

  return (
    <View style={styles.container}>
      <Button
        title="Dodaj zaposlenog"
        onPress={() => navigation.navigate("AddEmployee", {
          onAdd: (newEmployee) => {
            setEmployees([...employees, newEmployee]);
          }
        })}
      />

      <FlatList
        data={employees}
        keyExtractor={(item) => item.id.toString()}
        refreshing={refreshing}
        onRefresh={loadEmployees}
        renderItem={({ item }) => (
          <View style={styles.itemContainer}>
            <Text style={styles.nameText}>{item.fullName}</Text>
            <Text style={styles.positionText}>{item.position}</Text>
            <Text style={styles.salaryText}>Plata: {item.salary}</Text>

            <View style={styles.buttonGroup}>
              <Button
                title="Detalji"
                onPress={() => handleDetails(item)}
              />
              <Button
                title="Izmeni"
                onPress={() => handleEdit(item)}
              />
              <Button
                title="Obriši"
                color="red"
                onPress={() => handleDelete(item.id)}
              />
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Nema zaposlenih</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  itemContainer: {
    marginVertical: 10,
    padding: 15,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#eee",
  },
  nameText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  positionText: {
    fontSize: 16,
    color: '#555',
    marginBottom: 5,
  },
  salaryText: {
    fontSize: 14,
    color: '#777',
    marginBottom: 10,
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: '#888',
  },
});