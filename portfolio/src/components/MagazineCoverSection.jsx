import React, { useState } from 'react';
import ImageLightbox from './ImageLightbox';
import './MagazineCoverSection.css';

const magazine = {
  id: 1,
  image: "/images/print-media/magazine.png",
  alt: "Magazine cover design"
};

const MagazineCoverSection = ({ items = [] }) => {
  const [selectedImage, setSelectedImage] = useState(null);

  if (!items || items.length === 0) return null;

  const openLightbox = (img) => setSelectedImage(img);
  const closeLightbox = () => setSelectedImage(null);

  const handleKeyDown = (e, img) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLightbox(img);
    }
  };

  return (
    <>
      <section className="magazine-section">
        <h2 className="magazine-heading">MAGAZINE COVER</h2>
        <div className="magazine-grid">
          {items.map((magazine, index) => (
            <div 
              key={index}
              className="magazine-card"
              onClick={() => openLightbox(magazine.image)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => handleKeyDown(e, magazine.image)}
              aria-label={`View ${magazine.title}`}
            >
              <img src={magazine.image} alt={magazine.title || "Magazine cover design"} loading="lazy" decoding="async" className="magazine-image" />
            </div>
          ))}
        </div>
      </section>

      {selectedImage && (
        <ImageLightbox 
          image={selectedImage} 
          alt="Magazine Cover fullscreen" 
          onClose={closeLightbox} 
        />
      )}
    </>
  );
};

export default MagazineCoverSection;
