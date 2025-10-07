import React, { useState } from "react";
import UpdateContact from "./UpdateContact";
import DeleteContact from "./DeleteContact";
import AddContact from "./AddContact";

function ContactList({ contacts, fetchContacts }) {
  const [editingContact, setEditingContact] = useState(null);
  const [addingContact, setAddingContact] = useState(false);

  const handleAddContact = async (newContact) => {
    try {
      await fetch("http://localhost:5280/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newContact),
      });

      fetchContacts();
      setAddingContact(false);
    } catch (error) {
      alert("Greška pri dodavanju kontakta.");
      console.error(error);
    }
  };

  if (editingContact) {
    return (
      <UpdateContact
        contact={editingContact}
        onUpdated={() => {
          fetchContacts();
          setEditingContact(null);
        }}
        onCancel={() => setEditingContact(null)}
      />
    );
  }

  if (addingContact) {
    return (
      <AddContact
        onAdd={handleAddContact}
        onCancel={() => setAddingContact(false)}
      />
    );
  }

  return (
    <div>
      <button onClick={() => setAddingContact(true)}>Dodaj novi kontakt</button>

      <h2>Spisak kontakata</h2>

      {contacts.length === 0 ? (
        <p>Nema kontakata.</p>
      ) : (
        <ul>
          {contacts.map((contact) => (
            <li key={contact.id}>
              <span className="contact-info">
                {contact.ime} {contact.prezime} - {contact.telefon} - {contact.email}
              </span>
              <button onClick={() => setEditingContact(contact)}>Izmeni</button>
              <DeleteContact id={contact.id} onDeleted={fetchContacts} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ContactList;
