import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Switch,
} from 'react-native';

const API_URL = 'http://192.168.1.12:5216/api/todo';

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState('');

  const fetchTodos = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      setTodos(data);
    } catch (error) {
      console.error('Greška pri dohvatanju:', error);
    }
  };

  const addTodo = async () => {
    if (!title.trim()) return;
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, isDone: false }),
      });

      if (response.ok) {
        setTitle('');
        fetchTodos();
      }
    } catch (error) {
      console.error('Greška pri dodavanju:', error);
    }
  };

  const toggleDone = async (id, currentState) => {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...todo, isDone: !currentState }),
    });

    if (response.ok) {
      fetchTodos();
    }
  } catch (error) {
    console.error('Greška pri menjanju statusa:', error);
  }
};

  const deleteTodo = async (id) => {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchTodos();
      }
    } catch (error) {
      console.error('Greška pri brisanju:', error);
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  const renderItem = ({ item }) => (
    <View style={styles.todoItem}>
      <Switch
        value={item.isDone}
        onValueChange={() => toggleDone(item.id, item.isDone)}
      />
      <Text
        style={[
          styles.todoText,
          item.isDone && { textDecorationLine: 'line-through', color: 'gray' },
        ]}
      >
        {item.title}
      </Text>
      <TouchableOpacity onPress={() => deleteTodo(item.id)}>
        <Text style={styles.delete}>🗑</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>To-Do Lista</Text>

      <TextInput
        style={styles.input}
        placeholder="Novi zadatak"
        value={title}
        onChangeText={setTitle}
      />
      <Button title="Dodaj" onPress={addTodo} />

      <FlatList
        data={todos}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        style={{ marginTop: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    marginTop: 50,
  },
  heading: {
    fontSize: 24,
    marginBottom: 10,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    padding: 8,
    marginBottom: 10,
    borderRadius: 5,
  },
  todoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 0.5,
    paddingBottom: 6,
    justifyContent: 'space-between',
  },
  todoText: {
    fontSize: 18,
    flex: 1,
    marginLeft: 10,
  },
  delete: {
    fontSize: 18,
    color: 'red',
    marginLeft: 10,
  },
});
