import React from 'react';
import { FaTrash } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import './styles/BasicNameForm.css';

export default function CompanyDataForm({
  organizationData,
  logoPreview,
  onLogoChange,
  onOrgChange,
  onRemoveLogo,
  onBack,
  onSave,
  loading,
  error,
  showBackButton = true,
  showSaveButton = true
}) {
  const { t } = useTranslation();





  return (
    <div className="form-container">
      <h2 style={{ textAlign: 'center', marginBottom: 16, color: "black" }}>{t('supplierForm.companyData')}</h2>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
        <div style={{ marginBottom: 8 }}>
          <div style={{ width: 120, height: 120, borderRadius: '50%', border: '2px solid #e0e0e0', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', margin: '0 auto' }}>
            {logoPreview ? (
              <img src={logoPreview.startsWith('data:image') || logoPreview.startsWith('http') ? logoPreview : `data:image/jpeg;base64,${logoPreview}`} alt="Logo firme" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ color: '#888' }}>{t('supplierForm.companyLogo')}</span>
            )}
          </div>
        </div>
        <input
          id="company-logo-upload"
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={onLogoChange}
        />
        <button
          type="button"
          className="custom-file-label"
          style={{ margin: '8px 0', background: '#3498db', color: 'white', border: 'none', borderRadius: 6, padding: '8px 18px', cursor: 'pointer', fontWeight: 600 }}
          onClick={() => document.getElementById('company-logo-upload').click()}
        >
          {t('supplierForm.selectCompanyLogo')}
        </button>
        {logoPreview && (
          <button
            type="button"
            onClick={onRemoveLogo}
            style={{ background: 'none', border: 'none', color: '#e74c3c', marginTop: 4, cursor: 'pointer' }}
            title={t('supplierForm.removeCompanyLogo')}
          >
            <FaTrash size={18} />
          </button>
        )}
      </div>
      <div className="form-group">
        <label className="form-label">{t('supplierForm.companyName')}:</label>
        <input
          type="text"
          name="naziv"
          value={organizationData.naziv}
          onChange={onOrgChange}
          className="form-input"
        />
      </div>
      <div className="form-group">
        <label className="form-label">{t('supplierForm.pib')}:</label>
        <input
          type="text"
          name="pib"
          value={organizationData.pib}
          onChange={onOrgChange}
          className="form-input"
        />
      </div>
      <div className="form-group">
        <label className="form-label">{t('supplierForm.companyAddress')}:</label>
        <input
          type="text"
          name="adresa"
          value={organizationData.adresa}
          onChange={onOrgChange}
          className="form-input"
        />
      </div>
      <div className="form-group">
        <label className="form-label">{t('supplierForm.companyDescription')}:</label>
        <textarea
          name="opis"
          value={organizationData.opis}
          onChange={onOrgChange}
          className="form-input"
          placeholder={t('supplierForm.companyDescriptionPlaceholder')}
          rows={3}
        />
      </div>
      {error && <div className="form-message error">{error}</div>}

            {/* Dugme za promenu lozinke */}
      <div style={{ marginTop: '30px', borderTop: '2px solid #e0e0e0', paddingTop: '20px', textAlign: 'center' }}>
        <h3 style={{ marginBottom: '20px', color: '#333' }}>{t("changePassword.title")}</h3>
        <p style={{ marginBottom: '20px', color: '#666', fontSize: '14px' }}>
          Kliknite na dugme ispod da promenite svoju lozinku
        </p>
        <button
          type="button"
          onClick={() => window.location.href = '/change-password'}
          style={{
            background: '#3498db',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            padding: '12px 24px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = '#2980b9';
            e.target.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = '#3498db';
            e.target.style.transform = 'translateY(0)';
          }}
        >
          {t("changePassword.title")}
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
        {showBackButton && (
          <button type="button" className="submit-button" style={{ background: '#6c63ff', marginRight: 8 }} onClick={onBack}>
            {t('basicForm.back')}
          </button>
        )}
        {showSaveButton && (
          <button type="button" className="submit-button" style={{ background: '#6c63ff' }} onClick={onSave} disabled={loading}>
            {t('basicForm.save')}
          </button>
        )}
      </div>
    </div>
  );
} 