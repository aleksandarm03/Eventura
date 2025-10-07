import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './styles/NotFound.css';

export default function NotFoundContent() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();

    // Proveri da li je korisnik došao sa zaštićene stranice
    const fromProtectedRoute = location.state?.fromProtectedRoute;

    const handleGoBack = () => {
        // Uvek koristi standardnu navigaciju nazad
        navigate(-1);
    };

    const handleGoHome = () => {
        window.scrollTo(0, 0);
        navigate('/');
    };

    return (
        <div className="not-found-container">
            <div className="not-found-content">
                <h1 className="not-found-title">404</h1>
                <h2 className="not-found-subtitle">{t('notFound.title')}</h2>
                <p className="not-found-message">
                    {fromProtectedRoute 
                        ? t('notFound.access_denied') 
                        : t('notFound.message')
                    }
                </p>
                <div className="not-found-actions">
                    <button 
                        className="not-found-btn primary"
                        onClick={handleGoHome}
                    >
                        {t('notFound.goHome')}
                    </button>
                    <button 
                        className="not-found-btn secondary"
                        onClick={handleGoBack}
                    >
                        {t('notFound.goBack')}
                    </button>
                </div>
            </div>
        </div>
    );
}