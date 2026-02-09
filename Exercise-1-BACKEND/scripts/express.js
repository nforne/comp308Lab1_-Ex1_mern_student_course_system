require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('../config/db');
const errorHandler = require('./utils/errorHandler');

// const cors = require('cors');

const app = express();

// Connect to DB
connectDB();

// Basic middleware
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// CORS
// const corsOptions = {
//   origin: process.env.CLIENT_URL || 'http://localhost:3000',
//   credentials: true,
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
// };
// app.use(cors(corsOptions));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// API routes
app.use('/api/auth', require('../routes/authRoutes'));
app.use('/api/students', require('../routes/studentRoutes'));
app.use('/api/courses', require('../routes/courseRoutes'));

// 404 handler
app.use((req, res, next) => {
  res.status(404);
  const err = new Error(`Not Found - ${req.originalUrl}`);
  next(err);
});

// Central error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});


/*

// Connect to DB and run startup tasks
connectDB()
  .then(async () => {
    // Create default admin if missing
    const { createDefaultAdmin } = require('./config/initAdmin');
    await createDefaultAdmin();
  })
  .catch((err) => {
    logger.error('Database connection failed during startup', err);
    // Let server continue to start; errors will be visible in logs
  });

// Basic middleware
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', { stream: logger.stream }));

// ... rest of server.js unchanged

*/