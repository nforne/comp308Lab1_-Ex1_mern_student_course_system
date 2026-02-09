import dotenv from 'dotenv'
import connectDB from '../config/db.js';

dotenv.config();

(async () => {
  try {
    await connectDB();
    console.log('DB test succeeded');
    process.exit(0);
  } catch (err) {
    console.error('DB test failed', err);
    process.exit(1);
  }
})();
