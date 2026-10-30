import React, { useEffect } from 'react';
import './ImageLightbox.css';

const ImageLightbox = ({ image, alt, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="lightbox-overlay" onClick={onClose}>
      <button className="lightbox-close" onClick={onClose} aria-label="Close image">×</button>
      <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
        <img src={image} alt={alt || 'Fullscreen view'} className="lightbox-img" />
      </div>
    </div>
  );
};

export default ImageLightbox;
