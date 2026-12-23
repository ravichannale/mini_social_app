const mongoose = require('mongoose');

let memoryServer;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  // Tests always use an isolated in-memory database (see tests/setup.js).
  // Local development can also use in-memory MongoDB when Atlas is not configured.
  if (!uri || uri === 'memory') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log('MongoDB connected (in-memory). Set MONGODB_URI for Atlas persistence.');
    return;
  }

  await mongoose.connect(uri);
  console.log('MongoDB connected');
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB };
