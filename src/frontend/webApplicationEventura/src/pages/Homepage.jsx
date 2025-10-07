import React, { useState, useEffect } from 'react';
import Hero from '../Components/Hero';
import Card from '../Components/Card';
import HowItWorks from '../Components/HowItWorks';
import Testimonials from '../Components/Testimonials';
import CTABanner from '../Components/CTABanner';
import Navbar from '../Components/Navbar';
import Footer from '../Components/Footer';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import config from '../config.js';

const Homepage = () => {
  const { user, token } = useAuth();
  const [showCRMModal, setShowCRMModal] = useState(false);

  useEffect(() => {
    const checkCRMStatus = async () => {
      // Proveri da li je korisnik ulogovan
      if (!user || !token) return;

      try {
        const decoded = authService.decodeToken(token);
        const userId = decoded?.id || decoded?.userId;
        if (!userId) return;

        // Učitaj korisničke podatke
        const response = await fetch(`${config.API_BASE_URL}/user/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
          const userData = await response.json();
          // Ako korisnik nije popunio CRM pitanja, prikaži modal
          if (!userData.CRM) {
            setShowCRMModal(true);
          }
        }
      } catch (error) {
        console.error('Error checking CRM status:', error);
      }
    };

    checkCRMStatus();
  }, [user, token]);

  const handleCRMComplete = () => {
    setShowCRMModal(false);
  };

  return (
    <div>
      <Navbar />
      <Hero />
      <Card />
      <HowItWorks />
      <CTABanner />
      <Testimonials />
      <Footer />
      
      {/* CRM Modal */}
      {showCRMModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '12px',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '80vh',
            overflow: 'auto'
          }}>
            <h3 style={{ margin: '0 0 1rem 0', textAlign: 'center' }}>
              Personalizacija iskustva
            </h3>
            <p style={{ margin: '0 0 1.5rem 0', textAlign: 'center', color: '#666' }}>
              Kako bismo vam pružili bolje iskustvo, molimo vas da odgovorite na nekoliko pitanja.
            </p>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button 
                onClick={() => setShowCRMModal(false)}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  background: 'white',
                  cursor: 'pointer'
                }}
              >
                Preskoči
              </button>
              <button 
                onClick={() => {
                  // Preusmeri na stranicu za preferencije ili otvori kompletniji modal
                  window.alert('Ovde bi se otvorila forma za preferencije');
                  handleCRMComplete();
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: 'none',
                  borderRadius: '6px',
                  background: '#4f46e5',
                  color: 'white',
                  cursor: 'pointer'
                }}
              >
                Popuni preferencije
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Homepage;