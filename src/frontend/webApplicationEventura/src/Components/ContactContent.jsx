import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { emailService } from '../services/emailService'

import { FaEnvelope, FaInstagram, FaFacebookF } from "react-icons/fa"
import { FiMapPin } from "react-icons/fi"
import { useTranslation } from "react-i18next"
import tuzan from "../assets/tuzan.png"
import ravnodusan from "../assets/ravnodusan.png"
import srecan from "../assets/srecan.png"

import MapForContact from "./MapForContact"
import { authService } from '../services/authService'
import { ratingService } from '../services/ratingService'

import "./styles/ContactContent.css"

export default function ContactContent() {
    const { t } = useTranslation()

    const navigate = useNavigate()
    const [userRating, setUserRating] = useState(null)
    const [hasRated, setHasRated] = useState(false)
    const [showLoginPrompt, setShowLoginPrompt] = useState(false)
    const [isLoggedIn, setIsLoggedIn] = useState(false)
    const [userId, setUserId] = useState(null)
    const [averageRating, setAverageRating] = useState(0)
    const [ratingError, setRatingError] = useState("")
    const [totalRatings, setTotalRatings] = useState(0)

    // EmailJS state varijable
    const [formData, setFormData] = useState({
        name: '',
        lastname: '',
        email: '',
        message: ''
    })
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitStatus, setSubmitStatus] = useState(null) // 'success', 'error', null
    const [validationAttempted, setValidationAttempted] = useState(false) // Da li je korisnik pokušao da pošalje formu

    // On mount: check login, fetch user rating and average
    useEffect(() => {
        const token = authService.getToken()
        if (token) {
            setIsLoggedIn(true)
            const decoded = authService.decodeToken(token)
            setUserId(decoded?.id)
            if (decoded?.id) fetchUserRating(decoded.id)
        } else {
            setIsLoggedIn(false)
            setUserId(null)
            setUserRating(null)
            setHasRated(false)
        }
        fetchAverageRating()
        fetchTotalRatings()

        // Listen for storage changes (logout in another tab or via Navbar)
        const handleStorage = (e) => {
            if (e.key === 'authToken') {
                const token = authService.getToken();
                if (!token) {
                    setIsLoggedIn(false);
                    setUserId(null);
                    setUserRating(null);
                    setHasRated(false);
                }
            }
        };
        window.addEventListener('storage', handleStorage);

        // Listen for custom authChanged event (logout in same tab)
        const handleAuthChanged = () => {
        setIsLoggedIn(false);
            setUserId(null);
            setUserRating(null);
        setHasRated(false);
        };
        window.addEventListener('authChanged', handleAuthChanged);

        return () => {
            window.removeEventListener('storage', handleStorage);
            window.removeEventListener('authChanged', handleAuthChanged);
        };
    }, [])

    // Scroll na vrh stranice kada se komponenta mountuje
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    // Fetch user's rating from backend
    const fetchUserRating = async (uid) => {
        setRatingError("")
        try {
            const { userRating, hasRated } = await ratingService.fetchUserRatingData(uid)
            setUserRating(userRating)
            setHasRated(hasRated)
        } catch (err) {
            setRatingError(err.message)
        }
    }

    // Fetch average rating from backend
    const fetchAverageRating = async () => {
        try {
            const avg = await ratingService.fetchAverageRatingData()
            setAverageRating(avg)
        } catch {}
    }

    // Fetch total ratings from backend
    const fetchTotalRatings = async () => {
        try {
            const count = await ratingService.fetchTotalRatingsData();
            setTotalRatings(count);
        } catch {}
    }

    // Handle rating click
    const handleRating = async (value) => {
        if (!ratingService.validateLoginForRating(isLoggedIn, userId)) {
            setShowLoginPrompt(true)
            return
        }
        
        setRatingError("")
        try {
            const { userRating, hasRated } = await ratingService.handleRatingAction(userId, value, isLoggedIn)
            setUserRating(userRating)
            setHasRated(hasRated)
            fetchAverageRating()
        } catch (err) {
            if (err.message === 'login_required') {
                setShowLoginPrompt(true)
            } else {
                setRatingError(err.message)
            }
        }
    }

    // Allow user to re-rate (overwrite)
    const resetRating = async () => {
        setRatingError("")
        try {
            const { userRating, hasRated } = await ratingService.handleResetRating(userId, isLoggedIn)
            setUserRating(userRating)
            setHasRated(hasRated)
            fetchAverageRating()
        } catch (err) {
            setRatingError(err.message)
        }
    }

    const handleLoginRedirect = () => {
        navigate('/login', {
            state: {
                from: 'rating',
                redirectMessage: t('contact.rating.login_required')
            }
        })
    }

    // EmailJS funkcije
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Označi da je korisnik pokušao da pošalje formu
        setValidationAttempted(true);
        
        // Validacija forme
        if (!formData.name || !formData.lastname || !formData.email || !formData.message) {
            alert(t('contact.form.validation_error'));
            return
        }

        // Email validacija
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            alert(t('contact.form.email_validation_error'));
            return
        }

        setIsSubmitting(true);
        setSubmitStatus(null);

        try {
            await emailService.sendContactMessage(formData);
            setSubmitStatus('success');
            setFormData({ name: '', lastname: '', email: '', message: '' });
            setValidationAttempted(false); // Resetuj validaciju nakon uspešnog slanja
        } catch (err) {
            setSubmitStatus('error');
        } finally {
            setIsSubmitting(false);
        }
    }

    // Handle location button click - open OpenStreetMap
    const handleLocationClick = () => {
        // OpenStreetMap URL sa search parametrom za lokaciju
        const address = "Radoja Domanovića 12, Kragujevac 34000";
        const encodedAddress = encodeURIComponent(address);
        const osmUrl = `https://www.openstreetmap.org/search?query=${encodedAddress}`;
        
        // Otvori u novom tabu
        window.open(osmUrl, '_blank');
    }

    // Render stars for average
    const renderStars = () => {
        const prosek = Number(averageRating);
        const pune = Math.floor(prosek);
        const pola = prosek - pune >= 0.5;
        const prazne = 5 - pune - (pola ? 1 : 0);
        return (
            <>
                {Array.from({ length: pune }, (_, i) => <span key={`full-${i}`} className="zvezda full">★</span>)}
                {pola && <span className="zvezda half">★</span>}
                {Array.from({ length: prazne }, (_, i) => <span key={`empty-${i}`} className="zvezda">★</span>)}
            </>
        );
    }

    return (
        <>
            <div className="contact-us-text">
                <h1>{t("contact.title")}</h1>
                <p className="contact-quote">{t("contact.quote")}</p>
            </div>
            <div className="contact-content-container">
                <div className="contact-content-left">

                    <div className="contact-info-container">
                        <h3>{t("contact.info.team")}</h3>
                        <div className="team-info">
                            <span style={{fontWeight: "bold"}}>Eventura d.o.o. Kragujevac</span>
                            <span>{t("contact.info.pib")}: 187185808</span>
                            <span>{t("contact.info.phone")}: +381 11 123 4567</span>
                        </div>
                        <div className="button-container">
                            <button className="email-button">
                                <FaEnvelope />
                            </button>
                            <div className="email-content">
                                <span>{t("contact.info.email")}</span>
                                <span className="email-text">eventura.kg@gmail.com</span>
                            </div>
                        </div>
                        <div className="button-container">
                            <button className="location-button" onClick={handleLocationClick}>
                                <FiMapPin />
                            </button>
                            <div className="location-content">
                                <span>{t("contact.info.address")}</span>
                                <span className="location-text">Radoja Domanovića 12,</span>
                                <span className="location-text">Kragujevac 3400</span>
                            </div>
                        </div>
                        <div className="social-icons">
                            <a href="https://www.instagram.com/eventurakg?igsh=MXE1Y25rN2hyb21saQ==" target="_blank" rel="noopener noreferrer"><FaInstagram /></a>
                            <a href="https://www.facebook.com/profile.php?id=61579388228771" target="_blank" rel="noopener noreferrer"><FaFacebookF /></a>
                        </div>
                    </div>
                    <div className="rating-box">
                        <h4>{t('contact.rating.title')}</h4>
                        <span className="rating-desc">{t('contact.rating.desc')}</span>
                        <div className="average-rating">
                            <div className="stars">
                                {renderStars()}
                                <span className="rating-values">{averageRating}/5.0</span>
                            </div>
                            <div className="total-ratings">
                                ({totalRatings} {t('contact.rating.ratings')})
                            </div>
                        </div>
                        <div className={`rating-icons${userRating ? ' has-selected' : ''}`}> 
                            {[{val: 1, img: tuzan, alt: 'Nije zadovoljan', label: t('contact.rating.not_satisfied')}, {val: 3, img: ravnodusan, alt: 'Okej', label: t('contact.rating.meh')}, {val: 5, img: srecan, alt: 'Zadovoljan', label: t('contact.rating.satisfied')}].map(opt => (
                                <div
                                    key={opt.val}
                                    className={`rating-icon${userRating === opt.val ? ' selected' : ''}${hasRated ? ' disabled' : ''}`}
                                    onClick={() => !hasRated && handleRating(opt.val)}
                                    style={{ pointerEvents: hasRated ? 'none' : 'auto' }}
                                >
                                    <span style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
                                        <img src={opt.img} alt={opt.alt} style={{ width: 48, height: 48, objectFit: 'contain' }} />
                                        {hasRated && userRating === opt.val && <div className="selected-tick">✓</div>}
                                    </span>
                                    <span className="rating-label">{opt.label}</span>
                                </div>
                            ))}
                        </div>
                        {ratingError && <div className="error-message">{ratingError}</div>}
                        {hasRated && (
                            <div className="rating-thanks">
                                <span>{t('contact.rating.thanks')}</span>
                                <br />
                                <button className="reset-button" onClick={resetRating} disabled={!isLoggedIn || !userId}>
                                    {t('contact.rating.reset_button')}
                                </button>
                            </div>
                        )}
                        {showLoginPrompt && (
                            <div className="login-prompt">
                                <p>{t('contact.rating.login_required')}</p>
                                <div className="prompt-buttons">
                                    <button className="login-button" onClick={handleLoginRedirect}>{t('contact.rating.login_button')}</button>
                                    <button className="cancel-button" onClick={() => setShowLoginPrompt(false)}>{t('contact.rating.cancel_button')}</button>
                        </div>
                            </div>
                        )}
                    </div>

                </div>
                <div className="contact-content-right">
                    <div className="map-placeholder">
                        <MapForContact />
                    </div>

                    <div className="contact-form-box">
                        <h3>{t("contact.form.title")}</h3>
                        <span>{t("contact.form.desc")}</span>
                        <form className={`contact-form ${submitStatus === 'success' ? 'success' : ''} ${validationAttempted ? 'validation-attempted' : ''}`} onSubmit={handleSubmit}>
                            <div className="form-row">
                                <div className="form-group">
                                    <p>{t("contact.form.name")}</p>
                                    <input 
                                        type="text" 
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder={t("contact.form.placeholders.name")} 
                                        required 
                                    />
                                </div>
                                <div className="form-group">
                                    <p>{t("contact.form.lastname")}</p>
                                    <input 
                                        type="text" 
                                        name="lastname"
                                        value={formData.lastname}
                                        onChange={handleInputChange}
                                        placeholder={t("contact.form.placeholders.lastname")} 
                                        required 
                                    />
                                </div>
                            </div>
                            <p>{t("contact.form.email")}</p>
                            <input 
                                type="email" 
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                placeholder="example@example.com" 
                                required 
                            />
                            <p>{t("contact.form.message")}</p>
                            <textarea 
                                name="message"
                                value={formData.message}
                                onChange={handleInputChange}
                                placeholder={t("contact.form.placeholders.message")}
                                required
                            ></textarea>
                            <button 
                                type="submit" 
                                disabled={isSubmitting}
                                className={isSubmitting ? 'submitting' : ''}
                            >
                                {isSubmitting ? t("contact.form.sending") : t("contact.form.submit")}
                            </button>
                            
                            {submitStatus === 'success' && (
                                <div className="success-message">
                                    {t("contact.form.success_message")}
                                </div>
                            )}
                            
                            {submitStatus === 'error' && (
                                <div className="error-message">
                                    {t("contact.form.error_message")}
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            </div>
            <hr />
        </>
    )
}