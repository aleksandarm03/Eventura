import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { FaHome, FaCheckCircle, FaTimesCircle, FaSpinner } from 'react-icons/fa';
import logo from '../assets/logo_eventura.png';
import './styles/EmailVerification.css';

export default function EmailVerification() {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { login } = useAuth();
    const [verificationStatus, setVerificationStatus] = useState('loading'); // 'loading', 'success', 'error'
    const [message, setMessage] = useState('');
    const [token, setToken] = useState('');

    useEffect(() => {
        const tokenParam = searchParams.get('token');
        if (tokenParam) {
            setToken(tokenParam);
            verifyEmail(tokenParam);
        } else {
            setVerificationStatus('error');
            setMessage(t('email_verification.error.no_token'));
        }
    }, [searchParams]);

    const verifyEmail = async (verificationToken) => {
        try {
            setVerificationStatus('loading');
            const response = await authService.verifyEmail(verificationToken);
            
            if (response && response.token) {
                // Dekodiraj token da proveriš role korisnika
                const tokenData = authService.decodeToken(response.token);
                const userRole = tokenData?.role;
                
                // Sačuvaj token samo za ORGANIZATOR i DOBAVLJAC role
                if (userRole === 'ORGANIZATOR' || userRole === 'DOBAVLJAC') {
                    // Ažuriraj AuthContext sa korisničkim podacima i tokenom
                    login(tokenData, response.token);
                    setVerificationStatus('success');
                    setMessage(response.message || t('email_verification.success.organizer_supplier_message'));
                } else if (userRole === 'KORISNIK') {
                    // Za KORISNIK role, ne čuvaj token - namenjen je mobilnoj aplikaciji
                    setVerificationStatus('success');
                    setMessage(t('email_verification.success.user_message'));
                    // Redirektuj na mobilnu aplikaciju
                    redirectToMobileApp(response.token);
                } else {
                    // Za nepoznate role
                    setVerificationStatus('success');
                    setMessage(response.message || t('email_verification.success.default_message'));
                    // Redirektuj na mobilnu aplikaciju kao fallback
                    redirectToMobileApp(response.token);
                }
            } else {
                setVerificationStatus('error');
                setMessage(response.message || t('email_verification.error.verification_error'));
            }
        } catch (error) {
            setVerificationStatus('error');
            setMessage(error.message || t('email_verification.error.verification_error'));
        }
    };

    const handleLogoClick = () => {
        navigate('/');
    };

    const handleLoginClick = () => {
        navigate('/');
    };

    const redirectToMobileApp = (token) => {
        console.log('Redirecting to mobile app after email verification...');
        
        // Pokušaj da otvoriš mobilnu aplikaciju sa deep link-om
        const mobileAppUrl = `eventura://login?token=${encodeURIComponent(token)}`;
        
        // Pokušaj da otvoriš mobilnu aplikaciju
        window.location.href = mobileAppUrl;
        
        // Ako mobilna aplikacija nije instalirana, prikaži poruku korisniku
        setTimeout(() => {
            // Proveri da li je korisnik još uvek na web stranici
            if (document.visibilityState === 'visible') {
                alert('Molimo vas da otvorite Eventura mobilnu aplikaciju da biste se prijavili. Vaš token je spreman za prijavu.');
                
                // Opcija: možete dodati link za preuzimanje aplikacije
                const downloadApp = confirm('Da li želite da preuzmete Eventura mobilnu aplikaciju?');
                if (downloadApp) {
                    // Ovde možete dodati link za preuzimanje aplikacije
                    window.open('http://softeng.pmf.kg.ac.rs:11024/', '_blank');
                }
            }
        }, 2000);
    };

    const renderContent = () => {
        switch (verificationStatus) {
            case 'loading':
                return (
                    <div className="verification-content">
                        <FaSpinner className="spinner" />
                        <h2>{t('email_verification.loading.title')}</h2>
                        <p>{t('email_verification.loading.message')}</p>
                    </div>
                );
            case 'success':
                return (
                    <div className="verification-content">
                        <FaCheckCircle className="success-icon" />
                        <h2>{t('email_verification.success.title')}</h2>
                        <p>{message}</p>
                        <button onClick={handleLoginClick} className="login-button">
                            {t('email_verification.success.login_button')}
                        </button>
                    </div>
                );
            case 'error':
                return (
                    <div className="verification-content">
                        <FaTimesCircle className="error-icon" />
                        <h2>{t('email_verification.error.title')}</h2>
                        <p>{message}</p>
                        <button onClick={handleLoginClick} className="login-button">
                            {t('email_verification.error.login_button')}
                        </button>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="email-verification-container">
            <div className="verification-header">
                <div className="home-icon" onClick={handleLogoClick}>
                    <FaHome />
                </div>
            </div>
            
            
            
            <div className="verification-body">
                {renderContent()}
            </div>
        </div>
    );
} 