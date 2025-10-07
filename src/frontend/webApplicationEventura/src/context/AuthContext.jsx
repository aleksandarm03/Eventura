import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { validateTokenWithServer } from '../services/httpInterceptor';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const [decodedToken, setDecodedToken] = useState(null);
    const [justLoggedOut, setJustLoggedOut] = useState(false);

    useEffect(() => {
        // Proveri da li postoji token u localStorage
        const storedToken = localStorage.getItem('authToken');
        
        if (storedToken) {
            try {
                setToken(storedToken);
                // Dekodiraj token za brže pristupe
                const decoded = authService.decodeToken(storedToken);
                setDecodedToken(decoded);
                setUser(decoded); // Koristi dekodirani token kao user podatke
                
                // Validiraj token sa serverom u pozadini
                validateTokenWithServer().then(isValid => {
                    if (!isValid) {
                        console.warn('Token validation failed, logging out');
                        logout();
                    }
                });
            } catch (error) {
                console.error('Error parsing stored token:', error);
                localStorage.removeItem('authToken');
            }
        }
        
        setLoading(false);
    }, []);

    const login = (userData, authToken) => {
        setToken(authToken);
        localStorage.setItem('authToken', authToken);
        // Ne čuvaj user objekat u localStorage - bezbednosni rizik
        // Dekodiraj token za brže pristupe
        const decoded = authService.decodeToken(authToken);
        setDecodedToken(decoded);
        setUser(decoded); // Koristi dekodirani token kao user podatke
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        setDecodedToken(null);
        localStorage.removeItem('authToken');
        setJustLoggedOut(true);
        // Ne čuvaj user objekat u localStorage - bezbednosni rizik
    };

    const updateUser = (userData) => {
        setUser(userData);
        // Ne čuvaj user objekat u localStorage - bezbednosni rizik
        // Ažuriraj samo state, ne localStorage
    };

    const value = {
        user,
        token,
        decodedToken,
        loading,
        login,
        logout,
        updateUser,
        setJustLoggedOut,
        justLoggedOut
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}; 