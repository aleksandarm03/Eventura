import React, { useState } from 'react';
import './styles/Navbar.css';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <a href="/" className="navbar-logo">
          <span className="logo-text">StaffFlow</span>
          <span className="logo-dot"></span>
        </a>

        <div className={`navbar-links ${isOpen ? 'active' : ''}`}>
          <a href="/" className="nav-link">
            <span className="link-text">Zaposleni</span>
            <span className="link-underline"></span>
          </a>
          <a href="/create" className="nav-link">
            <span className="link-text">Dodaj zaposlenog</span>
            <span className="link-underline"></span>
          </a>
         
        </div>

        <div className="navbar-toggle" onClick={toggleMenu}>
          <div className={`hamburger ${isOpen ? 'open' : ''}`}>
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;