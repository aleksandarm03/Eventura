import { FaQuoteLeft, FaStar, FaRegStar, FaStarHalfAlt } from 'react-icons/fa';
import './styles/Testimonials.css';
import { useTranslation } from 'react-i18next';

export default function Testimonials() {
  const { t } = useTranslation();

  const testimonials = t("testimonials.entries", { returnObjects: true });

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(<FaStar key={i} className="star filled" />);
      } else if (i === fullStars + 1 && hasHalfStar) {
        stars.push(<FaStarHalfAlt key={i} className="star half-filled" />);
      } else {
        stars.push(<FaRegStar key={i} className="star" />);
      }
    }

    return stars;
  };

  return (
    <section className="testimonials-section">
      <div className="container1">
        <h2 className="section-title">{t("testimonials.title")}</h2>
        <p className="section-subtitle">{t("testimonials.subtitle")}</p>

        <div className="testimonials-grid">
          {testimonials.map((testimonial) => (
            <div key={testimonial.id} className="testimonial-card">
              <FaQuoteLeft className="quote-icon" />
              <div className="rating">{renderStars(testimonial.rating)}</div>
              <p className="content">"{testimonial.content}"</p>
              <div className="author-info">
                <div className="author-image">
                  {testimonial.name.charAt(0)}
                </div>
                <div className="author-details">
                  <h4 className="author-name">{testimonial.name}</h4>
                  <p className="author-role">{testimonial.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
