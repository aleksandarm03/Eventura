import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import '../Components/styles/BasicNameForm.css';
import { useTranslation } from 'react-i18next';

export default function ChangeEmail() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [newEmail, setNewEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [message, setMessage] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');
    setMessage('');
    
    try {
      await authService.requestEmailChange(newEmail);
      setStatus('success');
      setMessage(t('change_email.success_message'));
    } catch (err) {
      setStatus('error');
      setMessage(err.message || t('change_email.error_message'));
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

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
        margin: '0'
      }}>
        <h2 className="form-title">{t('change_email.title')}</h2>
        
        <div style={{ 
          backgroundColor: '#fff3cd', 
          border: '1px solid #ffeaa7', 
          borderRadius: '8px', 
          padding: '15px', 
          marginBottom: '20px',
          color: '#856404'
        }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#856404' }}>{t('change_email.warning.title')}</h4>
          <p style={{ margin: '0', fontSize: '14px' }}>
            {t('change_email.warning.message')}
          </p>
        </div>
        
        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label className="form-label">{t('change_email.new_email_label')}</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder={t('change_email.new_email_placeholder')}
              required
              className="form-input"
              style={{ width: '100%' }}
            />
          </div>
          
          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button 
              type="button" 
              onClick={handleBack}
              className="form-button"
              style={{ 
                backgroundColor: '#6c757d',
                flex: 1
              }}
            >
              {t('change_email.back_button')}
            </button>
            <button 
              type="submit" 
              disabled={status === 'loading'}
              className="form-button"
              style={{ flex: 1 }}
            >
              {status === 'loading' ? t('change_email.submitting') : t('change_email.submit_button')}
            </button>
          </div>
        </form>
        
        {message && (
          <div style={{ 
            marginTop: '20px', 
            padding: '15px',
            borderRadius: '8px',
            backgroundColor: status === 'error' ? '#f8d7da' : '#d4edda',
            color: status === 'error' ? '#721c24' : '#155724',
            border: `1px solid ${status === 'error' ? '#f5c6cb' : '#c3e6cb'}`
          }}>
            {message}
          </div>
        )}
        
        {status === 'success' && (
          <div style={{ 
            marginTop: '20px',
            padding: '15px',
            backgroundColor: '#e7f3ff',
            border: '1px solid #b3d9ff',
            borderRadius: '8px',
            color: '#004085'
          }}>
            <h4 style={{ margin: '0 0 10px 0' }}>{t('change_email.next_steps.title')}</h4>
            <ol style={{ margin: '0', paddingLeft: '20px' }}>
              {t('change_email.next_steps.steps', { returnObjects: true }).map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}


