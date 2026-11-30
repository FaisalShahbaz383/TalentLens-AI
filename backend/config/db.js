const mongoose = require('mongoose');

const connectDB = async (retryCount = 0) => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/talentlens';
  try {
    const conn = await mongoose.connect(mongoUri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[Database Error] ${error.message}`);
    if (retryCount < 3) {
      console.log(`[Database] Retrying connection attempt (${retryCount + 1}/3) in 2 seconds...`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return connectDB(retryCount + 1);
    }

    // If remote connection consistently fails and local mongo is available, attempt fallback
    if (mongoUri !== 'mongodb://127.0.0.1:27017/talentlens') {
      try {
        console.log('[Database] Remote connection unavailable. Falling back to local MongoDB: mongodb://127.0.0.1:27017/talentlens');
        const fallbackConn = await mongoose.connect('mongodb://127.0.0.1:27017/talentlens', {
          autoIndex: true,
          serverSelectionTimeoutMS: 3000,
        });
        console.log(`[Database] Connected to local fallback MongoDB: ${fallbackConn.connection.host}`);
        return;
      } catch (fallbackErr) {
        console.error(`[Database Fallback Error] ${fallbackErr.message}`);
      }
    }

    process.exit(1);
  }
};

module.exports = connectDB;
