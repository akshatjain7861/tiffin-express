const http = require('http');
const mongoose = require('mongoose');
const config = require('./config');
const app = require('./app');
const realtime = require('./realtime');

async function main() {
  await mongoose.connect(config.mongoUri);
  const server = http.createServer(app);
  realtime.init(server);
  server.listen(config.port, '0.0.0.0', () => console.log(`Tiffin Express API on http://localhost:${config.port}`));
}

main().catch((e) => { console.error(e); process.exit(1); });
