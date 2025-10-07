import React, { useState, useEffect } from "react";
import styles from "./styles/Login.module.css";
import { FaHome, FaEye, FaEyeSlash, FaArrowLeft } from 'react-icons/fa';
import logo from "../assets/logo kao svg.png";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from 'react-i18next';
import { authService } from '../services/authService';

export default function ForgotPasswordContent() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleLogoClick = () => {
        navigate("/");
    };

    const handleBackToLogin = () => {
        navigate("/login");
    };

    const handleEmailSubmit = async (e) => {
        e.preventDefault();
        if (!email) {
            setError(t('forgot_password.email_required'));
            return;
        }

        try {
            setIsLoading(true);
            setError("");
            
            await authService.forgotPassword(email);
            
            setSuccess(t('forgot_password.success_message'));
        } catch (error) {
            setError(t('forgot_password.error_message'));
        } finally {
            setIsLoading(false);
        }
    };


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
                
                <h2>{t('forgot_password.title')}</h2>
                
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
                    <form onSubmit={handleEmailSubmit}>
                        <p>{t('forgot_password.description')}</p>
                        
                        <label className={styles['label-pib']}>
                            <b>{t('forgot_password.email_label')}</b>
                        </label>
                        <input
                            type="email"
                            placeholder={t('forgot_password.email_placeholder')}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        <button
                            className={`${styles.submitButton} ${isLoading ? styles.loading : ''}`}
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? t('forgot_password.submitting') : t('forgot_password.submit_button')}
                        </button>
                    </form>
                )}

                {success && (
                    <div style={{ textAlign: 'center', marginTop: '20px' }}>
                        <button
                            className={styles.submitButton}
                            onClick={() => navigate('/login')}
                        >
                            {t('forgot_password.back_to_login')}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
} 