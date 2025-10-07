import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

export default function EmployeeDetailsScreen({ route }) {
  const { employee } = route.params;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.detailCard}>
        <Text style={styles.title}>Detalji zaposlenog</Text>
        
        <View style={styles.detailRow}>
          <Text style={styles.label}>ID: </Text>
          <Text style={styles.value}>{employee.id}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.label}>Ime i prezime:</Text>
          <Text style={styles.value}>{employee.fullName}</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.label}>Pozicija:</Text>
          <Text style={styles.value}>{employee.position}</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.label}>Email:</Text>
          <Text style={styles.value}>{employee.email}</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.label}>Telefon:</Text>
          <Text style={styles.value}>{employee.phone}</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.label}>Datum zaposlenja:</Text>
          <Text style={styles.value}>{employee.date}</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.label}>Plata:</Text>
          <Text style={styles.value}>{employee.salary}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  detailCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
  },
  value: {
    fontSize: 16,
    color: '#333',
  },
});