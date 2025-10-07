import React from "react";
import IgraciLista from "./IgraciList";
import UpdateIgrac from "./UpdateIgrac";
import DeleteIgrac from "./DeleteIgrac";
import DodajIgraca from "./components/DodajIgraca";

function App() {
  return (
    <div className="App">
      <h1>CRUD Igrači</h1>
      <IgraciLista />
      <hr />
      <UpdateIgrac />
      <hr />
      <DeleteIgrac />
      <hr />
      <DodajIgraca />
    </div>
  );
}

export default App;