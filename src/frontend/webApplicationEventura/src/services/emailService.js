import config from '../config.js';

const API_URL = config.BACKEND_BASE_URL;

export const emailService = {
  sendContactMessage: async ({ name, lastname, email, message }) => {
    const response = await fetch(`${API_URL}/api/contact/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: `${name} ${lastname}`,
        email,
        subject: "Poruka sa kontakt forme",
        message
      })
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Greška pri slanju poruke.");
    }
    return response.json();
  }
}; 