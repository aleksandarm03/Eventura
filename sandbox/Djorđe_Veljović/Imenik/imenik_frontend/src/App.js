import React, { useState, useEffect } from "react";
import ContactList from "./components/ContactList";
import axios from "axios";
import './App.css';

function App() {
  const [contacts, setContacts] = useState([]);

  const fetchContacts = () => {
    axios.get("http://localhost:5280/api/contacts")
      .then(response => setContacts(response.data))
      .catch(error => console.error("Greška pri učitavanju kontakata:", error));
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  return (
    <div className="App">
      <h1>Imenik</h1>
      <ContactList contacts={contacts} fetchContacts={fetchContacts} />
    </div>
  );
}

export default App;
