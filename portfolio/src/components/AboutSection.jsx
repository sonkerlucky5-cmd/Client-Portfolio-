import React from 'react';
import { Typewriter } from 'react-simple-typewriter';
import './AboutSection.css';
import profileImage from '../assets/profile.webp';

const AboutSection = () => {
  return (
    <section className="about-section">
      <div className="about-container">
        <div className="about-text-column">
          <h2 className="about-name">Aryan Sonkar</h2>
          <h3 className="about-role">Graphic Designer</h3>
          
          <div className="about-divider"></div>
          
          <div className="about-description">
            <p>
              I'm a Graphic Designer focused on creating clear, engaging visuals that help brands communicate, connect with their audience, and stand out in the market.
            </p>
            <p>
              I specialize in Social Media Design, Poster Design, Branding, and Marketing Creatives.
            </p>
            <p>
              My goal is to combine creativity with strategy so every design not only looks great but also delivers real results.
            </p>
            <p>
              I'm always open to freelance projects, collaborations, and full-time opportunities.
            </p>
            <p className="about-bold-cta">
              Let's create something impactful together.
            </p>
          </div>
        </div>
        <div className="about-image-column">
          <div className="about-image-frame">
            <img
              src={profileImage}
              alt="Aryan Sonkar"
              className="about-profile-image"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
