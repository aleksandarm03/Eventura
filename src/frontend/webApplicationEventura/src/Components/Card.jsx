import { useEffect, useState } from 'react';
import { FiUsers, FiCalendar, FiMapPin } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import './styles/Card.css';

export default function Card() {
  const { t } = useTranslation();
  const [counts, setCounts] = useState({
    participants: 0,
    events: 0,
    cities: 0
  });

  // Count-up animation
  useEffect(() => {
    const duration = 2000;
    const startTime = Date.now();

    const animateCount = () => {
      const progress = Math.min(1, (Date.now() - startTime) / duration);

      setCounts({
        participants: Math.floor(progress * 10000),
        events: Math.floor(progress * 150),
        cities: Math.floor(progress * 25)
      });

      if (progress < 1) {
        requestAnimationFrame(animateCount);
      }
    };

    animateCount();
  }, []);

  const statCards = [
    {
      id: 1,
      icon: <FiUsers className="stat-icon" />,
      value: counts.participants.toLocaleString() + '+',
      label: t('platform_highlights.stats.attendees'),
      color: '#6366f1'
    },
    {
      id: 2,
      icon: <FiCalendar className="stat-icon" />,
      value: counts.events + '+',
      label: t('platform_highlights.stats.events'),
      color: '#10b981'
    },
    {
      id: 3,
      icon: <FiMapPin className="stat-icon" />,
      value: counts.cities + '+',
      label: t('platform_highlights.stats.cities'),
      color: '#f59e0b'
    }
  ];

  return (
    <section className="card-section">
      <h2 className="section-title">
        {t('platform_highlights.title')}
      </h2>

      <div className="stats-container">
        {statCards.map((card) => (
          <div
            key={card.id}
            className="stat-card"
            style={{ '--card-color': card.color }}
          >
            <div className="icon-wrapper">
              {card.icon}
            </div>
            <span className="stat-number">{card.value}</span>
            <span className="stat-label">{card.label}</span>
            <div className="card-decoration"></div>
          </div>
        ))}
      </div>
    </section>
  );
}