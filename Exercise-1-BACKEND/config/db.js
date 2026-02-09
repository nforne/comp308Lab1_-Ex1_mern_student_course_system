import { connect } from 'mongoose';

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI not set in environment');
    process.exit(1);
  }

  try {
    const conn = await connect(uri);

    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }


};

export default connectDB;


/*

// simplest (recommended)
await mongoose.connect(process.env.MONGODB_URI);

// or with supported options only
await mongoose.connect(process.env.MONGODB_URI, {
  // example supported options
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  // do NOT include useNewUrlParser or useUnifiedTopology
});

  // const conn = await connect(uri, {
  //   useNewUrlParser: true,
  //   useUnifiedTopology: true
  // });

*/