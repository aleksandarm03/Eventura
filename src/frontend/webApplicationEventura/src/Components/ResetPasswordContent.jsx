import React, { useState, useEffect } from "react";
import styles from "./styles/Login.module.css";
import { FaHome, FaEye, FaEyeSlash, FaArrowLeft } from 'react-icons/fa';
import logo from "../assets/logo kao svg.png";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from 'react-i18next';
import { authService } from '../services/authService';
import LocationLoader from './LocationLoader';

export default function ResetPasswordContent() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [token, setToken] = useState("");
    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [tokenValid, setTokenValid] = useState(null); // null = checking, true = valid, false = invalid

    // Proveri token iz URL-a pri učitavanju komponente
    useEffect(() => {
        const resetToken = searchParams.get('token');
        if (!resetToken) {
            setError(t('reset_password.error.no_token'));
            setTokenValid(false);
            return;
        }
        
        setToken(resetToken);
        // Token validation će se desiti kada korisnik pošalje formu
        // jer nemamo endpoint za validaciju tokena bez reset-a
        setTokenValid(true);
    }, [searchParams]);

    const handleLogoClick = () => {
        navigate("/");
    };

    const handleBackToLogin = () => {
        navigate("/login");
    };

    const handlePasswordReset = async (e) => {
        e.preventDefault();
        
        if (!email) {
            setError(t('reset_password.error.email_required'));
            return;
        }

        if (!newPassword || !confirmPassword) {
            setError(t('reset_password.error.fields_required'));
            return;
        }

        if (newPassword !== confirmPassword) {
            setError(t('reset_password.error.passwords_dont_match'));
            return;
        }

        if (newPassword.length < 6) {
            setError(t('reset_password.error.password_too_short'));
            return;
        }

        try {
            setIsLoading(true);
            setError("");
            
            await authService.resetPassword(email, newPassword, token);
            
            setSuccess(t('reset_password.success_message'));
            // Odmah preusmeri na login
            setTimeout(() => {
                navigate("/login");
            }, 1500);
        } catch (error) {
            if (error.message.includes("Email adresa nije pronađena")) {
                setError(t('reset_password.error.email_not_found'));
            } else if (error.message.includes("token")) {
                setError(t('reset_password.error.invalid_token'));
            } else {
                setError(t('reset_password.error.reset_failed'));
            }
        } finally {
            setIsLoading(false);
        }
    };

    // Ako token nije valjan, prikaži grešku
    if (tokenValid === false) {
        return (
            <div className={styles.container}>
                <div className={styles.forma}>
                    <div className={styles['login-header']}>
                        <div className={styles['back-icon']} onClick={handleBackToLogin}>
                            <FaArrowLeft />
                        </div>
                        <div className={styles['home-icon']} onClick={handleLogoClick}>
                            <FaHome />
                        </div>
                    </div>
                    
                    <div className={styles['logo-header']} onClick={handleLogoClick}>
                        <div className={styles['logo-wrapper']}>
                            <img src={logo} alt="Eventura logo" className={styles['logo-slika']} />
                        </div>
                    </div>
                    
                    <h2>{t('reset_password.error.title')}</h2>
                    
                    <div className={styles['error-message']}>
                        {error}
                    </div>

                    <div style={{ textAlign: 'center', marginTop: '20px' }}>
                        <button 
                            className={styles.submitButton}
                            onClick={() => navigate('/forgot-password')}
                        >
                            {t('reset_password.request_new_link')}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Ako se token još uvek proverava
    if (tokenValid === null) {
        return (
            <div className={styles.container}>
                <div className={styles.forma}>
                    <div className={styles['login-header']}>
                        <div className={styles['back-icon']} onClick={handleBackToLogin}>
                            <FaArrowLeft />
                        </div>
                        <div className={styles['home-icon']} onClick={handleLogoClick}>
                            <FaHome />
                        </div>
                    </div>
                    
                    <div className={styles['logo-header']} onClick={handleLogoClick}>
                        <div className={styles['logo-wrapper']}>
                            <img src={logo} alt="Eventura logo" className={styles['logo-slika']} />
                        </div>
                    </div>
                    
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '20px'
                    }}>
                      <LocationLoader size="large" />
                      <p>{t('reset_password.checking_token')}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.forma}>
                {/* Header */}
                <div className={styles['login-header']}>
                    <div className={styles['back-icon']} onClick={handleBackToLogin}>
                        <FaArrowLeft />
                    </div>
                    <div className={styles['home-icon']} onClick={handleLogoClick}>
                        <FaHome />
                    </div>
                </div>
                
                <div className={styles['logo-header']} onClick={handleLogoClick}>
                    <div className={styles['logo-wrapper']}>
                        <img src={logo} alt="Eventura logo" className={styles['logo-slika']} />
                    </div>
                </div>
                
                <h2>{t('reset_password.title')}</h2>
                
                {/* Error poruka */}
                {error && (
                    <div className={styles['error-message']}>
                        {error}
                    </div>
                )}
                
                {/* Success poruka */}
                {success && (
                    <div className={styles['success-message']}>
                        {success}
                    </div>
                )}

                {!success && (
                    <form onSubmit={handlePasswordReset}>
                        <p>{t('reset_password.description')}</p>
                        
                        <label className={styles['label-pib']}>
                            <b>{t('reset_password.email_label')}</b>
                        </label>
                        <input
                            type="email"
                            placeholder={t('reset_password.email_placeholder')}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                        
                        <label className={styles['label-pib']}>
                            <b>{t('reset_password.new_password_label')}</b>
                        </label>
                        <div className={styles['password-input-container']}>
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder={t('reset_password.new_password_placeholder')}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                            />
                            <span 
                                className={styles['password-toggle-icon']}
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <FaEye /> : <FaEyeSlash />}
                            </span>
                        </div>

                        <label className={styles['label-pib']}>
                            <b>{t('reset_password.confirm_password_label')}</b>
                        </label>
                        <div className={styles['password-input-container']}>
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder={t('reset_password.confirm_password_placeholder')}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                            <span 
                                className={styles['password-toggle-icon']}
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                                {showConfirmPassword ? <FaEye /> : <FaEyeSlash />}
                            </span>
                        </div>

                        <button 
                            className={`${styles.submitButton} ${isLoading ? styles.loading : ''}`}
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? t('reset_password.submitting') : t('reset_password.submit_button')}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}