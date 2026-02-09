import express, { json } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";
import connectDB from "./config/db.js";
import errorHandler from "./middleware/errorHandler.js";
import dotenv from "dotenv";
import logger from "./config/logger.js";
dotenv.config();

const app = express();

// Connect to DB and run startup tasks
connectDB()
  .then(async () => {
    // Create default admin if missing
   await (await import('./config/initAdmin.js')).default.createDefaultAdmin();

   await (await import('./config/seedData.mjs')).default.seedProgramSET();    
  })
  .catch((err) => {
    logger.error('Database connection failed during startup', err);
    // Let server continue to start; errors will be visible in logs
  });

// Middleware
app.use(helmet());
app.use(json());
app.use(cookieParser());
app.use(morgan("dev"));

// Health check
app.get("/health", (req, res) => res.json({ status: "ok" }));

// API routes
const [
  { default: authRoutes },
  { default: studentRoutes },
  { default: courseRoutes }
] = await Promise.all([
  import('./routes/authRoutes.js'),
  import('./routes/studentRoutes.js'),
  import('./routes/courseRoutes.js')
]);

const rtes = { authRoutes, studentRoutes, courseRoutes };

app.use("/api/auth", rtes.authRoutes);
app.use("/api/students", rtes.studentRoutes);
app.use("/api/courses", rtes.courseRoutes);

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
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
