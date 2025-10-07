const BASE_URL = "http://localhost:5121/api/Employees";

// Dohvatanje svih zaposlenih
export async function getEmployees() {
  try {
    const res = await fetch(BASE_URL);
    if (!res.ok) throw new Error("Greška pri dohvatanju zaposlenih");
    return await res.json();
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

// Dodavanje novog zaposlenog
export async function addEmployee(employee) {
  try {
    const res = await fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(employee),
    });
    if (!res.ok) throw new Error("Greška pri dodavanju zaposlenog");
    return await res.json();
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

// Brisanje zaposlenog
export async function deleteEmployee(id) {
  try {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: "DELETE"
    });
    if (!res.ok) throw new Error("Greška pri brisanju zaposlenog");
    return true; 
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

export async function getEmployeeById(id) {
  try {
    const res = await fetch(`${BASE_URL}/${id}`);
    if (!res.ok) throw new Error("Greška pri dohvatanju zaposlenog");
    return await res.json();
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}


export async function updateEmployee(id, employeeData) {
  try {
    console.log("ID:", id);
    console.log("Podaci koji se šalju:", employeeData);

    const res = await fetch(`${BASE_URL}/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(employeeData)
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("Greška sa servera:", errorText);
      throw new Error(`Greška pri ažuriranju: ${res.status}`);
    }

    if (res.status === 204) {
      console.log("Uspešno ažuriran (bez sadržaja)");
      return null;
    }

    const data = await res.json();
    console.log("Uspešno ažuriran:", data);
    return data;

  } catch (error) {
    console.error("Zajebao si nesto:", error);
    throw error;
  }
}
