import React, { useState } from 'react';
import ImageLightbox from './ImageLightbox';
import './PosterShowcase.css';

const PosterShowcase = ({ items }) => {
  const [selectedImage, setSelectedImage] = useState(null);

  if (!items || items.length === 0) return null;

  const openLightbox = (item) => {
    setSelectedImage(item);
  };

  const closeLightbox = () => {
    setSelectedImage(null);
  };

  const handleKeyDown = (e, item) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLightbox(item);
    }
  };

  return (
    <>
      <section className="poster-showcase-section">
        {/* Background elements */}
        <div className="ps-bg-glow"></div>
        <div className="ps-floor"></div>

        <div className="poster-group" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '2rem' }}>
          
          {items.map((item, index) => {
            const isCenter = index % 3 === 1;
            return (
              <div key={index} className={`poster-stand-wrapper ${isCenter ? 'center-wrapper' : 'side-wrapper'}`} style={{ marginBottom: '4rem' }}>
                <div 
                  className={`poster-display ${isCenter ? 'poster-center' : 'poster-side'}`}
                  onClick={() => openLightbox(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => handleKeyDown(e, item)}
                  aria-label={`View ${item.title}`}
                >
                  <div className="poster-frame">
                    <img src={item.image} alt={item.title} loading="lazy" decoding="async" className="poster-image" />
                  </div>
                </div>
                <div className={`poster-legs ${isCenter ? 'center-legs' : ''}`}>
                  <div className="ps-leg"></div>
                  <div className="ps-leg"></div>
                </div>
                <div className={`ps-ground-shadow ${isCenter ? 'center-shadow' : ''}`}></div>
              </div>
            );
          })}

        </div>
      </section>

      {selectedImage && (
        <ImageLightbox 
          image={selectedImage.image} 
          alt={selectedImage.title} 
          onClose={closeLightbox} 
        />
      )}
    </>
  );
};

export default PosterShowcase;
