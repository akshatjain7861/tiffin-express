// Runs the API against a throwaway in-memory MongoDB (seeded). Handy for demos without Atlas.
process.env.MONGOMS_DOWNLOAD_DIR ||= require('path').join(require('os').homedir(), '.cache', 'mms');
const { MongoMemoryServer } = require('mongodb-memory-server');
(async () => {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('tiffin-express');
  await require('../src/seed').seed();
  require('../src/index');
})();
