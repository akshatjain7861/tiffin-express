require('dotenv').config({ quiet: true });

const config = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tiffin-express',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  // OpenStreetMap services. Their policies ask for an identifying User-Agent and light usage.
  nominatimUrl: process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org',
  osrmUrl: process.env.OSRM_URL || 'https://router.project-osrm.org',
  osmUserAgent: process.env.OSM_USER_AGENT || 'TiffinExpress/1.0 (portfolio demo)',
};

if (process.env.NODE_ENV === 'production' && config.jwtSecret === 'dev-only-secret-change-me') {
  throw new Error('JWT_SECRET must be set in production');
}

module.exports = config;
