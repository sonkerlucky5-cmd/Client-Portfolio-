import React, { useState, useEffect } from 'react';
import './AiDesignsGallery.css';

const Lightbox = ({ image, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="ai-lightbox-overlay" onClick={onClose}>
      <button className="ai-lightbox-close" onClick={onClose} aria-label="Close lightbox">
        &times;
      </button>
      <div className="ai-lightbox-content" onClick={(e) => e.stopPropagation()}>
        <img src={image} alt="AI Design Fullscreen" className="ai-lightbox-image" />
      </div>
    </div>
  );
};

const AiDesignsGallery = ({ items }) => {
  const [selectedImage, setSelectedImage] = useState(null);

  if (!items || items.length === 0) return null;

  return (
    <>
      <section className="ai-designs-gallery">
        {Array.from({ length: Math.ceil(items.length / 5) }).map((_, chunkIndex) => {
          const chunk = items.slice(chunkIndex * 5, chunkIndex * 5 + 5);
          if (chunk.length === 0) return null;
          
          const leftImage = chunk[0];
          const centerImages = chunk.slice(1, 4);
          const rightImage = chunk.length === 5 ? chunk[4] : null;

          return (
            <div className="ai-gallery-container" key={chunkIndex} style={{ marginBottom: '4rem' }}>
              <div
                className="ai-large-card ai-left"
                onClick={() => setSelectedImage(leftImage.image)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelectedImage(leftImage.image)}
                aria-label={`View ${leftImage.title}`}
              >
                <img src={leftImage.image} alt={leftImage.title} className="ai-gallery-image"
                  loading="lazy" decoding="async" />
              </div>

              {centerImages.length > 0 && (
                <div className="ai-center-column">
                  {centerImages.map((item, idx) => (
                    <div
                      key={idx}
                      className="ai-small-card"
                      onClick={() => setSelectedImage(item.image)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelectedImage(item.image)}
                      aria-label={`View ${item.title}`}
                    >
                      <img src={item.image} alt={item.title} className="ai-gallery-image"
                        loading="lazy" decoding="async" />
                    </div>
                  ))}
                </div>
              )}

              {rightImage && (
                <div
                  className="ai-large-card ai-right"
                  onClick={() => setSelectedImage(rightImage.image)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelectedImage(rightImage.image)}
                  aria-label={`View ${rightImage.title}`}
                >
                  <img src={rightImage.image} alt={rightImage.title} className="ai-gallery-image"
                    loading="lazy" decoding="async" />
                </div>
              )}
            </div>
          );
        })}
      </section>

      {selectedImage && (
        <Lightbox image={selectedImage} onClose={() => setSelectedImage(null)} />
      )}
    </>
  );
};

export default AiDesignsGallery;
