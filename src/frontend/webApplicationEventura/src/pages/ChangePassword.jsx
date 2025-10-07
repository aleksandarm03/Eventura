import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import PasswordStrengthMeter from '../Components/PasswordStrengthMeter';
import '../Components/styles/BasicNameForm.css';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';

export default function ChangePassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [showPasswords, setShowPasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false
  });

  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [confirmPasswordError, setConfirmPasswordError] = useState('');

  const handlePasswordChange = e => {
    const { name, value } = e.target;
    setPasswordForm(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Resetuj greške kada korisnik počne da kuca
    if (name === 'newPassword' || name === 'confirmPassword') {
      setPasswordError('');
    }
    
    // Validacija potvrde lozinke u realnom vremenu
    if (name === 'newPassword' || name === 'confirmPassword') {
      if (passwordForm.newPassword && passwordForm.confirmPassword) {
        if (name === 'newPassword') {
          // Ako se menja nova lozinka, proveri sa trenutnom potvrdom
          if (value !== passwordForm.confirmPassword) {
            setConfirmPasswordError(t('changePassword.passwordsDontMatchError'));
          } else {
            setConfirmPasswordError('');
          }
        } else if (name === 'confirmPassword') {
          // Ako se menja potvrda, proveri sa trenutnom novom lozinkom
          if (value !== passwordForm.newPassword) {
            setConfirmPasswordError(t('changePassword.passwordsDontMatchError'));
          } else {
            setConfirmPasswordError('');
          }
        }
      } else {
        setConfirmPasswordError('');
      }
    }
  };

  const togglePasswordVisibility = (fieldName) => {
    setShowPasswords(prev => ({
      ...prev,
      [fieldName]: !prev[fieldName]
    }));
  };

  const handleChangePassword = async () => {
    // Validacija
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordError(t('changePassword.allFieldsRequired'));
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError(t('changePassword.passwordsDontMatch'));
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setPasswordError(t('changePassword.passwordTooShort'));
      return;
    }

    setChangingPassword(true);
    setPasswordError('');
    setPasswordSuccess('');
    setConfirmPasswordError('');

    try {
      await authService.changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      setPasswordSuccess(t('changePassword.passwordChangedSuccess'));
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      
      // Automatski navigiraj nazad nakon 2 sekunde
      setTimeout(() => {
        navigate(-1);
      }, 2000);
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setChangingPassword(false);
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
      <h2 className="form-title">{t('changePassword.title')}</h2>
      
      {passwordError && <div className="form-message error">{passwordError}</div>}
      {passwordSuccess && <div className="form-message success">{passwordSuccess}</div>}
      
      <div className="form-group">
        <label className="form-label">{t('changePassword.currentPassword')}:</label>
        <div className="password-input-container">
          <input
            type={showPasswords.currentPassword ? "text" : "password"}
            name="currentPassword"
            value={passwordForm.currentPassword}
            onChange={handlePasswordChange}
            className="form-input"
            placeholder={t('changePassword.currentPasswordPlaceholder')}
            style={{ paddingRight: '45px' }}
          />
          <button
            type="button"
            onClick={() => togglePasswordVisibility('currentPassword')}
            className="password-toggle-btn"
            title={showPasswords.currentPassword ? t('changePassword.hidePassword') : t('changePassword.showPassword')}
            style={{ outline: 'none' }}
            onFocus={(e) => {
              e.target.style.outline = 'none';
            }}
          >
            {showPasswords.currentPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
          </button>
        </div>
      </div>
      
      <div className="form-group">
        <label className="form-label">{t('changePassword.newPassword')}:</label>
        <div className="password-input-container">
          <input
            type={showPasswords.newPassword ? "text" : "password"}
            name="newPassword"
            value={passwordForm.newPassword}
            onChange={handlePasswordChange}
            className="form-input"
            placeholder={t('changePassword.newPasswordPlaceholder')}
            style={{ paddingRight: '45px' }}
          />
          <button
            type="button"
            onClick={() => togglePasswordVisibility('newPassword')}
            className="password-toggle-btn"
            title={showPasswords.newPassword ? t('changePassword.hidePassword') : t('changePassword.showPassword')}
            style={{ outline: 'none' }}
            onFocus={(e) => {
              e.target.style.outline = 'none';
            }}
          >
            {showPasswords.newPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
          </button>
        </div>
        {passwordForm.newPassword && (
          <PasswordStrengthMeter password={passwordForm.newPassword} />
        )}
      </div>
      
      <div className="form-group">
        <label className="form-label">{t('changePassword.confirmPassword')}:</label>
        <div className="password-input-container">
          <input
            type={showPasswords.confirmPassword ? "text" : "password"}
            name="confirmPassword"
            value={passwordForm.confirmPassword}
            onChange={handlePasswordChange}
            className={`form-input ${confirmPasswordError ? 'error-input' : ''}`}
            placeholder={t('changePassword.confirmPasswordPlaceholder')}
            style={{ paddingRight: '45px' }}
          />
          <button
            type="button"
            onClick={() => togglePasswordVisibility('confirmPassword')}
            className="password-toggle-btn"
            title={showPasswords.confirmPassword ? t('changePassword.hidePassword') : t('changePassword.showPassword')}
            style={{ outline: 'none' }}
            onFocus={(e) => {
              e.target.style.outline = 'none';
            }}
          >
            {showPasswords.confirmPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
          </button>
        </div>
      </div>
      
      <div style={{ 
        fontSize: '12px', 
        color: '#666', 
        marginTop: '15px',
        textAlign: 'center',
        maxWidth: '400px',
        margin: '15px auto 0'
      }}>
        <p style={{ marginBottom: '8px' }}><strong>{t('changePassword.passwordRequirements')}:</strong></p>
        <ul style={{ textAlign: 'left', display: 'inline-block', margin: '0', paddingLeft: '20px' }}>
          <li>{t('changePassword.minLength')}</li>
          <li>{t('changePassword.recommended')}</li>
        </ul>
      </div>
      
      <div style={{ display: 'flex', gap: '15px', marginTop: '25px' }}>
        <button
          type="button"
          onClick={handleBack}
          style={{
            flex: 1,
            background: '#6c757d',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            padding: '12px 24px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            outline: 'none'
          }}
          onFocus={(e) => {
            e.target.style.outline = 'none';
          }}
        >
          {t('changePassword.back')}
        </button>
        
        <button
          type="button"
          onClick={handleChangePassword}
          disabled={changingPassword}
          style={{
            flex: 2,
            background: '#3498db',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            padding: '12px 24px',
            cursor: changingPassword ? 'not-allowed' : 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            opacity: changingPassword ? 0.6 : 1,
            outline: 'none'
          }}
          onFocus={(e) => {
            e.target.style.outline = 'none';
          }}
        >
          {changingPassword ? t('changePassword.changingPassword') : t('changePassword.changePassword')}
        </button>
      </div>
    </div>
    </div>
  );
}
