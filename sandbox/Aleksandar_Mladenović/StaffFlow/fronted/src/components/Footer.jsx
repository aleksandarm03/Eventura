import React from 'react';
import './styles/Footer.css'


const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-section">
          <div className="footer-logo">
            <span className="logo-text">StaffFlow</span>
            <span className="logo-dot"></span>
          </div>
          <p className="footer-about">
            Demo za dodavanje radnika.
          </p>
          
        </div>

        <div className="footer-section">
          <h3 className="footer-title">Linkovi</h3>
          <ul className="footer-links">
            <li><a href="/">Lista zaposlenih</a></li>
            <li><a href="/create">Dodaj zaposlene</a></li>
          </ul>
        </div>


        <div className="footer-section">
          <h3 className="footer-title">Kontakt</h3>
          <ul className="footer-contact">
            <li>
              <span className="contact-icon">📍</span>
              <span>Radoja Domanivića 12, 34000 Kragujevac</span>
            </li>
            <li>
              <span className="contact-icon">📞</span>
              <span>+381 11 123 4567</span>
            </li>
            <li>
              <span className="contact-icon">✉️</span>
              <span>eventura.kg@gmail.com</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-bottom-container">
          <p>&copy; {new Date().getFullYear()} Eventura. Sva prava zadržana.</p>
          
        </div>
      </div>
    </footer>
  );
};

export default Footer;  