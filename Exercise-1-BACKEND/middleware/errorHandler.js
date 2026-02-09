// Central error handler middleware
// Place after all routes: app.use(errorHandler);
function errorHandler(err, req, res, next) {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  const response = {
    message: err.message || 'Internal Server Error'
  };

  // Include validation details if present
  if (err.errors && typeof err.errors === 'object') {
    response.validation = Object.keys(err.errors).map((k) => {
      const e = err.errors[k];
      return { field: k, message: e.message || e };
    });
  }

  // Include stack trace only in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    console.error(err);
  } else {
    // Minimal logging in production
    console.error(err.message);
  }

  res.status(statusCode).json(response);
}

export default errorHandler;
