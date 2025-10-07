import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import LocationLoader from './LocationLoader';
import { validateTokenWithServer } from '../services/httpInterceptor';

const RouteGuard = ({ children, requiredRole = null, requireAuth = true, redirectTo = '/not-found' }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const { user, token, decodedToken, loading: authLoading, justLoggedOut, setJustLoggedOut } = useAuth();
    const [isLoading, setIsLoading] = useState(true);
    const [hasAccess, setHasAccess] = useState(false);

    useEffect(() => {
        // Čekaj da se završi inicijalno učitavanje AuthContext-a
        if (authLoading) {
            return;
        }

        // Resetuj loading state samo ako nije već u loading stanju
        if (!isLoading) {
            setIsLoading(true);
        }

        const checkAccess = async () => {
            const isLoggedIn = !!token;
        
            // Ako stranica ne zahteva autentifikaciju (npr. login, register, homepage)
            if (!requireAuth) {
                // Ako je korisnik IZLOGOVAN i na /, ostavi ga tu (homepage je public)
                if (!isLoggedIn && location.pathname === '/') {   // NOVO
                    setHasAccess(true);
                    setIsLoading(false);
                    return;
                }
        
                // Ako je korisnik ulogovan, blokiraj pristup login stranici
                if (isLoggedIn && location.pathname === '/login') {
                    window.scrollTo(0, 0);
                    navigate('/');
                    return;
                }
        
                // Ako je korisnik ulogovan i pokušava pristupiti početnoj stranici, preusmeri na dashboard
                if (isLoggedIn && location.pathname === '/') {
                    const userRole = decodedToken?.role;
        
                    if (userRole === 'ORGANIZATOR') {
                        navigate('/organizer-dashboard');
                    } else if (userRole === 'DOBAVLJAC') {
                        navigate('/create/resource');
                    } else {
                        window.scrollTo(0, 0);
                        navigate('/'); // fallback
                    }
                    return;
                }
        
                setHasAccess(true);
                setIsLoading(false);
                return;
            }
        
            // Ako stranica zahteva autentifikaciju
            if (!isLoggedIn) {
                if (justLoggedOut) {
                    setJustLoggedOut(false);   // reset flag
                    navigate('/');             // idi na početnu
                    return;
                }

                if (location.pathname.startsWith('/organizer-dashboard') || location.pathname.startsWith('/create/resource')) {
                    navigate('/not-found');
                } else {
                    navigate('/login', { 
                        state: { 
                            from: location.pathname,
                            redirectMessage: t('auth.login_required')
                        }
                    });
                }
                return;
            }
        
            // Ako nema zahtevanu ulogu, proveri da li je potrebna
            if (requiredRole) {
                const userRole = decodedToken?.role;
        
                if (userRole !== requiredRole) {
                    console.log(`Access denied: Required role ${requiredRole}, user has ${userRole}`);
                    navigate(redirectTo, {
                        state: {
                            fromProtectedRoute: true,
                            requiredRole: requiredRole,
                            userRole: userRole
                        }
                    });
                    return;
                }
        
                // Dodatna validacija token-a sa serverom za kritične rute
                if (requiredRole === 'ORGANIZATOR' || requiredRole === 'DOBAVLJAC') {
                    const isValidToken = await validateTokenWithServer();
                    if (!isValidToken) {
                        console.log('Token validation failed, redirecting to login');
                        navigate('/login');
                        return;
                    }
                }
            }
        
            setHasAccess(true);
            setIsLoading(false);
        };

        checkAccess();
    }, [navigate, location, requiredRole, requireAuth, redirectTo, token, decodedToken, authLoading]);

    // Prikaži loading dok se AuthContext učitava ili dok se proverava pristup
    if (authLoading || isLoading) {
        return (
            <div style={{ 
                position: 'relative', 
                width: '100%', 
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}>
                <LocationLoader 
                    size="large"
                />
            </div>
        );
    }

    return hasAccess ? children : null;
};

export default RouteGuard; 