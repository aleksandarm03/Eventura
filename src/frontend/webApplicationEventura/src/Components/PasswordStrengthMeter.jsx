import React from 'react';
import { useTranslation } from 'react-i18next';
import { validatePassword, getPasswordStrengthColor, getPasswordProgress } from '../utils/validation.js';
import './PasswordStrengthMeter.css';

const PasswordStrengthMeter = ({ password, showRequirements = true }) => {
    const { t } = useTranslation();
    const passwordInfo = validatePassword(password, t);
    
    if (!password) return null;

    return (
        <div className="password-strength-meter">
            <div className="strength-display">
                <span className="strength-label">
                    {t('login.passwordStrength.title')} <strong style={{ color: getPasswordStrengthColor(passwordInfo.strength) }}>
                        {t(`login.passwordStrength.strength.${passwordInfo.strength}`)}
                    </strong>
                </span>
                <div className="progress-container">
                    <div 
                        className="progress-bar" 
                        style={{ 
                            width: `${getPasswordProgress(passwordInfo.score)}%`,
                            backgroundColor: getPasswordStrengthColor(passwordInfo.strength)
                        }}
                    ></div>
                </div>
                <span className="strength-score">{t('login.passwordStrength.score')} {passwordInfo.score}/10</span>
            </div>

            {/* Prikaži zahteve samo ako je šifra nevalidna */}
            {showRequirements && !passwordInfo.isValid && (
                <div className="requirements-list">
                    <h4>{t('login.passwordStrength.requirements.title')}</h4>
                    <ul>
                        <li className={passwordInfo.requirements.minLength ? 'met' : 'unmet'}>
                            ✓ {t('login.passwordStrength.requirements.minLength')}
                        </li>
                        <li className={passwordInfo.requirements.uppercase ? 'met' : 'unmet'}>
                            ✓ {t('login.passwordStrength.requirements.uppercase')}
                        </li>
                        <li className={passwordInfo.requirements.lowercase ? 'met' : 'unmet'}>
                            ✓ {t('login.passwordStrength.requirements.lowercase')}
                        </li>
                        <li className={passwordInfo.requirements.number ? 'met' : 'unmet'}>
                            ✓ {t('login.passwordStrength.requirements.number')}
                        </li>
                        <li className={passwordInfo.requirements.special ? 'met' : 'unmet'}>
                            ✓ {t('login.passwordStrength.requirements.specialChar')}
                        </li>
                        <li className={passwordInfo.requirements.noSpaces ? 'met' : 'unmet'}>
                            ✓ {t('login.passwordStrength.requirements.noSpaces')}
                        </li>
                        <li className={passwordInfo.requirements.noConsecutive ? 'met' : 'unmet'}>
                            ✓ {t('login.passwordStrength.requirements.noConsecutive')}
                        </li>
                        <li className={passwordInfo.requirements.noCommonPatterns ? 'met' : 'unmet'}>
                            ✓ {t('login.passwordStrength.requirements.noCommonPatterns')}
                        </li>
                    </ul>
                </div>
            )}

            <div className="password-message" style={{ color: passwordInfo.isValid ? '#00aa00' : '#ff0000' }}>
                {passwordInfo.message}
            </div>
        </div>
    );
};

export default PasswordStrengthMeter;
