import React, { useState } from 'react';
import ImageLightbox from './ImageLightbox';
import './BookCoverSection.css';

const bookCovers = [
  {
    id: 1,
    image: "/images/print-media/mountaineer.png",
    alt: "The Mountaineer book cover"
  },
  {
    id: 2,
    image: "/images/print-media/trikaal.png",
    alt: "Trikaal book cover"
  }
];

const BookCoverSection = ({ items = [] }) => {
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
      <section className="bookcover-section">
        <h2 className="bookcover-heading">BOOK COVER</h2>
        <div className="bookcover-grid">
          {items.map((book, index) => (
            <div 
              key={index}
              className="bookcover-card"
              onClick={() => openLightbox(book.image)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => handleKeyDown(e, book.image)}
              aria-label={`View ${book.title}`}
            >
              <img src={book.image} alt={book.title || "Book Cover"} loading="lazy" decoding="async" className="bookcover-image" />
            </div>
          ))}
        </div>
      </section>

      {selectedImage && (
        <ImageLightbox 
          image={selectedImage} 
          alt="Book Cover fullscreen" 
          onClose={closeLightbox} 
        />
      )}
    </>
  );
};

export default BookCoverSection;
