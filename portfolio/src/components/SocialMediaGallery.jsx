import React, { useState } from 'react';
import ImageLightbox from './ImageLightbox';
import profileImage from '../assets/profile.png';
import './SocialMediaGallery.css';

const SocialMediaGallery = ({ items }) => {
  const [selectedImage, setSelectedImage] = useState(null);

  const openLightbox = (item) => {
    setSelectedImage(item);
  };

  const closeLightbox = () => {
    setSelectedImage(null);
  };

  return (
    <>
      <section className="sm-gallery-section">
        <div className="sm-gallery-grid">
          {items.map((item, index) => (
            <div 
              key={index} 
              className="sm-gallery-card"
              onClick={() => openLightbox(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openLightbox(item)}
            >
              <div className="sm-card-header">
                <div className="sm-avatar-placeholder">
                  <img src={profileImage} alt="Aryan" className="sm-avatar" />
                </div>
                <span className="sm-author">Aryan Sonkar</span>
                <div className="sm-menu-dots">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line></svg>
                </div>
              </div>
              <div className="sm-image-container">
                <div className="sm-image-frame">
                  {item.spriteClass ? (
                    <div className={`sprite-img ${item.spriteClass}`}></div>
                  ) : (
                    <img src={item.image} alt={item.alt || item.title} loading="lazy" decoding="async" className="sm-image" />
                  )}
                </div>
              </div>
              <div className="sm-card-footer">
                <svg className="sm-action-icon heart" width="28" height="28" viewBox="0 0 24 24" fill="#ED4956" stroke="#ED4956" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                <svg className="sm-action-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                <svg className="sm-action-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                <svg className="sm-action-icon bookmark" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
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

export default SocialMediaGallery;
