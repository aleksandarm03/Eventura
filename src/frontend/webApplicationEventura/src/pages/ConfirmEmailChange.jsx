import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import '../Components/styles/BasicNameForm.css';

export default function ConfirmEmailChange() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [hasProcessed, setHasProcessed] = useState(false);

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Token za potvrdu promene email-a nije pronađen.');
      return;
    }
    
    // Sprečavanje duplih poziva
    if (hasProcessed) {
      return;
    }
    
    setHasProcessed(true);
    
    (async () => {
      try {
        await authService.confirmEmailChange(token);
        setStatus('success');
        setMessage('Email je uspešno promenjen! Poslali smo vam upozorenje na vašu staru email adresu.');
      } catch (err) {
        setStatus('error');
        setMessage(err.message || 'Greška pri potvrdi promene email-a.');
      }
    })();
  }, [params, hasProcessed]);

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
            <h2 className="form-title">Potvrđivanje promene email-a</h2>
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
            <h2 className="form-title">Email uspešno promenjen!</h2>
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
            
            <div style={{ 
              backgroundColor: '#fff3cd', 
              border: '1px solid #ffeaa7', 
              borderRadius: '8px', 
              padding: '20px', 
              marginBottom: '20px',
              color: '#856404'
            }}>
              <h4 style={{ margin: '0 0 10px 0', color: '#856404' }}>🔔 Važno obaveštenje</h4>
              <p style={{ margin: '0', fontSize: '14px' }}>
                Poslali smo vam upozorenje na vašu <strong>staru email adresu</strong> sa linkom za vraćanje. 
                Ako niste vi inicirali ovu promenu, kliknite na link u email-u da vratite na staru adresu.
              </p>
            </div>
            
            <p style={{ color: '#666', marginBottom: '20px' }}>
              Možete nastaviti sa korišćenjem aplikacije sa vašom novom email adresom.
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
            <h2 className="form-title">Greška pri potvrdi</h2>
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
              Link za potvrdu promene email-a je nevažeći ili je istekao. 
              Možete pokušati ponovo sa novim zahtevom za promenu email-a.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button 
                onClick={() => navigate('/change-email')}
                className="form-button"
                style={{ 
                  backgroundColor: '#667eea',
                  flex: 1,
                  maxWidth: '150px'
                }}
              >
                Promeni email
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


