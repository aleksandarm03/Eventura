import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import '../Components/styles/BasicNameForm.css';

export default function RevertEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = params.get('token');
    const oldEmail = params.get('oldEmail');
    const userId = params.get('userId');
    
    if (!token || !oldEmail || !userId) {
      setStatus('error');
      setMessage('Nedostaju potrebni parametri za vraćanje email-a.');
      return;
    }

    (async () => {
      try {
        const response = await fetch(`${authService.API_BASE_URL}/user/revert-email?token=${token}&oldEmail=${oldEmail}&userId=${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await response.json();
        if (response.ok) {
          setStatus('success');
          setMessage(data.message || 'Email je uspešno vraćen na staru adresu.');
        } else {
          setStatus('error');
          setMessage(data.message || 'Greška pri vraćanju email-a.');
        }
      } catch (err) {
        setStatus('error');
        setMessage('Greška pri komunikaciji sa serverom.');
      }
    })();
  }, [params]);

  return (
    <div style={{ 
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div className="form-container" style={{ 
        backgroundColor: 'white',
        padding: '30px',
        maxWidth: '600px',
        width: '100%',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
        margin: '0',
        textAlign: 'center'
      }}>
        {status === 'loading' && (
          <>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>⏳</div>
            <h2 className="form-title">Vraćanje email adrese</h2>
            <p style={{ color: '#666', marginBottom: '20px' }}>Molimo sačekajte...</p>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              border: '4px solid #f3f3f3', 
              borderTop: '4px solid #667eea', 
              borderRadius: '50%', 
              animation: 'spin 1s linear infinite',
              margin: '0 auto'
            }}></div>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>✅</div>
            <h2 className="form-title">Email uspešno vraćen!</h2>
            <div style={{ 
              backgroundColor: '#d4edda', 
              border: '1px solid #c3e6cb', 
              borderRadius: '8px', 
              padding: '20px', 
              marginBottom: '20px',
              color: '#155724'
            }}>
              <p style={{ margin: '0', fontSize: '16px' }}>{message}</p>
            </div>
            <p style={{ color: '#666', marginBottom: '20px' }}>
              Vaša email adresa je vraćena na prethodnu adresu. Možete nastaviti sa korišćenjem aplikacije.
            </p>
            <button 
              onClick={() => navigate('/')}
              className="form-button"
              style={{ width: '200px' }}
            >
              Nastavi na početnu
            </button>
          </>
        )}
        
        {status === 'error' && (
          <>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>❌</div>
            <h2 className="form-title">Greška pri vraćanju</h2>
            <div style={{ 
              backgroundColor: '#f8d7da', 
              border: '1px solid #f5c6cb', 
              borderRadius: '8px', 
              padding: '20px', 
              marginBottom: '20px',
              color: '#721c24'
            }}>
              <p style={{ margin: '0', fontSize: '16px' }}>{message}</p>
            </div>
            <p style={{ color: '#666', marginBottom: '20px' }}>
              Link za vraćanje email-a je nevažeći ili je istekao. 
              Možete se prijaviti sa trenutnom email adresom ili kontaktirati podršku.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button 
                onClick={() => navigate('/login')}
                className="form-button"
                style={{ 
                  backgroundColor: '#667eea',
                  flex: 1,
                  maxWidth: '150px'
                }}
              >
                Prijavi se
              </button>
              <button 
                onClick={() => navigate('/')}
                className="form-button"
                style={{ 
                  backgroundColor: '#6c757d',
                  flex: 1,
                  maxWidth: '150px'
                }}
              >
                Početna
              </button>
            </div>
          </>
        )}
      </div>
      
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
