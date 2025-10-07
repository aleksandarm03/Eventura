import React, {useState, useEffect} from "react";
import styles from "./styles/Login.module.css";
import { FaUser, FaTruck, FaHome, FaEye, FaEyeSlash, FaSignInAlt, FaUserPlus } from 'react-icons/fa';
import logo from "../assets/logo kao svg.png";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from 'react-i18next';
import i18n from '../i18n/i18n';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import PasswordStrengthMeter from './PasswordStrengthMeter.jsx';
import { validatePassword, validatePhone, validateJMBG } from '../utils/validation.js';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';

export default function LoginContent(){
    const { t } = useTranslation();
    const location = useLocation()
    const navigate = useNavigate();
    const { login } = useAuth();
    const [AktivanTab, setAktivanTab] = useState(
        location.state?.tab || "Prijava"
    );
    const [TipKorisnika, setTipKorisnika] = useState(
        location.state?.userType || "Organizator"
    );
    const [lozinkeSeNePoklapaju, setLozinkeSeNePoklapaju] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);


    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        const handlePopState = () => {
            if (location.state?.userType) {
                setAktivanTab("Registracija");
                setTipKorisnika(location.state.userType);
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => {
            window.removeEventListener('popstate', handlePopState);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [location.state])
    const [TipDobavljaca, setTipDobavljaca] = useState("FizickoLice");
    const [TipOrganizatora, setTipOrganizatora] = useState("FizickoLice");
    const [potvrdaLozinke, setPotvrdaLozinke] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [Forma, setForma] = useState({
        email: "",
        lozinka: "",
        JMBG: "",
        imePrezime: "",
        nazivFirme: "",
        PIB: "",
        adresaFirme: "",
        opisFirme: "",
        telefon: ""
    });
    const handleLogoClick = () => {
        navigate("/");
    };
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setForma({ ...Forma, [name]: value});
    };
    const resetujFormu = () => {
        setForma({
            email: "",
            lozinka: "",
            JMBG: "",
            imePrezime: "",
            nazivFirme: "",
            PIB: "",
            adresaFirme: "",
            opisFirme: "",
            telefon: ""
        });
        setPotvrdaLozinke("");
        setTipKorisnika("Organizator");
        setTipDobavljaca("FizickoLice");
        setTipOrganizatora("FizickoLice");
        setShowPassword(false);
        setShowConfirmPassword(false);
    }

    const handleTabClick = (tab) => {
        setAktivanTab(tab);
        resetujFormu();
        setError(""); 
        setSuccessMessage("");
    }

    const handleLogin = async () => {
        try {
            setIsLoading(true);
            setError("");

            // Validacija
            if (!Forma.email || !Forma.lozinka) {
                setError(t('login.errors.emptyFields'));
                return;
            }

            const response = await authService.login(Forma.email, Forma.lozinka);
            
            // Sačuvaj token i ažuriraj AuthContext
            if (response && response.token) {
                // Dekodiraj token da vidimo role
                const tokenData = authService.decodeToken(response.token);
                console.log('Login successful!', {
                    email: Forma.email,
                    role: tokenData?.role,
                    userId: tokenData?.id,
                    token: response.token.substring(0, 20) + '...' // Prikaži samo početak token-a
                });

                // Sačuvaj token samo za ORGANIZATOR i DOBAVLJAC role
                if (tokenData?.role === 'ORGANIZATOR' || tokenData?.role === 'DOBAVLJAC') {
                    // Ažuriraj AuthContext sa korisničkim podacima i tokenom
                    login(tokenData, response.token);
                    // Preusmeri na dashboard
                    redirectToDashboard(tokenData?.role);
                } else if (tokenData?.role === 'KORISNIK') {
                    // Za KORISNIK role, ne čuvaj token - namenjen je mobilnoj aplikaciji
                    console.log('Login successful for mobile user!', {
                        email: Forma.email,
                        role: tokenData?.role,
                        userId: tokenData?.id
                    });
                    // Redirektuj na mobilnu aplikaciju
                    redirectToMobileApp(response.token);
                } else {
                    // Za nepoznate role, ne čuvaj token
                    console.log('Login successful for unknown role!', {
                        email: Forma.email,
                        role: tokenData?.role,
                        userId: tokenData?.id
                    });
                    // Redirektuj na mobilnu aplikaciju kao fallback
                    redirectToMobileApp(response.token);
                }

            } else {
                console.warn('No token received from login');
            }

        } catch (error) {
            console.error('Login failed:', error);
            // Jednostavna logika za prevođenje grešaka
            if (error.message && error.message.includes('Pogrešan')) {
                setError(t('login.errors.invalidCredentials'));
            } else if (error.message && error.message.includes('Greška')) {
                setError(t('login.errors.serverError'));
            } else {
                setError(error.message || t('login.errors.serverError'));
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
            setIsLoading(false);
        }
    };

    const redirectToDashboard = (role) => {
        if (role === 'ORGANIZATOR') {
            console.log('Redirecting to organizer dashboard...');
            navigate('/organizer-dashboard');
        } else if (role === 'DOBAVLJAC') {
            console.log('Redirecting to supplier dashboard...');
            navigate('/create/resource');
        } else {
            console.log('Redirecting to user dashboard...');
            // navigate('/dashboard');
        }
    };

    const redirectToMobileApp = (token) => {
        console.log('Redirecting to mobile app...');
        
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
                    // Link za preuzimanje Eventura mobilne aplikacije
                    window.open('http://softeng.pmf.kg.ac.rs:11024/', '_blank');
                }
            }
        }, 2000);
    };



    // Register funkcija
    const handleRegister = async () => {
        try {
            setIsLoading(true);
            setError("");
            setSuccessMessage("");

            // Validacija obaveznih polja
            const obaveznaPolja = [];
            
            // Osnovna obavezna polja
            if (!Forma.email) obaveznaPolja.push("Email");
            if (!Forma.lozinka) obaveznaPolja.push("Lozinka");
            if (!potvrdaLozinke) obaveznaPolja.push("Potvrda lozinke");
            if (!Forma.telefon) obaveznaPolja.push(t('login.phone'));
            
            // Polja za fizicko lice
            if (TipKorisnika === "Dobavljac" && TipDobavljaca === "FizickoLice") {
                if (!Forma.imePrezime) obaveznaPolja.push("Ime i prezime");
                if (!Forma.JMBG) obaveznaPolja.push("JMBG");
            }
            if (TipKorisnika === "Organizator" && TipOrganizatora === "FizickoLice") {
                if (!Forma.imePrezime) obaveznaPolja.push("Ime i prezime");
                if (!Forma.JMBG) obaveznaPolja.push("JMBG");
            }
            
            // Polja za firmu
            if (TipKorisnika === "Dobavljac" && TipDobavljaca === "Firma") {
                if (!Forma.nazivFirme) obaveznaPolja.push("Naziv firme");
                if (!Forma.PIB) obaveznaPolja.push("PIB");
                if (!Forma.adresaFirme) obaveznaPolja.push("Adresa firme");
            }
            if (TipKorisnika === "Organizator" && TipOrganizatora === "Firma") {
                if (!Forma.nazivFirme) obaveznaPolja.push("Naziv firme");
                if (!Forma.PIB) obaveznaPolja.push("PIB");
                if (!Forma.adresaFirme) obaveznaPolja.push("Adresa firme");
            }
            
            if (obaveznaPolja.length > 0) {
                setError(t('login.errors.emptyFields'));
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            if (Forma.lozinka !== potvrdaLozinke) {
                setError(t('login.errors.passwordMismatch'));
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            // Regex validacija šifre
            const passwordValidation = validatePassword(Forma.lozinka, t);
            if (!passwordValidation.isValid) {
                // Kreiraj custom poruku na osnovu neispunjenih zahteva
                const unmetRequirements = [];
                if (!passwordValidation.requirements.minLength) unmetRequirements.push(t('login.passwordValidation.minLength'));
                if (!passwordValidation.requirements.uppercase) unmetRequirements.push(t('login.passwordValidation.uppercase'));
                if (!passwordValidation.requirements.lowercase) unmetRequirements.push(t('login.passwordValidation.lowercase'));
                if (!passwordValidation.requirements.number) unmetRequirements.push(t('login.passwordValidation.number'));
                if (!passwordValidation.requirements.special) unmetRequirements.push(t('login.passwordValidation.specialChar'));
                
                setError(unmetRequirements.join('. '));
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            // Regex validacija telefona
            const phoneValidation = validatePhone(Forma.telefon, t);
            if (!phoneValidation.isValid) {
                setError(t('login.errors.validationError'));
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            // Validacija JMBG-a za fizicka lica
            if (TipKorisnika === "Dobavljac" && TipDobavljaca === "FizickoLice") {
                if (!Forma.JMBG) {
                    setError(t('login.passwordValidation.jmbgRequired'));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                }
                const jmbgValidation = validateJMBG(Forma.JMBG, t);
                if (!jmbgValidation.isValid) {
                    setError(jmbgValidation.message);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                }
            }
            if (TipKorisnika === "Organizator" && TipOrganizatora === "FizickoLice") {
                if (!Forma.JMBG) {
                    setError(t('login.passwordValidation.jmbgRequired'));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                }
                const jmbgValidation = validateJMBG(Forma.JMBG, t);
                if (!jmbgValidation.isValid) {
                    setError(jmbgValidation.message);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                }
            }

            // Pripremi podatke za registraciju
            const userData = {
                Ime: Forma.imePrezime.split(' ')[0] || Forma.imePrezime,
                Prezime: Forma.imePrezime.split(' ').slice(1).join(' ') || '',
                Email: Forma.email,
                Lozinka: Forma.lozinka,
                Pol: "Nepoznato", // Možete dodati polje za pol
                Grad: "Nepoznato", // Možete dodati polje za grad
                Telefon: Forma.telefon,
                Role: TipKorisnika === "Organizator" ? "ORGANIZATOR" : "DOBAVLJAC"
            };

            // Dodaj JMBG za fizicka lica
            if ((TipKorisnika === "Dobavljac" && TipDobavljaca === "FizickoLice") ||
                (TipKorisnika === "Organizator" && TipOrganizatora === "FizickoLice")) {
                userData.JMBG = Forma.JMBG;
            }

            if (TipKorisnika === "Dobavljac" && TipDobavljaca === "Firma") {
                userData["organizacija"] = {
                    naziv: Forma.nazivFirme,
                    pib: Forma.PIB,
                    adresa: Forma.adresaFirme,
                    opis: Forma.opisFirme
                };
            }
            if (TipKorisnika === "Organizator" && TipOrganizatora === "Firma") {
                userData["organizacija"] = {
                    naziv: Forma.nazivFirme,
                    pib: Forma.PIB,
                    adresa: Forma.adresaFirme,
                    opis: Forma.opisFirme
                };
            }

            const response = await authService.register(userData);
            
            // Proveri da li je verifikacioni email poslat
            if (response && response.message && response.message.includes("Verifikacioni email je poslat")) {
                // Prikaži poruku o uspešno poslatom email-u
                setError(""); // Očisti prethodne greške
                setSuccessMessage(t('login.success.verificationEmailSent'));
                
                // Resetuj formu
                resetujFormu();
                
                // Prebaci na login tab
                setAktivanTab("Prijava");
                return;
            }
            
            // Sačuvaj token ako je registrovan korisnik
            if (response && response.token) {
                // Dekodiraj token da proveriš role korisnika
                const tokenData = authService.decodeToken(response.token);
                const userRole = tokenData?.role;
                
                // Sačuvaj token samo za ORGANIZATOR i DOBAVLJAC role
                if (userRole === 'ORGANIZATOR' || userRole === 'DOBAVLJAC') {
                    // Ažuriraj AuthContext sa korisničkim podacima i tokenom
                    login(tokenData, response.token);
                    console.log('Registration successful!', {
                        email: Forma.email,
                        role: tokenData?.role,
                        userId: tokenData?.id,
                        token: response.token.substring(0, 20) + '...' // Prikaži samo početak token-a
                    });
                } else if (userRole === 'KORISNIK') {
                    console.log('Registration successful for mobile user!', {
                        email: Forma.email,
                        role: tokenData?.role,
                        userId: tokenData?.id
                    });
                } else {
                    console.log('Registration successful!', {
                        email: Forma.email,
                        role: tokenData?.role,
                        userId: tokenData?.id
                    });
                }
                
                // Redirect to LOGIN SCREEN
                navigate('/');
            } else {
                console.warn('No token received from registration');
            }

            // Redirect to LOGIN SCREEN
            window.scrollTo(0, 0);
            navigate('/');
        } catch (error) {
            console.error('Registration failed:', error);
            // Prevedi greške koje dolaze iz authService-a
            let translatedError = error.message;
            if (error.message === 'Pogrešan email ili lozinka') {
                translatedError = t('login.errors.invalidCredentials');
            } else if (error.message === 'Greška pri prijavi') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Greška pri registraciji') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Greška pri verifikaciji email-a') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Greška pri slanju email-a') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Greška pri promeni lozinke') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Nema token-a za autentifikaciju') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Greška pri slanju potvrde za promenu email-a') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Greška pri potvrdi promene email-a') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Greška pri promeni email-a') {
                translatedError = t('login.errors.serverError');
            } else if (error.message === 'Greška pri dohvatanju tipova resursa') {
                translatedError = t('login.errors.serverError');
            }
            setError(translatedError || t('login.errors.serverError'));
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
            setIsLoading(false);
        }
    };
    return (
        <div className={styles.container}>

            <div className={`${styles.forma} ${AktivanTab === "Registracija" ? styles['registration-active'] : ""}`}>
                {/* Jezički dropdown */}
                <div className={styles['login-header']}>
                    <div className={styles['home-icon']} onClick={handleLogoClick}>
                        <FaHome />
                    </div>
                </div>
                
                 <div className={styles['logo-header']} onClick={handleLogoClick}>
                    <div className={styles['logo-wrapper']}>
                        <img src={logo} alt="Eventura logo" className={styles['logo-slika']} />
                    </div>
                </div>
                
                <h2>{t('login.welcome')}</h2>
                <p>{t('login.instructions')}</p>
                
                {/* Error poruka */}
                {error && (
                    <div className={styles['error-message']}>
                        {error}
                    </div>
                )}
                
                {/* Success poruka */}
                {successMessage && (
                    <div className={styles['success-message']}>
                        {successMessage}
                    </div>
                )}
                
                <div className={styles.opcijaPrijavljivanja}>
                    <button 
                        className={AktivanTab === "Prijava" ? styles.active : "" }
                        onClick={() => setAktivanTab("Prijava")}
                    >
                        <FaSignInAlt />
                        {t('login.login')}
                    </button>
                    <button 
                        className={AktivanTab === "Registracija" ? styles.active : "" }
                        onClick={() => setAktivanTab("Registracija")}
                    >
                        <FaUserPlus />
                        {t('login.register')}
                    </button>
                </div>

                {AktivanTab === "Prijava" && (
                    <form
                        onSubmit={e => { e.preventDefault(); handleLogin(); }}
                        autoComplete="on"
                    >
                        <label className={styles['label-pib']}>
                            <b>{t('login.email')}</b>
                        </label>
                            <input
                                type="email"
                                placeholder={t('login.emailPlaceholder')}
                                name="email"
                                value={Forma.email}
                                onChange={handleInputChange}
                            />
                        <label className={styles['label-pib']}>
                            <b>{t('login.password')}</b>
                        </label>
                             <div className={styles['password-input-container']}>
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder=""
                                name="lozinka"
                                value={Forma.lozinka}
                                onChange={handleInputChange}
                            />
                            <span 
                                className={styles['password-toggle-icon']}
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <FaEye /> : <FaEyeSlash />}
                            </span>
                        </div>

                        <button 
                            className={`${styles.submitButton} ${isLoading ? styles.loading : ''}`}
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? t('login.loggingIn') : t('login.loginButton')}
                        </button>
                        
                        <div className={styles['forgot-password-link']}>
                            <button 
                                type="button"
                                className={styles['forgot-password-btn']}
                                onClick={() => navigate('/forgot-password')}
                            >
                                {t('login.forgotPassword')}
                            </button>
                        </div>
                    </form>
                )}

                {AktivanTab === "Registracija" && (
                    <form
                        onSubmit={e => { e.preventDefault(); handleRegister(); }}
                        autoComplete="on"
                    >
                        <div className={styles.korisnik}>
                            <label className={styles.naslovi}><b>{t('login.userType')}</b></label>
                            <div className={styles['radio-check']}>
                                <label>
                                    <input
                                        type="radio"
                                        name="TipKorisnika"
                                        checked={TipKorisnika === "Organizator"}
                                        onChange={() => setTipKorisnika("Organizator")}
                                /> <FaUser style={{ marginRight: '8px' }} />{t('login.organizer')}
                                </label>
                                <label>
                                    <input
                                        type="radio"
                                        name="TipKorisnika"
                                        checked={TipKorisnika === "Dobavljac"}
                                        onChange={() => setTipKorisnika("Dobavljac")}
                                    /> <FaTruck style={{ marginRight: '8px' }} />{t('login.supplier')}
                                </label>
                            </div>
                        </div>  
                        
                        {TipKorisnika === "Dobavljac" && (
                                                    <div className={styles.sekcijaUnosPodataka}>
                            <label className={styles.naslovi}><b>{t('login.supplierType')}</b></label>
                            <div className={styles['radio-check']}>
                                    <label>
                                        <input
                                            type="radio"
                                            name="TipDobavljaca"
                                            checked={TipDobavljaca === "FizickoLice"}
                                            onChange={() => setTipDobavljaca("FizickoLice")}
                                        /> {t('login.individual')}
                                    </label>
                                    <label>
                                        <input
                                            type="radio"
                                            name="TipDobavljaca"
                                            checked={TipDobavljaca === "Firma"}
                                            onChange={() => setTipDobavljaca("Firma")}
                                        /> {t('login.organization')}
                                    </label>
                                </div>
                                {TipDobavljaca === "FizickoLice" ? (
                                    <>
                                        <label className={styles['label-pib']}>
                                            <b>JMBG</b>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="1234567890123"
                                            name="JMBG"
                                            value={Forma.JMBG}
                                            onChange={handleInputChange}
                                        />
                                        <label className={styles['label-pib']}>
                                            <b>{t('login.fullName')}</b> <span className={styles.zvezdica}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Pera Perić"
                                            name="imePrezime"
                                            value={Forma.imePrezime}
                                            onChange={handleInputChange}
                                        />
                                    </>
                                ) : (
                                    <>
                                        <label className={styles['label-pib']}>
                                            <b>{t('login.companyName')}</b> <span className={styles.zvezdica}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Naziv firme"
                                            name="nazivFirme"
                                            value={Forma.nazivFirme}
                                            onChange={handleInputChange}
                                        />
                                        <label className={styles['label-pib']}>
                                        <b>PIB</b> <span className={styles.zvezdica}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="123456789120"
                                            name="PIB"
                                            value={Forma.PIB}
                                            onChange={handleInputChange}
                                        />
                                        <label className={styles['label-pib']}>
                                            <b>Adresa firme</b> <span className={styles.zvezdica}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Adresa firme"
                                            name="adresaFirme"
                                            value={Forma.adresaFirme}
                                            onChange={handleInputChange}
                                        />
                                        <label className={styles['label-pib']}>
                                            <b>Opis firme</b>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Opis firme"
                                            name="opisFirme"
                                            value={Forma.opisFirme}
                                            onChange={handleInputChange}
                                        />
                                    </>

                                )}
                                </div>
                        )}
                        {TipKorisnika === "Organizator" && (
                            <div className={styles.sekcijaUnosPodataka}>
                                <label className={styles.naslovi}><b>{t('login.organizerType')}</b></label>
                                <div className={styles['radio-check']}>
                                    <label>
                                        <input
                                            type="radio"
                                            name="TipOrganizatora"
                                            checked={TipOrganizatora === "FizickoLice"}
                                            onChange={() => setTipOrganizatora("FizickoLice")}
                                        /> {t('login.individual')}
                                    </label>
                                    <label>
                                        <input
                                            type="radio"
                                            name="TipOrganizatora"
                                            checked={TipOrganizatora === "Firma"}
                                            onChange={() => setTipOrganizatora("Firma")}
                                        /> {t('login.organization')}
                                    </label>
                                </div>
                                {TipOrganizatora === "FizickoLice" ? (
                                    <>
                                        <label className={styles['label-pib']}>
                                            <b>JMBG</b>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="1234567890123"
                                            name="JMBG"
                                            value={Forma.JMBG}
                                            onChange={handleInputChange}
                                        />
                                        <label className={styles['label-pib']}>
                                            <b>{t('login.fullName')}</b> <span className={styles.zvezdica}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Pera Perić"
                                            name="imePrezime"
                                            value={Forma.imePrezime}
                                            onChange={handleInputChange}
                                        />
                                    </>
                                ) : (
                                    <>
                                        <label className={styles['label-pib']}>
                                            <b>{t('login.companyName')}</b> <span className={styles.zvezdica}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Naziv firme"
                                            name="nazivFirme"
                                            value={Forma.nazivFirme}
                                            onChange={handleInputChange}
                                        />
                                        <label className={styles['label-pib']}>
                                        <b>PIB</b> <span className={styles.zvezdica}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="123456789120"
                                            name="PIB"
                                            value={Forma.PIB}
                                            onChange={handleInputChange}
                                        />
                                        <label className={styles['label-pib']}>
                                            <b>Adresa firme</b> <span className={styles.zvezdica}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Adresa firme"
                                            name="adresaFirme"
                                            value={Forma.adresaFirme}
                                            onChange={handleInputChange}
                                        />
                                        <label className={styles['label-pib']}>
                                            <b>Opis firme</b>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Opis firme"
                                            name="opisFirme"
                                            value={Forma.opisFirme}
                                            onChange={handleInputChange}
                                        />
                                    </>
                                )}
                            </div>
                        )}
                        {TipKorisnika === "Organizator" && (
                                <>
                                    
                                </>
                            )}
                        <label className={styles['label-pib']}>
                            <b>{t('login.email')}</b> <span className={styles.zvezdica}>*</span>
                        </label>
                        <input
                            type="email"
                            placeholder="vas@email.com"
                            name="email"
                            value={Forma.email}
                            onChange={handleInputChange}
                        />
                        <label className={styles['label-pib']}>
                            <b>{t('login.password')}</b> <span className={styles.zvezdica}>*</span>
                        </label>
                        <div className={styles['password-input-container']}>
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder=""
                                name="lozinka"
                                value={Forma.lozinka}
                                onChange={(e) => {
                                    const novaLozinka = e.target.value;
                                    setForma({ ...Forma, lozinka: novaLozinka });
                                    setLozinkeSeNePoklapaju(potvrdaLozinke !== "" && potvrdaLozinke !== novaLozinka);
                                }}
                            />
                            <span 
                                className={styles['password-toggle-icon']}
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <FaEye /> : <FaEyeSlash />}
                            </span>
                        </div>
                        
                        {/* Password Strength Meter */}
                        <PasswordStrengthMeter password={Forma.lozinka} />

                        <label className={styles['label-pib']}>
                            <b>{t('login.againPassword')}</b> <span className={styles.zvezdica}>*</span>
                        </label>
                       <div className={styles['password-input-container']}>
                        <input
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder=""
                            name="potvrdaLozinke"
                            value={potvrdaLozinke}
                            onChange={(e) => {
                                const potvrda = e.target.value;
                                setPotvrdaLozinke(potvrda);
                                setLozinkeSeNePoklapaju(Forma.lozinka !== potvrda && potvrda !== "");
                            }}
                            className={lozinkeSeNePoklapaju ? styles['input-error'] : ""}
                        />
                        <span 
                            className={styles['password-toggle-icon']}
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                            {showConfirmPassword ? <FaEye /> : <FaEyeSlash />}
                        </span>
                    </div>

                        <label className={styles['label-pib']}>
                            <b>{t('login.phone')}</b> <span className={styles.zvezdica}>*</span>
                        </label>
                        <div className={styles['phone-input-container']}>
                            <PhoneInput
                                international
                                defaultCountry="RS"
                                value={Forma.telefon}
                                onChange={value => setForma(prev => ({ ...prev, telefon: value }))}
                                required
                            />
                        </div>

                            {TipKorisnika === "Organizator" && (
                                 <button 
                                     className={`${styles.submitButton} ${isLoading ? styles.loading : ''}`}
                                     type="submit"
                                     disabled={isLoading}
                                 >
                                     {isLoading ? t('login.creatingAccount') : t('login.createAccount')}
                                 </button>
                            )}

                            {TipKorisnika === "Dobavljac" && (
                                 <button 
                                     className={`${styles.submitButton} ${isLoading ? styles.loading : ''}`}
                                     type="submit"
                                     disabled={isLoading}
                                 >
                                     {isLoading ? t('login.creatingAccount') : t('login.createAccount')}
                                 </button>
                            )}
                    </form>
                )}
            </div>
        </div>
    );
}