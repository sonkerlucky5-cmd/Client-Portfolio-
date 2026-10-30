import React from 'react';
import './PortfolioSection.css';

const PortfolioSection = ({ id, title, items, columns = 3 }) => {
  if (id === 'social-media') {
    return (
      <section id={id} className="social-media-fullscreen">
        <h2 className="social-media-title">
          <span>SOCIAL MEDIA</span>
          <span>POST</span>
        </h2>
      </section>
    );
  }

  if (id === 'thumbnails') {
    return (
      <section id={id} className="social-media-fullscreen">
        <h2 className="social-media-title">
          <span>YOUTUBE</span>
          <span>THUMBNAILS</span>
        </h2>
      </section>
    );
  }

  if (id === 'posters') {
    return (
      <section id={id} className="social-media-fullscreen">
        <h2 className="social-media-title">
          <span style={{ fontSize: 'clamp(32px, 9vw, 150px)' }}>POSTERS</span>
        </h2>
      </section>
    );
  }

  if (id === 'print-media') {
    return (
      <section id={id} className="social-media-fullscreen">
        <h2 className="social-media-title">
          <span style={{ fontSize: 'clamp(32px, 8.5vw, 150px)' }}>PRINT MEDIA</span>
        </h2>
      </section>
    );
  }

  if (id === 'ai-designs') {
    return (
      <section id={id} className="ai-designs-fullscreen">
        <h1 className="ai-designs-title">AI DESIGNS</h1>
      </section>
    );
  }

  return (
    <section id={id} className="portfolio-section py-16 text-center">
      <div className="container">
        <h2 className="section-title mb-8 text-uppercase">{title}</h2>
        <div className={`portfolio-grid cols-${columns}`}>
          {items.map((item, index) => (
            <div key={index} className="portfolio-item">
              {item.spriteClass ? (
                <div className={`sprite-img ${item.spriteClass}`}></div>
              ) : (
                <img src={item.image} alt={item.alt || title} />
              )}
              <div className="portfolio-overlay">
                <div className="portfolio-info">
                  <h4>{item.title}</h4>
                  <p>{item.author}</p>
                </div>
                <div className="portfolio-actions">
                  <span className="icon">♥</span>
                  <span className="icon">💬</span>
                  <span className="icon bookmark">🔖</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PortfolioSection;
