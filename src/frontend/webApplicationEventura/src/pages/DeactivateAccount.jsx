import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import config from '../config.js';
import { authService } from '../services/authService';
import Navbar from '../Components/Navbar';
import Footer from '../Components/Footer';
import './styles/DeactivateAccount.css';

export default function DeactivateAccount() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setError(t('deactivateAccount.invalidLink'));
      return;
    }
    
    // Odjavi korisnika i obriši token iz memorije
    authService.removeToken();
  }, [token]);

  const handleDeactivate = async () => {
    if (!token) {
      setError(t('deactivateAccount.invalidLink'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${config.BACKEND_BASE_URL}/api/user/deactivate-account`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token })
      });

      if (response.ok) {
        setSuccess(true);
        // Preusmeri na login nakon 3 sekunde
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        const errorData = await response.json();
        setError(errorData.message || t('deactivateAccount.deactivationError'));
      }
    } catch (error) {
      setError(t('deactivateAccount.deactivationErrorRetry'));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/');
  };

  if (!token) {
    return (
      <>
        <Navbar />
        <div className="deactivate-container">
          <div className="deactivate-content">
            <div className="deactivate-icon">❌</div>
            <h1>{t('deactivateAccount.invalidLinkTitle')}</h1>
            <p>{t('deactivateAccount.invalidLinkMessage')}</p>
            <button onClick={handleCancel} className="cancel-button">
              {t('deactivateAccount.returnHome')}
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (success) {
    return (
      <>
        <Navbar />
        <div className="deactivate-container">
          <div className="deactivate-content">
            <div className="deactivate-icon success">✅</div>
            <h1>{t('deactivateAccount.accountDeactivated')}</h1>
            <p>{t('deactivateAccount.accountDeactivatedMessage')}</p>
            <p>{t('deactivateAccount.redirectingToLogin')}</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="deactivate-container">
        <div className="deactivate-content">
          <div className="deactivate-icon">⚠️</div>
          <h1>{t('deactivateAccount.deactivateAccountTitle')}</h1>
          <p>{t('deactivateAccount.deactivateConfirmMessage')}</p>
          <div className="warning-box">
            <strong>{t('deactivateAccount.warning')}</strong> {t('deactivateAccount.warningMessage')}
          </div>
          
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
          
          <div className="deactivate-actions">
            <button 
              onClick={handleDeactivate}
              disabled={loading}
              className="deactivate-button"
            >
              {loading ? t('deactivateAccount.deactivating') : t('deactivateAccount.deactivateButton')}
            </button>
            <button 
              onClick={handleCancel}
              disabled={loading}
              className="cancel-button"
            >
              {t('deactivateAccount.cancel')}
            </button>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
