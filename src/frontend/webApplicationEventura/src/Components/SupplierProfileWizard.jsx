import React, { useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import config from '../config.js';
import './styles/BasicNameForm.css';
import BasicForm from './BasicForm';
import CompanyDataForm from './CompanyDataForm';
import { useTranslation } from "react-i18next";
import LocationLoader from './LocationLoader';

export default function SupplierProfileWizard() {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [organizationData, setOrganizationData] = useState({ naziv: '', pib: '', adresa: '', opis: '', logo: '' });
  const [logoPreview, setLogoPreview] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = authService.getToken();
        const payload = authService.decodeToken(token);
        const userId = payload?.id || payload?.userId;
        if (!userId) return;
        const response = await fetch(`${config.API_BASE_URL}/user/${userId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        if (!response.ok) return;
        const userData = await response.json();
        setUser(userData);
        if (userData.organizacija && userData.organizacija.naziv && userData.organizacija.naziv.trim() !== '' && userData.organizacija.naziv !== '/') {
          setOrganizationData({
            naziv: userData.organizacija.naziv || '',
            pib: userData.organizacija.pib || '',
            adresa: userData.organizacija.adresa || '',
            opis: userData.organizacija.opis || '',
            logo: userData.organizacija.logo || ''
          });
          setLogoPreview(userData.organizacija.logo || '');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, []);

  // Handlers for company form
  const handleOrgChange = e => {
    const { name, value } = e.target;
    setOrganizationData(prev => ({ ...prev, [name]: value }));
  };
  const handleLogoChange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      // Konvertuj sliku u base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64String = event.target.result;
        
        // Poziv backend API-ja za skaliranje slike
        const response = await fetch(`${config.API_BASE_URL}/upload/scale-image`, {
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
        
        if (!response.ok) throw new Error(t('basicForm.uploadError'));
        
        const data = await response.json();
        const scaledLogoBase64 = data.scaledImage;
        
        setOrganizationData(prev => ({ ...prev, logo: scaledLogoBase64 }));
        setLogoPreview(scaledLogoBase64);
        
        // Odmah ažuriraj logo u bazi
        const token = authService.getToken();
        const payload = authService.decodeToken(token);
        const userId = payload?.id || payload?.userId;
        if (userId && scaledLogoBase64) {
          const patchRes = await fetch(`${config.API_BASE_URL}/user/${userId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 'organizacija.logo': scaledLogoBase64 })
          });
          if (!patchRes.ok) {
            setError(t('basicForm.updateError'));
          }
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError(t('basicForm.uploadError'));
    }
  };
  const handleRemoveLogo = () => {
    setOrganizationData(prev => ({ ...prev, logo: '' }));
    setLogoPreview('');
  };
  const handleSave = async () => {
    const token = authService.getToken();
    const payload = authService.decodeToken(token);
    const userId = payload?.id || payload?.userId;
    if (!userId) return;
    try {
              const response = await fetch(`${config.API_BASE_URL}/user/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          'organizacija.naziv': organizationData.naziv,
          'organizacija.pib': organizationData.pib,
          'organizacija.adresa': organizationData.adresa,
          'organizacija.opis': organizationData.opis,
          'organizacija.logo': organizationData.logo
        })
      });
      if (!response.ok) {
        setError(t('basicForm.updateError'));
        return;
      }
      localStorage.setItem('profileEdited', '1');
      window.location.href = '/create/resource';
    } catch {
      setError(t('basicForm.updateError'));
    }
  };

  if (loading) return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '400px'
    }}>
      <LocationLoader size="large" />
    </div>
  );
  if (user && user.organizacija && user.organizacija.naziv && user.organizacija.naziv.trim() !== '' && user.organizacija.naziv !== '/') {
    return (
      <CompanyDataForm
        organizationData={organizationData}
        logoPreview={logoPreview}
        onLogoChange={handleLogoChange}
        onOrgChange={handleOrgChange}
        onRemoveLogo={handleRemoveLogo}
        onSave={handleSave}
        loading={loading}
        error={error}
        showBackButton={false}
        showSaveButton={true}
      />
    );
  }
  // Fizičko lice
  return <BasicForm />;
} 