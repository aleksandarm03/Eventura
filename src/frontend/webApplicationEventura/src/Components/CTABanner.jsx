import { FaQuestionCircle, FaPhone, FaEnvelope, FaComments } from 'react-icons/fa';
import './styles/CTABanner.css';
import { useTranslation } from 'react-i18next';

export default function CTABanner() {
  const { t } = useTranslation();
  return (
    <section className="cta-banner">
      <div className="cta-container">
        <div className="cta-content">
          <FaQuestionCircle className="cta-main-icon" />
          <h2>{t("cta.title")}</h2>
          <p>{t("cta.subtitle")}</p>
          <div className="cta-buttons">
            <a href="/contact" className="cta-btn primary">
              <FaComments /> {t("cta.lets_talk")}
            </a>
            <a href="tel:+1234567890" className="cta-btn secondary">
              <FaPhone /> {t("cta.call_now")}
            </a>
          </div>
        </div>
        
        <div className="cta-features">
          <div className="feature-item">
            <FaPhone className="feature-icon" />
            <span>{t("cta.features.support")}</span>
          </div>
          <div className="feature-item">
            <FaEnvelope className="feature-icon" />
            <span>{t("cta.features.replies")}</span>
          </div>
          <div className="feature-item">
            <FaComments className="feature-icon" />
            <span>{t("cta.features.guidance")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
