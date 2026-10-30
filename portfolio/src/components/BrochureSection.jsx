import React, { useState } from 'react';
import ImageLightbox from './ImageLightbox';
import './BrochureSection.css';

const brochures = [
  {
    id: 1,
    image: "/images/print-media/cafe.png",
    alt: "Tom Cafe Brochure Presentation"
  }
];

const BrochureSection = ({ item }) => {
  const [selectedImage, setSelectedImage] = useState(null);

  if (!item) return null;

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
      <section className="brochure-section">
        <h2 className="brochure-heading">BROCHURE</h2>
        <div className="brochure-grid">
          <div
            className="brochure-card"
            onClick={() => openLightbox(item.image)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => handleKeyDown(e, item.image)}
            aria-label={`View ${item.title}`}
          >
            <img
              src={item.image}
              alt={item.title || "Brochure presentation"}
              className="brochure-image"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </section>

      {selectedImage && (
        <ImageLightbox
          image={selectedImage}
          alt="Brochure fullscreen"
          onClose={closeLightbox}
        />
      )}
    </>
  );
};

export default BrochureSection;
