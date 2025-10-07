import { FaCalendarAlt, FaEnvelope, FaPhone, FaMapMarkerAlt } from 'react-icons/fa';
import './styles/Footer.css';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';

export default function Footer() {
  const { t } = useTranslation();
  const location = useLocation();
  // Sakrij footer na profilima dobavljača i organizatora
  if (
    location.pathname.startsWith('/profile/supplier') ||
    location.pathname.startsWith('/organizer-dashboard/profile-organizer')
  ) return null;
  return (
    <footer className="eventura-footer">
      <div className="footer-content">
        <div className="footer-cta">
          <h2>{t("footer.whats_next")}</h2>
          <h3>{t("footer.invitation")}</h3>
          <div className="cta-buttons">
            <a href="/login" className="cta-button">
              <FaCalendarAlt /> {t("footer.create_event")}
            </a>
            <a href="/contact" className="cta-button outline">
              {t("footer.contact_us")}
            </a>
          </div>
        </div>

        <div className="footer-info">
          <div className="contact-info">
            <p><FaEnvelope /> <a href="https://mail.google.com/mail/?view=cm&fs=1&to=eventura.kg@gmail.com" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>eventura.kg@gmail.com</a></p>
            <p><FaPhone /> +381 642322283</p>
            <p><FaMapMarkerAlt />Radoja Domanovića 12, Kragujevac</p>
          </div>
        </div>

        <div className="footer-copyright">
          <p>© {new Date().getFullYear()} Eventura. {t("footer.rights")}</p>
        </div>
      </div>
    </footer>
  );
}
