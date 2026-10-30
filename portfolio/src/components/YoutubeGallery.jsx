import React, { useState } from 'react';
import ImageLightbox from './ImageLightbox';
import profileImage from '../assets/profile.png';
import './YoutubeGallery.css';

const YoutubeGallery = ({ items }) => {
  const [selectedImage, setSelectedImage] = useState(null);

  const openLightbox = (item) => {
    setSelectedImage(item);
  };

  const closeLightbox = () => {
    setSelectedImage(null);
  };

  return (
    <>
      <section className="yt-gallery-section">
        <div className="yt-gallery-grid">
          {items.map((item, index) => (
            <div 
              key={index} 
              className="yt-gallery-card"
              onClick={() => openLightbox(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openLightbox(item)}
            >
              <div className="yt-image-container">
                <img src={item.image} alt={item.alt || item.title} loading="lazy" decoding="async" className="yt-image" />
              </div>
              <div className="yt-card-footer">
                <div className="yt-avatar-placeholder">
                  <img src={profileImage} alt="Aryan" className="yt-avatar" />
                </div>
                <div className="yt-meta">
                  <h4 className="yt-title">{item.title}</h4>
                  <div className="yt-author-line">
                    <span className="yt-author">Aryan Sonkar</span>
                    <svg className="yt-verified" viewBox="0 0 24 24" fill="#ffffff" width="16" height="16">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {selectedImage && (
        <ImageLightbox 
          image={selectedImage.image} 
          alt={selectedImage.alt || selectedImage.title} 
          onClose={closeLightbox} 
        />
      )}
    </>
  );
};

export default YoutubeGallery;
