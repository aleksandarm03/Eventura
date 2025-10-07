import React, { useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import './styles/BasicNameForm.css';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

import { FaTrash, FaCalendarAlt } from 'react-icons/fa';
import { useTranslation } from "react-i18next";
import config from '../config.js';
import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button, Snackbar, Alert } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import LocationLoader from './LocationLoader';

// Funkcija za konvertovanje datuma u prikazni format
function toDisplayFormat(dateStr) {
  if (!dateStr) return '';
  
  try {
    // Ako je datum u ISO formatu (sa T), parsiraj ga kao ISO string
    if (dateStr.includes('T')) {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        console.warn('Invalid ISO date:', dateStr);
        return '';
      }
      const localDay = String(date.getDate()).padStart(2, '0');
      const localMonth = String(date.getMonth() + 1).padStart(2, '0');
      const localYear = date.getFullYear();
      return `${localDay}.${localMonth}.${localYear}`;
    }
    
    // Ako je datum u YYYY-MM-DD formatu (bez vremena)
    if (dateStr.includes('-') && !dateStr.includes('T')) {
      const [year, month, day] = dateStr.split('-');
      // Direktno konvertuj u DD.MM.YYYY format bez kreiranja Date objekta
      return `${day}.${month}.${year}`;
    }
    
    // Fallback - vrati originalni string
    return dateStr;
  } catch (error) {
    console.error('Error in toDisplayFormat:', error, 'for dateStr:', dateStr);
    return '';
  }
}

// Funkcija za konvertovanje datuma u input format
function toInputFormat(dateStr) {
  if (!dateStr) return '';
  const [day, month, year] = dateStr.split('.');
  return `${year}-${month}-${day}`;
}

export default function BasicForm({ 
  initialData = null, 
  onSubmit = null, 
  showSubmitButton = true, 
  customSubmitText = null
}) {
  console.log('BasicForm component rendered with props:', { initialData, onSubmit, showSubmitButton, customSubmitText }); // Debug log
  const { t } = useTranslation();
  const { updateUser } = useAuth();
  const [form, setForm] = useState({ 
    ime: '',
    prezime: '',
    email: '',
    grad: '',
    datumRodjenja: '',
    pol: '',
    telefon: '',
    slika: '',
    drzava: 'RS'
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [telefonError, setTelefonError] = useState('');
  const [deactivating, setDeactivating] = useState(false);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
    duration: 4000
  });

  const navigate = useNavigate();

  useEffect(() => {
    console.log('🎯 BasicForm useEffect triggered with initialData:', initialData); // Debug log
    console.log('🎯 Initial loading state:', loading); // Debug log
    if (initialData) {
      console.log('Using initialData:', initialData); // Debug log
      setForm(initialData);
      setLoading(false);
      return;
    }
    const fetchUserData = async () => {
      try {
        const token = authService.getToken();
        const payload = authService.decodeToken(token);
        const userId = payload?.id || payload?.userId;
        if (!userId) {
          setError(t('basicForm.noUserId'));
          return;
        }
        const response = await fetch(`${config.BACKEND_BASE_URL}/api/user/${userId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        if (!response.ok) {
          throw new Error(t('basicForm.fetchError'));
        }
        const userData = await response.json();
        console.log('User data received:', userData); // Debug log
        
        setForm({
          ime: userData.ime || '',
          prezime: userData.prezime || '',
          email: userData.email || '',
          grad: userData.grad || '',
          datumRodjenja: userData.datumRodjenja ? toDisplayFormat(userData.datumRodjenja) : '',
          pol: userData.pol || '',
          telefon: userData.telefon || '',
          slika: userData.slika || '',
          drzava: userData.drzava || 'RS'
        });
      } catch (error) {
        console.error('Error fetching user data:', error); // Debug log
        setError(t('basicForm.loadingError'));
             } finally {
         console.log('🎯 Setting loading to false'); // Debug log
         setLoading(false);
       }
    };
    fetchUserData();
  }, [initialData]);

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: value
    }));
  };



  const handleImageChange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      // Konvertuj sliku u base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64String = event.target.result;
        
        // Poziv backend API-ja za skaliranje slike
        const response = await fetch(`${config.BACKEND_BASE_URL}/api/upload/scale-image`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authService.getToken()}`
          },
          body: JSON.stringify({ 
            imageData: base64String,
            maxWidth: 400,
            maxHeight: 400,
            quality: 80
          })
        });
        
        if (!response.ok) {
          throw new Error(t('basicForm.uploadError'));
        }
        
        const data = await response.json();
        const scaledImageBase64 = data.scaledImage;
        
        setForm(prev => ({ ...prev, slika: scaledImageBase64 }));
        
        // Odmah ažuriraj sliku u bazi
        const token = authService.getToken();
        const payload = authService.decodeToken(token);
        const userId = payload?.id || payload?.userId;
        if (userId && scaledImageBase64) {
          const patchRes = await fetch(`${config.BACKEND_BASE_URL}/api/user/${userId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ slika: scaledImageBase64 })
          });
          if (!patchRes.ok) {
            setError(t('basicForm.updateError'));
          } else {
            // Ažuriraj korisnika u kontekstu sa novom slikom
            const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
            const updatedUser = { ...currentUser, slika: scaledImageBase64 };
            updateUser(updatedUser);
            
            // Prikaži snackbar notifikaciju za sliku
            showSnackbar(t('basicForm.imageUpdatedSuccess'), 'success', 3000);
          }
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError(t('basicForm.uploadError'));
    }
  };
  
  // Funkcija za proveru da li je slika default avatar
  const isDefaultAvatar = (imageUrl) => {
    if (!imageUrl) return true;
    // Proveri da li je base64 string (počinje sa data:image)
    if (imageUrl.startsWith('data:image')) {
      return false; // Ako je base64, to je custom slika
    }
    return imageUrl.includes('male-face-avatar-icon-set-flat-design-social-media-profiles') || 
           imageUrl.includes('360_F_1166067709_2SooAuPWXp20XkGev7oOT7nuK1VThCsN_dze0ej');
  };

  // Funkcija za proveru da li korisnik ima svoju ličnu sliku
  const hasCustomImage = () => {
    return form.slika && !isDefaultAvatar(form.slika);
  };

  const handleRemoveImage = () => {
    if (window.confirm(t('basicForm.removeImageConfirm'))) {
      // Postavi praznu sliku da se koristi default avatar logika
      setForm(prev => ({ ...prev, slika: '' }));
      
      // Ažuriraj u bazi
      const token = authService.getToken();
      const payload = authService.decodeToken(token);
      const userId = payload?.id || payload?.userId;
      if (userId) {
        fetch(`${config.BACKEND_BASE_URL}/api/user/${userId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ slika: '' })
        }).then(response => {
          if (response.ok) {
            // Ažuriraj korisnika u kontekstu - ukloni sliku
            const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
            const updatedUser = { ...currentUser, slika: '' };
            updateUser(updatedUser);
          }
        });
      }
    }
  };

  const handleSave = async e => {
    e.preventDefault();
    if (form.telefon && !isValidPhoneNumber(form.telefon)) {
      setTelefonError(t('basicForm.phoneError'));
      return;
    } else {
      setTelefonError('');
    }
    if (onSubmit) {
      onSubmit(form);
      return;
    }
    const token = authService.getToken();
    const payload = authService.decodeToken(token);
    const userId = payload?.id || payload?.userId;
    if (!userId) {
      setError(t('basicForm.noUserId'));
      return;
    }
    try {
      // Konvertuj datum u YYYY-MM-DD format bez vremena
      let datumZaBackend = '';
      if (form.datumRodjenja) {
        const [day, month, year] = form.datumRodjenja.split('.');
        datumZaBackend = `${year}-${month}-${day}`;
        console.log('Datum koji se šalje na backend:', datumZaBackend);
      }
      
      const response = await fetch(`${config.BACKEND_BASE_URL}/api/user/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ime: form.ime,
          prezime: form.prezime,
          email: form.email,
          grad: form.grad,
          datumRodjenja: datumZaBackend,
          pol: form.pol,
          telefon: form.telefon,
          slika: form.slika,
          drzava: form.drzava
        })
      });
      if (!response.ok) {
        const errText = await response.text();
        setError(errText || t('basicForm.updateError'));
        return;
      }
      
      // Ažuriraj korisnika u kontekstu sa svim izmenjenim podacima
      const updatedUserData = {
        ime: form.ime,
        prezime: form.prezime,
        email: form.email,
        grad: form.grad,
        datumRodjenja: datumZaBackend,
        pol: form.pol,
        telefon: form.telefon,
        slika: form.slika,
        drzava: form.drzava
      };
      updateUser(updatedUserData);
      
      localStorage.setItem('profileEdited', '1');
      
      // Prikaži snackbar notifikaciju
      console.log('🎉 Showing snackbar notification...');
      showSnackbar(t('basicForm.profileUpdatedSuccess'), 'success', 3000);
      
      // Sačekaj da korisnik vidi toast pre navigacije
      setTimeout(() => {
        // Odredi rutu na osnovu role
        const payload = authService.decodeToken(token);
        const role = payload?.role;
        if (role === 'ORGANIZATOR') {
          navigate('/organizer-dashboard');
        } else if (role === 'DOBAVLJAC') {
          navigate('/create/resource');
        } else {
          window.scrollTo(0, 0);
          navigate('/');
        }
      }, 2000); // 2 sekunde delay
    } catch (error) {
      setError(t('basicForm.error'));
    }
  };

  const handleDeactivateAccount = () => {
    setShowDeactivateDialog(true);
  };

  const handleDeactivateCancel = () => {
    setShowDeactivateDialog(false);
  };

  const showSnackbar = (message, severity = 'success', duration = 4000) => {
    setSnackbar({
      open: true,
      message,
      severity,
      duration
    });
  };

  const handleSnackbarClose = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  const handleDeactivateConfirm = async () => {
    setShowDeactivateDialog(false);
    
    const token = authService.getToken();
    if (!token) {
      setError(t('basicForm.noUserId'));
      return;
    }
    
    setDeactivating(true);
    
    try {
      const response = await fetch(`${config.BACKEND_BASE_URL}/api/user/request-deactivation`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        setSuccess(t('basicForm.deactivationEmailSent'));
      } else {
        const errorData = await response.json();
        setError(errorData.message || t('basicForm.updateError'));
      }
    } catch (error) {
      setError(t('basicForm.updateError'));
    } finally {
      setDeactivating(false);
    }
  };

  function parseDateString(str) {
    if (!str) return null;
    try {
      // Parsiraj DD.MM.YYYY format direktno u Date objekat
      const [day, month, year] = str.split('.');
      
      // Proveri da li su vrednosti validne
      const dayNum = parseInt(day);
      const monthNum = parseInt(month);
      const yearNum = parseInt(year);
      
      if (isNaN(dayNum) || isNaN(monthNum) || isNaN(yearNum)) {
        console.warn('Invalid date values:', { day, month, year });
        return null;
      }
      
      // Proveri da li su vrednosti u validnim opsezima
      if (dayNum < 1 || dayNum > 31 || monthNum < 1 || monthNum > 12 || yearNum < 1900 || yearNum > 2100) {
        console.warn('Date values out of range:', { day: dayNum, month: monthNum, year: yearNum });
        return null;
      }
      
      // Kreiram Date objekat u lokalnoj vremenskoj zoni bez vremena
      const date = new Date(yearNum, monthNum - 1, dayNum, 12, 0, 0, 0);
      
      // Proveri da li je datum validan
      if (isNaN(date.getTime())) {
        console.warn('Invalid date created:', date);
        return null;
      }
      
      return date;
    } catch (error) {
      console.error('Error in parseDateString:', error, 'for str:', str);
      return null;
    }
  }

  function formatDateToString(date) {
    if (!date) return '';
    
    try {
      // Proveri da li je datum validan
      if (isNaN(date.getTime())) {
        console.warn('Invalid date in formatDateToString:', date);
        return '';
      }
      
      // Formatiraj datum u DD.MM.YYYY format
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}.${month}.${year}`;
    } catch (error) {
      console.error('Error in formatDateToString:', error, 'for date:', date);
      return '';
    }
  }

    if (loading) {
    console.log('🎯 BasicForm is loading...', { loading }); // Debug log
    return (
      <div style={{ 
        position: 'relative', 
        width: '100%', 
        height: '400px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <LocationLoader 
          key={`loading-${Date.now()}`}
          size="large"
          text=""
          showText={false}
        />
      </div>
    );
  }

  return (
    <div className="form-container">
      <h2 className="form-title">{t('basicForm.title')}</h2>
      {error && <div className="form-message error">{error}</div>}
      {success && <div className="form-message success" style={{ color: 'green', backgroundColor: '#d4edda', border: '1px solid #c3e6cb', padding: '10px', borderRadius: '5px', marginBottom: '15px' }}>{success}</div>}
      <form onSubmit={handleSave}>
        <div className="avatar-section avatar-section-top">
          <div className="avatar-preview" onClick={() => document.getElementById('file-upload').click()}>
            <img
              src={form.slika ? (form.slika.startsWith('data:image') || form.slika.startsWith('http') ? form.slika : `data:image/jpeg;base64,${form.slika}`) : '/default-avatar.png'}
              alt="Preview"
              className="avatar-img"
            />
          </div>
          <div className="image-controls">
            <label htmlFor="file-upload" className="custom-file-label">
              {t('basicForm.changeProfileImage')}
            </label>
            {hasCustomImage() && (
              <button
                type="button"
                onClick={handleRemoveImage}
                className="remove-image-btn-text"
                title={t('basicForm.removeProfileImage')}
              >
                
                <FaTrash size={18} />
              </button>
            )}
          </div>
          <input
            id="file-upload"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            style={{ display: 'none' }}
          />
        </div>
        <div className="top-row">
          <div className="name-fields-row">
            <div className="form-group-inline">
              <label className="form-label">{t('basicForm.firstName')}:</label>
              <input 
                type="text" 
                name="ime" 
                value={form.ime} 
                onChange={handleChange} 
                required 
                className="form-input"
              />
            </div>
            <div className="form-group-inline">
              <label className="form-label">{t('basicForm.lastName')}:</label>
              <input 
                type="text" 
                name="prezime" 
                value={form.prezime} 
                onChange={handleChange} 
                required 
                className="form-input"
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">{t('basicForm.phone')}:</label>
          <div className="phone-input-container">
            <PhoneInput
              international
              defaultCountry={form.drzava}
              value={form.telefon}
              onChange={value => setForm(prev => ({ ...prev, telefon: value }))}
            />
          </div>
          {telefonError && <div style={{ color: 'red', fontSize: '0.8rem', marginTop: '0.5rem' }}>{t('basicForm.phoneError')}</div>}
        </div>
        <div className="form-group">
          <label className="form-label">{t('basicForm.city')}:</label>
          <input
            type="text"
            name="grad"
            value={form.grad}
            onChange={handleChange}
            className="form-input"
            placeholder={t('basicForm.cityPlaceholder')}
          />
        </div>
        
        <div style={{ display: 'flex', gap: '20px', marginTop: '20px' }}>
          <div style={{ flex: 1 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: '8px' }}>{t('basicForm.birthDate')}:</label>
            <div className="date-picker-container">
              <DatePicker
                selected={form.datumRodjenja && form.datumRodjenja.includes('.') ? parseDateString(form.datumRodjenja) : null}
                onChange={date => {
                  if (date) {
                    setForm(prev => ({ ...prev, datumRodjenja: formatDateToString(date) }));
                  } else {
                    setForm(prev => ({ ...prev, datumRodjenja: '' }));
                  }
                }}
                dateFormat={t('basicForm.dateFormat')}
                placeholderText={t('basicForm.datePlaceholder')}
                className="form-input"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
                maxDate={new Date()}
                useWeekdaysShort={false}
                strictParsing={false}
                dateFormatCalendar="MMMM yyyy"
              />
              <FaCalendarAlt 
                className="date-picker-icon" 
                onClick={() => {
                  const dateInput = document.querySelector('.date-picker-container input');
                  if (dateInput) {
                    dateInput.focus();
                  }
                }}
              />
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: '8px' }}>{t('basicForm.gender')}:</label>
            <select 
              name="pol" 
              value={form.pol} 
              onChange={handleChange}
              className="form-select"
            >
              <option value="">{t('basicForm.selectGender')}</option>
              <option value="Muško">{t('basicForm.male')}</option>
              <option value="Žensko">{t('basicForm.female')}</option>
              <option value="Drugo">{t('basicForm.other')}</option>
            </select>
          </div>
        </div>

        <div style={{ 
          marginTop: '30px', 
          display: 'flex', 
          justifyContent: 'space-between',
          gap: '20px',
          flexWrap: 'wrap'
        }}>
          <button
            type="button"
            onClick={() => navigate('/change-password')}
            style={{
              background: 'transparent',
              color: '#3498db',
              border: '2px solid #3498db',
              borderRadius: '6px',
              padding: '12px 24px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              transition: 'all 0.3s ease',
              flex: 1,
              minWidth: '150px',
              outline: 'none'
            }}
            onFocus={(e) => {
              e.target.style.outline = 'none';
            }}
            onMouseEnter={(e) => {
              e.target.style.background = '#3498db';
              e.target.style.color = 'white';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 4px 12px rgba(52, 152, 219, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'transparent';
              e.target.style.color = '#3498db';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
          >
            {t('changePassword.title')}
          </button>
          
          <button
            type="button"
            onClick={() => navigate('/change-email')}
            style={{
              background: 'transparent',
              color: '#c084fc',
              border: '2px solid #c084fc',
              borderRadius: '6px',
              padding: '12px 24px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              transition: 'all 0.3s ease',
              flex: 1,
              minWidth: '150px',
              outline: 'none'
            }}
            onFocus={(e) => {
              e.target.style.outline = 'none';
            }}
            onMouseEnter={(e) => {
              e.target.style.background = '#c084fc';
              e.target.style.color = 'white';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 4px 12px rgba(192, 132, 252, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'transparent';
              e.target.style.color = '#c084fc';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
          >
            {t('change_email.button_text')}
          </button>
          
          <button 
            type="button" 
            onClick={handleDeactivateAccount}
            disabled={deactivating}
            style={{
              background: 'transparent',
              color: '#e74c3c',
              border: '2px solid #e74c3c',
              borderRadius: '6px',
              padding: '10px 20px',
              cursor: deactivating ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              opacity: deactivating ? 0.6 : 1,
              flex: 1,
              minWidth: '150px',
              outline: 'none'
            }}
            onFocus={(e) => {
              e.target.style.outline = 'none';
            }}
            onMouseEnter={(e) => {
              if (!deactivating) {
                e.target.style.background = '#e74c3c';
                e.target.style.color = 'white';
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 4px 12px rgba(231, 76, 60, 0.3)';
              }
            }}
            onMouseLeave={(e) => {
              if (!deactivating) {
                e.target.style.background = 'transparent';
                e.target.style.color = '#e74c3c';
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }
            }}
          >
            {deactivating ? t('basicForm.sendingRequest') : t('basicForm.requestDeactivation')}
          </button>
        </div>
        
        {/* Dugme za čuvanje promena - na dnu */}
        {showSubmitButton && (
          <div style={{ marginTop: '30px', textAlign: 'center' }}>
            <button 
              type="submit" 
              className="submit-button"
              style={{ outline: 'none' }}
              onFocus={(e) => {
                e.target.style.outline = 'none';
              }}
            >
              {customSubmitText || t('basicForm.save')}
            </button>
          </div>
        )}
        
        {/* Napomena o deaktivaciji sa zvezdicom */}
        <div style={{ marginTop: '15px', textAlign: 'center' }}>
          <p style={{ 
            fontSize: '12px', 
            color: '#666', 
            margin: '0 auto',
            maxWidth: '400px'
          }}>
            <span style={{ color: '#e74c3c', fontWeight: 'bold' }}>*</span> {t('basicForm.deactivationNote')}
          </p>
        </div>
      </form>

      {/* Deactivation Confirmation Dialog */}
      <Dialog 
        open={showDeactivateDialog} 
        onClose={handleDeactivateCancel}
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: '16px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
            border: '1px solid #e1e5e9',
          }
        }}
      >
        <DialogTitle 
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: '#dc2626',
            fontWeight: '700',
            fontSize: '1.25rem',
            padding: '1.5rem 1.5rem 0 1.5rem',
          }}
        >
          <WarningIcon sx={{ color: '#dc2626', width: '24px', height: '24px' }} />
          {t('basicForm.deactivationDialogTitle')}
        </DialogTitle>
        <DialogContent sx={{ padding: '1rem 1.5rem' }}>
          <DialogContentText 
            sx={{
              color: '#374151',
              fontSize: '1rem',
              lineHeight: '1.6',
            }}
          >
            {t('basicForm.deactivationDialogMessage')}
            <br />
            <strong>{t('basicForm.deactivationDialogWarning')}</strong>
          </DialogContentText>
        </DialogContent>
        <DialogActions 
          sx={{
            padding: '1rem 1.5rem 1.5rem 1.5rem',
            gap: '1rem',
          }}
        >
          <Button 
            onClick={handleDeactivateCancel}
            sx={{
              color: '#6b7280',
              borderColor: '#d1d5db',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              fontWeight: '600',
              textTransform: 'none',
              transition: 'all 0.3s ease',
              outline: 'none',
              '&:hover': {
                backgroundColor: '#f3f4f6',
                borderColor: '#9ca3af',
              },
              '&:focus': {
                outline: 'none',
              }
            }}
            variant="outlined"
            onFocus={(e) => {
              e.target.style.outline = 'none';
            }}
          >
            {t('basicForm.cancel')}
          </Button>
          <Button 
            onClick={handleDeactivateConfirm}
            disabled={deactivating}
            sx={{
              background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
              color: 'white',
              border: 'none',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              fontWeight: '600',
              textTransform: 'none',
              transition: 'all 0.3s ease',
              outline: 'none',
              '&:hover': {
                transform: 'translateY(-1px)',
                boxShadow: '0 4px 12px rgba(220, 38, 38, 0.3)',
              },
              '&:focus': {
                outline: 'none',
              },
              '&:disabled': {
                opacity: 0.6,
                transform: 'none',
                boxShadow: 'none',
              }
            }}
            variant="contained"
            onFocus={(e) => {
              e.target.style.outline = 'none';
            }}
          >
            {deactivating ? t('basicForm.sendingRequest') : t('basicForm.requestDeactivation')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar notifikacija */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={snackbar.duration}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert 
          onClose={handleSnackbarClose} 
          severity={snackbar.severity}
          sx={{ 
            width: '100%',
            '& .MuiAlert-message': {
              fontSize: '16px',
              fontWeight: '500'
            }
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
  
  console.log('BasicForm component about to return, form state:', form); // Debug log
} 