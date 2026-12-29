import React, { useEffect } from 'react';
import Hero from './components/Hero';
import AboutSection from './components/AboutSection';
import Skills from './components/Skills';
import TableOfContents from './components/TableOfContents';
import PortfolioSection from './components/PortfolioSection';
import SocialMediaGallery from './components/SocialMediaGallery';
import YoutubeGallery from './components/YoutubeGallery';
import PosterShowcase from './components/PosterShowcase';
import BrochureSection from './components/BrochureSection';
import BookCoverSection from './components/BookCoverSection';
import MagazineCoverSection from './components/MagazineCoverSection';
import AiDesignsGallery from './components/AiDesignsGallery';
import ContactSection from './components/ContactSection';
import Marquee from './components/Marquee';
import './App.css';

import AdminPanel from './components/AdminPanel';

const isAdminRoute = () => {
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const hash = window.location.hash.toLowerCase();
  return path === '/admin' || hash === '#admin' || hash === '#/admin';
};

function App() {
  const [isAdmin, setIsAdmin] = React.useState(() => isAdminRoute());
  const [dbData, setDbData] = React.useState(null);

  useEffect(() => {
    const syncRoute = () => {
      const showAdmin = isAdminRoute();
      setIsAdmin(showAdmin);
      if (showAdmin) {
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);

    // Fetch initial data
    const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : 'https://client-portfolio-o7fz.onrender.com');
    const apiUrl = `${API_BASE}/api/get-posts`;
    fetch(apiUrl)
      .then(res => res.json())
      .then(data => {
        if (!data.error) setDbData(data);
      })
      .catch(err => console.log('Using fallback static data'));

    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (isAdmin) return;

    const selectors = [
      '.sm-gallery-card',
      '.brochure-card',
      '.bookcover-card',
      '.magazine-card',
      '.portfolio-item',
      '.yt-thumbnail-card',
      '.poster-stand-wrapper',
      '.ai-gallery-card',
      'h2.section-title',
      'h2.social-media-title',
      'h1.ai-designs-title',
      '.brochure-heading',
      '.bookcover-heading',
      '.magazine-heading',
      '.contact-section'
    ];

    const elementsToReveal = document.querySelectorAll(selectors.join(', '));
    elementsToReveal.forEach(el => el.classList.add('smooth-reveal'));

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });

    document.querySelectorAll('.smooth-reveal').forEach((el, index) => {
      if (!el.tagName.match(/^H[1-6]$/i)) {
        el.style.transitionDelay = `${(index % 3) * 0.15}s`;
      }
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [isAdmin]);

  const openAdmin = (e) => {
    if (e) e.preventDefault();
    if (window.location.pathname !== '/admin' || window.location.hash) {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdmin(true);
    window.scrollTo({ top: 0 });
  };

  const exitAdmin = () => {
    if (window.location.pathname !== '/' || window.location.hash) {
      window.history.pushState({}, '', '/');
    }
    setIsAdmin(false);
    window.scrollTo({ top: 0 });
  };

  const defaultSocialMedia = [
    { image: '/images/social-media-post/crypto.png', title: 'Crypto Trading', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/mango.png', title: 'Mango King', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/dermatology.png', title: 'Reveal Glow', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/gym.png', title: 'Build Limits', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/food.png', title: 'Food Promo', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/shivratri.png', title: 'Maha Shivratri', author: 'Aryan Sonkar' },
  ];

  const defaultThumbnails = [
    { image: '/images/thumbnails/hidden-army.png', title: 'America\'s Hidden Army', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/masking.png', title: 'How to Apply Masking', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/jungle.png', title: 'Oldest Tribes', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/exam.png', title: 'Class 12 Physics', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/podcast.png', title: 'Podcast with Roy', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/journey.png', title: 'Journey with only $250', author: 'Aryan Sonkar' },
  ];

  const defaultPosters = [
    { image: '/images/posters/sikkim.png', title: 'Sikkim Tour', author: 'Aryan Sonkar' },
    { image: '/images/posters/puma.png', title: 'Puma Shoes', author: 'Aryan Sonkar' },
    { image: '/images/posters/safari.png', title: 'Safari Nights', author: 'Aryan Sonkar' },
  ];

  const defaultPrintMedia = [
    { image: '/images/print-media/cafe.png', title: 'Tom Cafe Brochure', author: 'Aryan Sonkar' },
    { image: '/images/print-media/mountaineer.png', title: 'The Mountaineer', author: 'Aryan Sonkar' },
    { image: '/images/print-media/trikaal.png', title: 'Trikaal Book Cover', author: 'Aryan Sonkar' },
    { image: '/images/print-media/magazine.png', title: 'Will Smith Magazine', author: 'Aryan Sonkar' },
  ];

  const defaultAiDesigns = [
    { image: '/images/ai-designs/ai1.png', title: 'Freedom Perfume', author: 'Aryan Sonkar' },
    { image: '/images/ai-designs/ai2.png', title: 'Kurkure Momos', author: 'Aryan Sonkar' },
    { image: '/images/ai-designs/ai3.png', title: 'Sketch Art', author: 'Aryan Sonkar' },
    { image: '/images/ai-designs/ai4.png', title: 'AI Concept 1', author: 'Aryan Sonkar' },
    { image: '/images/ai-designs/ai5.png', title: 'AI Concept 2', author: 'Aryan Sonkar' },
  ];

  // Map database data or fallback
  const socialMediaItems = dbData?.socialMediaItems?.length ? dbData.socialMediaItems : defaultSocialMedia;
  const thumbnailItems = dbData?.thumbnailItems?.length ? dbData.thumbnailItems : defaultThumbnails;
  const posterItems = dbData?.posterItems?.length ? dbData.posterItems : defaultPosters;
  const printMediaItems = dbData?.printMediaItems?.length ? dbData.printMediaItems : defaultPrintMedia;
  const aiDesignItems = dbData?.aiDesignItems?.length ? dbData.aiDesignItems : defaultAiDesigns;

  if (isAdmin) {
    return <AdminPanel onDataSaved={setDbData} onExit={exitAdmin} />;
  }

  return (
    <div className="app-container">
      <Hero />
      <AboutSection />
      <Marquee />
      <Skills />
      <TableOfContents />

      <div className="portfolio-content">
        <PortfolioSection
          id="social-media"
          title="Social Media Post"
          items={socialMediaItems}
          columns={3}
        />
        <SocialMediaGallery items={socialMediaItems} />

        <PortfolioSection
          id="thumbnails"
          title="Youtube Thumbnails"
          items={thumbnailItems}
          columns={3}
        />
        <YoutubeGallery items={thumbnailItems} />

        <PortfolioSection
          id="posters"
          title="Posters"
          items={posterItems}
          columns={3}
        />
        <PosterShowcase items={posterItems} />

        <PortfolioSection
          id="print-media"
          title="Print Media"
          items={printMediaItems}
          columns={2}
        />
        <BrochureSection item={printMediaItems[0]} />
        <BookCoverSection items={printMediaItems.slice(1, 3)} />
        <MagazineCoverSection items={printMediaItems.slice(3, 4)} />
        
        {/* Render any newly added print media items beyond the primary layout */}
        {printMediaItems.length > 4 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '4vw', width: '100vw', backgroundColor: '#f8f8f8', padding: '0 2rem 4rem 2rem', position: 'relative', left: '50%', right: '50%', marginLeft: '-50vw', marginRight: '-50vw', boxSizing: 'border-box' }}>
            {printMediaItems.slice(4).map((item, idx) => (
              <div 
                key={idx} 
                style={{ width: 'min(90vw, 500px)', filter: 'drop-shadow(0 12px 20px rgba(0, 0, 0, 0.25))', borderRadius: '8px', overflow: 'hidden', transition: 'transform 250ms ease' }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                <img src={item.image} alt={item.title} loading="lazy" style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }} />
              </div>
            ))}
          </div>
        )}

        <PortfolioSection
          id="ai-designs"
          title="AI Designs"
          items={aiDesignItems}
          columns={3}
        />
        <AiDesignsGallery items={aiDesignItems} />
      </div>

      <ContactSection />

      <footer className="footer py-8 text-center" style={{ fontFamily: "'Outfit', sans-serif", fontSize: "1.2rem", letterSpacing: "2px", fontWeight: "700", color: "#8a9bb2" }}>
        <p><a href="/admin" onClick={openAdmin} style={{ color: "inherit", textDecoration: "none" }}>© 2026 Arys Graphix</a></p>
      </footer>
    </div>
  );
}

export default App;
