const { query, initDb, pool } = require('./db');

const initialPortfolioData = {
  socialMediaItems: [
    { image: '/images/social-media-post/crypto.png', title: 'Crypto Trading', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/mango.png', title: 'Mango King', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/dermatology.png', title: 'Reveal Glow', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/gym.png', title: 'Build Limits', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/food.png', title: 'Food Promo', author: 'Aryan Sonkar' },
    { image: '/images/social-media-post/shivratri.png', title: 'Maha Shivratri', author: 'Aryan Sonkar' }
  ],
  thumbnailItems: [
    { image: '/images/thumbnails/hidden-army.png', title: "America's Hidden Army", author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/masking.png', title: 'How to Apply Masking', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/jungle.png', title: 'Oldest Tribes', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/exam.png', title: 'Class 12 Physics', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/podcast.png', title: 'Podcast with Roy', author: 'Aryan Sonkar' },
    { image: '/images/thumbnails/journey.png', title: 'Journey with only $250', author: 'Aryan Sonkar' }
  ],
  posterItems: [
    { image: '/images/posters/sikkim.png', title: 'Sikkim Tour', author: 'Aryan Sonkar' },
    { image: '/images/posters/puma.png', title: 'Puma Shoes', author: 'Aryan Sonkar' },
    { image: '/images/posters/safari.png', title: 'Safari Nights', author: 'Aryan Sonkar' }
  ],
  printMediaItems: [
    { image: '/images/print-media/cafe.png', title: 'Tom Cafe Brochure', author: 'Aryan Sonkar' },
    { image: '/images/print-media/mountaineer.png', title: 'The Mountaineer', author: 'Aryan Sonkar' },
    { image: '/images/print-media/trikaal.png', title: 'Trikaal Book Cover', author: 'Aryan Sonkar' },
    { image: '/images/print-media/magazine.png', title: 'Will Smith Magazine', author: 'Aryan Sonkar' }
  ],
  aiDesignItems: [
    { image: '/images/ai-designs/ai1.png', title: 'Freedom Perfume', author: 'Aryan Sonkar' },
    { image: '/images/ai-designs/ai2.png', title: 'Kurkure Momos', author: 'Aryan Sonkar' },
    { image: '/images/ai-designs/ai3.png', title: 'Sketch Art', author: 'Aryan Sonkar' },
    { image: '/images/ai-designs/ai4.png', title: 'AI Concept 1', author: 'Aryan Sonkar' },
    { image: '/images/ai-designs/ai5.png', title: 'AI Concept 2', author: 'Aryan Sonkar' }
  ]
};

async function seed() {
  try {
    console.log('🌱 Starting initial data seed into PostgreSQL...');
    await initDb();

    await query('BEGIN');
    await query('TRUNCATE TABLE portfolio_items RESTART IDENTITY');

    let totalInserted = 0;
    for (const [category, items] of Object.entries(initialPortfolioData)) {
      if (Array.isArray(items)) {
        for (const item of items) {
          await query(
            'INSERT INTO portfolio_items (category, title, image, author) VALUES ($1, $2, $3, $4)',
            [category, item.title, item.image, item.author || 'Aryan Sonkar']
          );
          totalInserted++;
        }
      }
    }

    await query('COMMIT');
    console.log(`✅ Successfully seeded ${totalInserted} items into PostgreSQL database!`);
    await pool.end();
  } catch (err) {
    await query('ROLLBACK');
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
}

seed();
