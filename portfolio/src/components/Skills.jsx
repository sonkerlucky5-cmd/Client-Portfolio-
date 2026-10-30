import React from 'react';
import './Skills.css';

const Skills = () => {
  return (
    <section className="skills-section">
      <h2 className="section-title">Tools I Know</h2>
      <div className="skills-grid">
        <div className="skill-item">
          <div className="skill-icon ps">Ps</div>
          <p className="skill-name">Photoshop</p>
        </div>
        <div className="skill-item">
          <div className="skill-icon ai">Ai</div>
          <p className="skill-name">Illustrator</p>
        </div>
        <div className="skill-item">
          <div className="skill-icon canva">Canva</div>
          <p className="skill-name">Canva</p>
        </div>
      </div>
    </section>
  );
};

export default Skills;
