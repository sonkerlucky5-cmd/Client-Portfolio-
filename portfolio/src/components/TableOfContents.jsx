import React from 'react';
import './TableOfContents.css';

const TableOfContents = () => {
  return (
    <section className="toc-section">
      <h2 className="toc-title">Table of Contents</h2>
      <div className="toc-box-outer">
        <div className="toc-box-inner">
          <div className="toc-col">
            <a href="#social-media">Social Media Post</a>
            <a href="#thumbnails">Thumbnails</a>
            <a href="#print-media">Print Media</a>
          </div>
          <div className="toc-col">
            <a href="#posters">Posters</a>
            <a href="#ai-designs">AI Designs</a>
            <a href="#contact">Contact</a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TableOfContents;
