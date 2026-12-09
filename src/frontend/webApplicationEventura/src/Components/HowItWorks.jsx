import { FaCalendarAlt, FaSearch, FaTicketAlt, FaBullhorn } from 'react-icons/fa';
import './styles/HowItWorks.css';
import { useTranslation } from 'react-i18next';

export default function HowItWorks() {
  const { t } = useTranslation();
  const steps = [
    {
      id: 1,
      icon: <FaCalendarAlt className="step-icon" />,
      title:  t("how_it_works.steps.1.title"),
      description: t("how_it_works.steps.1.desc")
    },
    {
      id: 2,
      icon: <FaSearch className="step-icon" />,
      title: t("how_it_works.steps.2.title"),
      description: t("how_it_works.steps.2.desc")
    },
     {
      id: 3,
      icon: <FaBullhorn className="step-icon" />,
      title: t("how_it_works.steps.3.title"),
      description: t("how_it_works.steps.3.desc")
    },
    {
      id: 4,
      icon: <FaTicketAlt className="step-icon" />,
      title: t("how_it_works.steps.4.title"),
      description: t("how_it_works.steps.4.desc")
    }
   
  ];

  return (
    <section className="how-it-works">
      <div className="container2">
        <h2 className="section-title">{t("how_it_works.title")}</h2>
        <p className="section-subtitle">{t("how_it_works.subtitle")}</p>
        
        <div className="steps-container">
          {steps.map((step) => (
            <div className="step-card" key={step.id}>
              <div className="icon-container">
                {step.icon}
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
              <div className="step-number">0{step.id}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}