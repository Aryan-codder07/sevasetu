require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const runBackup = async () => {
  try {
    await connectDB();
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outDir = path.join(__dirname, '..', 'backups', `sevasetu-${stamp}`);
    fs.mkdirSync(outDir, { recursive: true });

    const manifest = {
      database: db.databaseName,
      createdAt: new Date().toISOString(),
      collections: {},
    };

    for (const col of collections) {
      const docs = await db.collection(col.name).find({}).toArray();
      fs.writeFileSync(
        path.join(outDir, `${col.name}.json`),
        JSON.stringify(docs, null, 2),
        'utf8'
      );
      manifest.collections[col.name] = docs.length;
    }

    fs.writeFileSync(
      path.join(outDir, '_manifest.json'),
      JSON.stringify(manifest, null, 2),
      'utf8'
    );

    console.log(`Backup saved to: ${outDir}`);
    console.log('Collection counts:', manifest.collections);
  } catch (err) {
    console.error('Backup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

runBackup();
