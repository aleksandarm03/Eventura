import React, { useState } from 'react';
import PasswordStrengthMeter from './PasswordStrengthMeter.jsx';
import PhoneValidation from './PhoneValidation.jsx';
import { validatePassword, validatePhone } from '../utils/validation.js';
import './ValidationDemo.css';

const ValidationDemo = () => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [hideValidRequirements, setHideValidRequirements] = useState(true); // Kontrola za sakrivanje validnih zahteva

    const handleSubmit = (e) => {
        e.preventDefault();
        
        // Validacija šifre
        const passwordValidation = validatePassword(password);
        if (!passwordValidation.isValid) {
            alert(`Šifra nije validna: ${passwordValidation.message}`);
            return;
        }

        // Validacija telefona
        const phoneValidation = validatePhone(phone);
        if (!phoneValidation.isValid) {
            alert(`Broj telefona nije validan: ${phoneValidation.message}`);
            return;
        }

        // Provera poklapanja šifri
        if (password !== confirmPassword) {
            alert('Šifre se ne poklapaju!');
            return;
        }

        alert('Svi podaci su validni! Forma se može poslati.');
    };

    return (
        <div className="validation-demo">
            <div className="demo-header">
                <h1>🔐 Demo: Regex Validacija Šifre i Telefona</h1>
                <p>Ova stranica demonstrira real-time validaciju šifre i broja telefona koristeći regex</p>
            </div>

            <div className="demo-container">
                {/* Kontrola za sakrivanje validnih zahteva */}
                <div className="demo-controls">
                    <label className="control-checkbox">
                        <input
                            type="checkbox"
                            checked={hideValidRequirements}
                            onChange={(e) => setHideValidRequirements(e.target.checked)}
                        />
                        Sakrij zahteve kada je šifra/broj telefona validan
                    </label>
                </div>
                
                <form onSubmit={handleSubmit} className="demo-form">
                    <div className="form-group">
                        <label htmlFor="password">Šifra:</label>
                        <input
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Unesite šifru..."
                            className="form-input"
                        />
                        
                        {/* Password Strength Meter */}
                        <PasswordStrengthMeter 
                            password={password} 
                            showRequirements={hideValidRequirements} 
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="confirmPassword">Potvrda šifre:</label>
                        <input
                            type="password"
                            id="confirmPassword"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Potvrdite šifru..."
                            className={`form-input ${password !== confirmPassword && confirmPassword ? 'input-error' : ''}`}
                        />
                        
                        {confirmPassword && (
                            <div className={`match-status ${password === confirmPassword ? 'match' : 'no-match'}`}>
                                {password === confirmPassword ? '✓ Šifre se poklapaju' : '✗ Šifre se ne poklapaju'}
                            </div>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="phone">Broj telefona:</label>
                        <input
                            type="text"
                            id="phone"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+381601234567 ili 0601234567"
                            className="form-input"
                        />
                        
                        {/* Phone Validation */}
                        <PhoneValidation 
                            phone={phone} 
                            showFormatInfo={hideValidRequirements} 
                        />
                    </div>

                    <button type="submit" className="submit-btn">
                        Proveri Validnost
                    </button>
                </form>

                <div className="demo-info">
                    <h3>📋 Regex Patterni</h3>
                    
                    <div className="pattern-section">
                        <h4>Šifra:</h4>
                        <ul>
                            <li><strong>Osnovna:</strong> <code>{"^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$"}</code></li>
                            <li><strong>Srednja:</strong> <code>{"^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[!@#$%^&*()_+\\-=\\[\\]{};':\"\\\\|,.<>\\/?]).{8,}$"}</code></li>
                            <li><strong>Jaka:</strong> <code>{"^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[!@#$%^&*()_+\\-=\\[\\]{};':\"\\\\|,.<>\\/?])(?!.*(.)\\1{2,}).{10,}$"}</code></li>
                        </ul>
                    </div>

                    <div className="pattern-section">
                        <h4>Telefon:</h4>
                        <ul>
                            <li><strong>Međunarodni:</strong> <code>{"^\\+[1-9]\\d{1,14}$"}</code></li>
                            <li><strong>Srpski:</strong> <code>{"^(\\+381|0)6[0-9]{7,8}$"}</code></li>
                        </ul>
                    </div>

                    <div className="tips">
                        <h4>💡 Saveti:</h4>
                        <ul>
                            <li>Šifra mora imati minimum 8 karaktera</li>
                            <li>Mora sadržati veliko i malo slovo</li>
                            <li>Mora sadržati broj</li>
                            <li>Preporučuje se specijalan karakter</li>
                            <li>Broj telefona može biti u međunarodnom ili srpskom formatu</li>
                        </ul>
                    </div>
                </div>
            </div>

            <div className="advanced-section">
                <button 
                    className="advanced-toggle"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                >
                    {showAdvanced ? '▼ Sakrij napredne opcije' : '▶ Prikaži napredne opcije'}
                </button>
                
                {showAdvanced && (
                    <div className="advanced-content">
                        <h3>🔧 Napredne Opcije</h3>
                        
                        <div className="advanced-grid">
                            <div className="advanced-item">
                                <h4>Šifra - Detaljna Analiza</h4>
                                <div className="analysis">
                                    <p><strong>Score:</strong> {validatePassword(password).score}/10</p>
                                    <p><strong>Snaga:</strong> {validatePassword(password).strength}</p>
                                    <p><strong>Dužina:</strong> {password.length} karaktera</p>
                                </div>
                            </div>
                            
                            <div className="advanced-item">
                                <h4>Telefon - Detaljna Analiza</h4>
                                <div className="analysis">
                                    <p><strong>Format:</strong> {validatePhone(phone).format}</p>
                                    <p><strong>Validnost:</strong> {validatePhone(phone).isValid ? 'Validan' : 'Nevalidan'}</p>
                                    <p><strong>Čisti broj:</strong> {phone.replace(/[\s\-\(\)]/g, '')}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ValidationDemo;
