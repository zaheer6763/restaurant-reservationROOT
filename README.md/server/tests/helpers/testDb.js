const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

/**
 * Starts an in-memory MongoDB instance and connects Mongoose to it.
 * Call from beforeAll() in any integration test file.
 *
 * NOTE: the first run on a fresh machine needs to download a real
 * mongod binary (~100MB) from a MongoDB-hosted CDN — this requires
 * outbound internet access. It's cached afterward (~/.cache/mongodb-
 * binaries by default), so subsequent runs and CI runs with a warm
 * cache are fast and fully offline-capable. See this repo's README
 * ("Testing" section) if this hangs or fails in your environment —
 * it almost always means that first download is being blocked
 * (corporate proxy, sandboxed CI runner, no internet).
 */
const connectTestDB = async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
};

/** Call from afterAll(). */
const disconnectTestDB = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongod) await mongod.stop();
};

/** Call from afterEach() to isolate tests from each other. */
const clearTestDB = async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
};

module.exports = { connectTestDB, disconnectTestDB, clearTestDB };
