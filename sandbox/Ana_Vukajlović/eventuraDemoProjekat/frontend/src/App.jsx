
import React from "react";
import StudentList from "./components/StudentList";

function App() {
  return (
    <div style={styles.appContainer}>
      <h1 style={styles.title}>Eventura CRUD</h1>
      <StudentList />
    </div>
  );
}

const styles = {
  appContainer: {
    maxWidth: "900px",
    margin: "40px auto",
    padding: "20px",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    backgroundColor: "#f9f9f9",
    borderRadius: "8px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  },
  title: {
    textAlign: "center",
    color: "#333",
  },
};

export default App;