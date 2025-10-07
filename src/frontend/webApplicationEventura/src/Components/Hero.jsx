import './styles/Hero.css'
import HeroBanner from '../assets/hero-banner.png'
import { useTranslation } from 'react-i18next';

export default function Hero() {
  const { t } = useTranslation();
  return (
    <section className="hero">
      <div className="hero-content">
        <h1>{t("hero.title")}</h1>
        <p>{t("hero.subtitle")}</p>
        <div className="hero-buttons">
          <a href="/login" className="btn-primary">{t("hero.create_event")}</a>
          <a href="/login" className="btn-secondary">{t("hero.explore_features")}</a>
        </div>
      </div>
      <div className="hero-image">
        <img src={HeroBanner} alt={t("hero.image_alt")} />
      </div>
    </section>
  );
}
