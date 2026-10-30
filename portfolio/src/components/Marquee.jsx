import React from 'react';
import './Marquee.css';

const Marquee = () => {
  const items = [
    "Social Media Design", 
    "Poster Design", 
    "Brand Identity", 
    "Advertising Creatives", 
    "Thumbnail Design", 
    "Print & Editorial Design", 
    "Product & Commercial Design"
  ];
  
  // Create items array with spans for bullets
  const renderItems = () => {
    return items.map((item, index) => (
      <React.Fragment key={index}>
        <span className="marquee-item-text">{item}</span>
        <span className="marquee-dot"> • </span>
      </React.Fragment>
    ));
  };

  return (
    <div className="marquee-container">
      <div className="marquee-scroll">
        <div className="marquee-group">{renderItems()}</div>
        <div className="marquee-group">{renderItems()}</div>
        <div className="marquee-group">{renderItems()}</div>
        <div className="marquee-group">{renderItems()}</div>
      </div>
    </div>
  );
};

export default Marquee;
