import React, { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import styles from './styles/Navbar.module.css';
import { FaBars, FaTimes, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import EventuraLogo from '../assets/logo_eventura.png';
import { useTranslation } from 'react-i18next';
import '../i18n/i18n';
import USFlag from '../assets/us.jpg';
import SRBFlag from '../assets/srb.webp';
import maleAvatar from '../assets/manAvatar.jpg';
import womanAvatar from '../assets/womanAvatar.jpg';
import profileAvatar from '../assets/profile-avatar.webp';
import { useRef, useEffect } from 'react';
import { authService } from '../services/authService';
import { organizerService } from '../services/organizerService';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { logout, token } = useAuth()
  const dropdownRef = useRef(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [showLangDropdown, setShowLangDropdown] = useState(false)
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [avatarSrc, setAvatarSrc] = useState(null)
  const [showAvatarDropdown, setShowAvatarDropdown] = useState(false)
  const [showLogoutModal, setShowLogoutModal] = useState(false)

  // Check authentication status on component mount
  useEffect(() => {
    const token = authService.getToken()
    if (token) {
      const decoded = authService.decodeToken(token)
      setUser(decoded)
      
      // Dohvati korisničke podatke za avatar
      if (decoded?.id) {
        fetchUserData(decoded.id)
      }
    } else {
      setUser(null)
      setUserData(null)
      setAvatarSrc(null)
    }
  }, [])

  // Funkcija za dohvatanje korisničkih podataka
  const fetchUserData = async (userId) => {
    try {
      const userData = await organizerService.getUserById(userId)
      setUserData(userData)
      determineAvatar(userData)
    } catch (error) {
      console.error('Error fetching user data:', error)
      // Ako ne možemo dohvatiti podatke, koristi default avatar
      setAvatarSrc(profileAvatar)
    }
  }

  // Funkcija za određivanje avatar-a
  const determineAvatar = (userData) => {
    if (userData?.slika) {
      // Ako postoji slika u bazi, koristi je
      // Proveri da li je base64 string i dodaj prefiks ako je potreban
      let imageSrc = userData.slika;
      if (imageSrc && !imageSrc.startsWith('data:image') && !imageSrc.startsWith('http')) {
        // Ako je base64 string bez prefiksa, dodaj ga
        imageSrc = `data:image/jpeg;base64,${imageSrc}`;
      }
      setAvatarSrc(imageSrc);
    } else if (userData?.pol) {
      // Ako nema slike, proveri pol
      switch (userData.pol) {
        case 'Muško':
          setAvatarSrc(maleAvatar)
          break
        case 'Žensko':
          setAvatarSrc(womanAvatar)
          break
        case 'Nepoznato':
        default:
          setAvatarSrc(profileAvatar)
          break
      }
    } else {
      // Ako nema ni slike ni pola, koristi default
      setAvatarSrc(profileAvatar)
    }
  }

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  const handleLogout = () => {
    setShowLogoutModal(true)
    setShowAvatarDropdown(false)
  }

  const handleLogoutConfirm = () => {
    logout() // Koristi AuthContext logout funkciju
    window.dispatchEvent(new Event('authChanged'))
    
    // Ažuriraj user state sinhrono
    setUser(null)
    setUserData(null)
    setAvatarSrc(null)
    setShowLogoutModal(false)
    
    // Scroll na vrh stranice pre navigacije
    window.scrollTo(0, 0)
    
    // Navigiraj odmah na početnu stranicu
    navigate('/')
  }

  const handleLogoutCancel = () => {
    setShowLogoutModal(false)
  }

  // Funkcija za proveru da li je korisnik na profil stranici
  const isOnProfilePage = () => {
    const currentPath = location.pathname
    return currentPath === '/organizer-dashboard/profile-organizer' || 
           currentPath === '/profile/supplier'
  }

  // Funkcija za proveru da li se koristi mobilni layout
  const isMobileLayout = () => {
    return window.innerWidth <= 768
  }

  // State za praćenje veličine ekrana
  const [isMobile, setIsMobile] = useState(false)

  // Proveri veličinu ekrana na mount i na resize
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    
    checkScreenSize()
    window.addEventListener('resize', checkScreenSize)
    
    return () => {
      window.removeEventListener('resize', checkScreenSize)
    }
  }, [])

  // Funkcija za otvaranje/zatvaranje avatar dropdown-a
  const handleAvatarClick = () => {
    setShowAvatarDropdown(!showAvatarDropdown)
  }

  // Funkcija za navigaciju na profil
  const handleProfileClick = () => {
    setShowAvatarDropdown(false)
    if (user?.role === 'ORGANIZATOR') {
      navigate('/organizer-dashboard/profile-organizer')
    } else if (user?.role === 'DOBAVLJAC') {
      navigate('/profile/supplier')
    }
  }

  // Protected navigation for organizers handler
  const handleProtectedNavigationOrganizer = (route) => {
    if (!user) {
      alert(t('alert_error_msg.navbar_access.overall_denied_access'));
      navigate('/login');
      return false;
    }
    
    if (user.role !== 'ORGANIZATOR') {
      alert(t('alert_error_msg.navbar_access.organizer_denied_access'));
      return false;
    }

    navigate(route);
    return true;
  };

  const handleProtectedNavigationSupplier = (route) => {
    if (!user) {
      alert(t('alert_error_msg.navbar_access.overall_denied_access'));
      navigate('/login');
      return false;
    }
    
    if (user.role !== 'DOBAVLJAC') {
      alert(t('alert_error_msg.navbar_access.supplier_denied_access'));
      return false;
    }
    
    navigate(route);
    return true;
  };

  useEffect(() => {
  const handleClickOutside = (event) => {
    // Zatvori desktop language dropdown ako se klikne van njega
    if (!isMobile && dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      setShowLangDropdown(false);
    }
    // Zatvori avatar dropdown ako se klikne van njega
    if (!event.target.closest(`.${styles.avatarContainer}`) && 
        !event.target.closest(`.${styles.mobileAvatarContainer}`)) {
      setShowAvatarDropdown(false);
    }
    // Zatvori language dropdown u mobilnom menu-ju ako se klikne van njega
    if (isMobile && !event.target.closest(`.${styles.mobileLanguageDropdownContainer}`)) {
      setShowLangDropdown(false);
    }
  };
  document.addEventListener("mousedown", handleClickOutside);
  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, [isMobile]);

  // Determine if Create should be active
  const isCreateActive = location.pathname.startsWith('/create/');

  return (
    <header className={styles.navbar}>
      <div className={styles.container}>
        {/* Logo */}
        <Link to="/" className={styles.logo}>
          <img src={EventuraLogo} alt="Eventura Logo" />
        </Link>

        {/* Desktop navigation */}
        <nav className={styles.navLinks}>
          {/* Dashboard dugme za organizatora i dobavljača */}
          {user && user.role === 'ORGANIZATOR' && (
            <NavLink
              to="/organizer-dashboard"
              className={({ isActive }) =>
                isActive ? `${styles.link} ${styles.active}` : styles.link
              }
            >
              Dashboard
            </NavLink>
          )}
          {user && user.role === 'DOBAVLJAC' && (
            <NavLink
              to="/create/resource"
              className={({ isActive }) =>
                isActive ? `${styles.link} ${styles.active}` : styles.link
              }
            >
              Dashboard
            </NavLink>
          )}
          {/* Prikaži "Početna" samo kada korisnik nije ulogovan */}
          {!user && (
            <NavLink
              to="/"
              className={({ isActive }) =>
                isActive ? `${styles.link} ${styles.active}` : styles.link
              }
            >
              {t("navbar.home")}
            </NavLink>
          )}
          <NavLink
            to="/about"
            className={({ isActive }) =>
              isActive ? `${styles.link} ${styles.active}` : styles.link
            }
          >
            {t("navbar.about")}
          </NavLink>

          <NavLink
            to="/contact"
            className={({ isActive }) =>
              isActive ? `${styles.link} ${styles.active}` : styles.link
          }
          >
            {t("navbar.contact")}
          </NavLink>

        </nav>

        {/* Auth button */}
        <div className={styles.authAndLang}>
          {/* Prikaži avatar samo na desktop ekranima */}
          {!isMobile && user ? (
            <div className={styles.userSection}>
              <span className={styles.userName}>{user.username}</span>
              <div className={styles.avatarContainer}>
                <img 
                  src={avatarSrc || profileAvatar} 
                  alt="User avatar" 
                  className={styles.userAvatar}
                  onClick={handleAvatarClick}
                  title="Kliknite za opcije"
                />
                {showAvatarDropdown && (
                  <div className={styles.avatarDropdown}>
                    {!isOnProfilePage() && (
                      <button 
                        className={styles.avatarDropdownItem}
                        onClick={handleProfileClick}
                      >
                        {t('navbar.myProfile')}
                      </button>
                    )}
                    <button 
                      className={styles.avatarDropdownItem}
                      onClick={handleLogout}
                    >
                      {t('navbar.logout')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : !isMobile ? (
            <Link to="/login">
              <button className={styles.authButton}>{t("navbar.sign_in")}</button>
            </Link>
          ) : null}

          {/* Language dropdown i zastavice - prikaži samo na desktop ekranima */}
          {!isMobile && (
            <div className={styles.languageDropdownContainer} ref={dropdownRef}>
              <button
                onClick={() => setShowLangDropdown((prev) => !prev)}
                className={styles.languageDropdownButton}
              >
                <img
                  src={i18n.language === "sr" ? SRBFlag : USFlag}
                  alt="flag"
                  className={styles.flag}
                />
                {i18n.language === "sr" ? "RS" : "US"}
              </button>

              {showLangDropdown && (
                <div className={styles.languageDropdownMenu}>
                  <button
                    className={styles.dropdownItem}
                    onClick={() => {
                      changeLanguage("en");
                      setShowLangDropdown(false);
                    }}
                  >
                    <img src={USFlag} alt="English" className={styles.flag} />
                    English
                  </button>
                  <button
                    className={styles.dropdownItem}
                    onClick={() => {
                      changeLanguage("sr");
                      setShowLangDropdown(false);
                    }}
                  >
                    <img src={SRBFlag} alt="Srpski" className={styles.flag} />
                    Srpski
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className={styles.mobileMenuButton}
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          {isMobileMenuOpen ? <FaTimes /> : <FaBars />}
        </button>
      </div>

      {/* Mobile menu */}
      <div className={`${styles.mobileMenu} ${isMobileMenuOpen ? styles.open : ''}`}>
        {/* Dashboard dugme za organizatora i dobavljača */}
        {user && user.role === 'ORGANIZATOR' && (
          <NavLink
            to="/organizer-dashboard"
            className={styles.mobileLink}
            onClick={toggleMobileMenu}
          >
            Dashboard
          </NavLink>
        )}
        {user && user.role === 'DOBAVLJAC' && (
          <NavLink
            to="/create/resource"
            className={styles.mobileLink}
            onClick={toggleMobileMenu}
          >
            Dashboard
          </NavLink>
        )}
        
        {/* Prikaži "Početna" samo kada korisnik nije ulogovan */}
        {!user && (
          <NavLink
            to="/"
            className={styles.mobileLink}
            onClick={toggleMobileMenu}
          >
            {t("navbar.home")}
          </NavLink>
        )}
        
        <NavLink
          to="/about"
          className={styles.mobileLink}
          onClick={toggleMobileMenu}
        >
          {t("navbar.about")}
        </NavLink>

        <NavLink
          to="/contact"
          className={styles.mobileLink}
          onClick={toggleMobileMenu}
        >
          {t("navbar.contact")}
        </NavLink>

        {/* Auth section for mobile */}
        {user ? (
          <div className={styles.mobileAuthSection}>
            <span className={styles.mobileUserName}>{user.username}</span>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <div className={styles.mobileAvatarContainer}>
                <img 
                  src={avatarSrc || profileAvatar} 
                  alt="User avatar" 
                  className={styles.mobileUserAvatar}
                  onClick={handleAvatarClick}
                  title="Kliknite za opcije"
                />
                {showAvatarDropdown && (
                  <div className={styles.mobileAvatarDropdownRight}>
                    {!isOnProfilePage() && (
                      <button 
                        className={styles.mobileAvatarDropdownItem}
                        onClick={handleProfileClick}
                      >
                        {t('navbar.myProfile')}
                      </button>
                    )}
                    <button 
                      className={styles.mobileAvatarDropdownItem}
                      onClick={handleLogout}
                    >
                      {t('navbar.logout')}
                    </button>
                  </div>
                )}
              </div>
              
              {/* Language dropdown za mobilni */}
              <div className={styles.mobileLanguageDropdownContainer}>
                <button
                  onClick={() => setShowLangDropdown((prev) => !prev)}
                  className={styles.mobileLanguageDropdownButton}
                >
                  <img
                    src={i18n.language === "sr" ? SRBFlag : USFlag}
                    alt="flag"
                    className={styles.flag}
                  />
                  {i18n.language === "sr" ? "RS" : "US"}
                </button>

                {showLangDropdown && (
                  <div className={styles.mobileLanguageDropdownMenu}>
                    <button
                      className={styles.mobileLanguageDropdownItem}
                      onClick={() => {
                        changeLanguage("en");
                        setShowLangDropdown(false);
                      }}
                    >
                      <img src={USFlag} alt="English" className={styles.flag} />
                      English
                    </button>
                    <button
                      className={styles.mobileLanguageDropdownItem}
                      onClick={() => {
                        changeLanguage("sr");
                        setShowLangDropdown(false);
                      }}
                    >
                      <img src={SRBFlag} alt="Srpski" className={styles.flag} />
                      Srpski
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <NavLink
            to="/login"
            className={styles.mobileLink}
            onClick={toggleMobileMenu}
          >
            {t("navbar.sign_in")}
          </NavLink>
        )}

        {/* Language switcher for mobile - prikaži samo za neprijavljene korisnike */}
        {!user && (
          <div className={styles.languageSwitcherMobile}>
            <button onClick={() => changeLanguage('en')}>US</button>
            <button onClick={() => changeLanguage('sr')}>RS</button>
          </div>
        )}
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className={styles.modalOverlay} onClick={handleLogoutCancel}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{t('navbar.logoutConfirm.title')}</h3>
            </div>
            <div className={styles.modalBody}>
              <p className={styles.modalMessage}>{t('navbar.logoutConfirm.message')}</p>
            </div>
            <div className={styles.modalFooter}>
              <button 
                className={styles.modalCancelBtn}
                onClick={handleLogoutCancel}
              >
                {t('navbar.logoutConfirm.cancel')}
              </button>
              <button 
                className={styles.modalConfirmBtn}
                onClick={handleLogoutConfirm}
              >
                {t('navbar.logoutConfirm.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;