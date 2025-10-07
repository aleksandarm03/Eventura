import React from 'react';
import { validatePhone } from '../utils/validation.js';
import './PhoneValidation.css';

const PhoneValidation = ({ phone, showFormatInfo = true }) => {
    const phoneInfo = validatePhone(phone);
    
    if (!phone) return null;



    return (
        <div className="phone-validation">
            <div className="validation-status">
                <span className="status-icon">
                    {phoneInfo.isValid ? '✅' : '❌'}
                </span>
                <span className="status-text" style={{ 
                    color: phoneInfo.isValid ? '#00aa00' : '#ff0000' 
                }}>
                    {phoneInfo.isValid ? 'Validan format' : phoneInfo.message}
                </span>
            </div>

            {/* Prikaži format info samo ako je broj telefona nevalidan */}
            {showFormatInfo && !phoneInfo.isValid && phoneInfo.suggestedFormat && (
                <div className="format-info">
                    <div className="suggested-format">
                        <strong>Preporučeni format:</strong> 
                        <code>{phoneInfo.suggestedFormat}</code>
                    </div>
                </div>
            )}

            {/* Prikaži primere samo ako je broj telefona nevalidan */}
            {!phoneInfo.isValid && (
                <div className="phone-examples">
                    <h5>Primeri validnih formata:</h5>
                    <ul>
                        <li><code>+381601234567</code> - Međunarodni format</li>
                        <li><code>0601234567</code> - Srpski format (konvertuje se u +381601234567)</li>
                        <li><code>+3816012345678</code> - Međunarodni format (duži broj)</li>
                    </ul>
                </div>
            )}

            <div className="validation-details">
                <div className="detail-item">
                    <span className="detail-label">Validnost:</span>
                    <span className={`detail-value ${phoneInfo.isValid ? 'valid' : 'invalid'}`}>
                        {phoneInfo.isValid ? 'Validan' : 'Nevalidan'}
                    </span>
                </div>
                <div className="detail-item">
                    <span className="detail-label">Dužina:</span>
                    <span className="detail-value">{phone.replace(/[\s\-\(\)]/g, '').length} karaktera</span>
                </div>
            </div>
        </div>
    );
};

export default PhoneValidation;
