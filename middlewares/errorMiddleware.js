import CustomError from '../utils/CustomError.js';

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || [];

  // Handle Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    errors = [{ field, message }];
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
    errors = Object.values(err.errors).map((el) => ({
      field: el.path,
      message: el.message,
    }));
  }

  // Handle Mongoose cast errors (invalid ObjectIds)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid Resource ID format for ${err.path}`;
    errors = [{ field: err.path, message: `Resource with value ${err.value} is invalid` }];
  }

  // Debug log details to backend terminal
  console.error(`[GLOBAL ERROR] Route: ${req.method} ${req.originalUrl}`);
  console.error(`[GLOBAL ERROR] Status Code: ${statusCode} | Message: ${message}`);
  if (errors.length > 0) {
    console.error(`[GLOBAL ERROR] Detailed Errors:`, JSON.stringify(errors, null, 2));
  }
  if (statusCode === 500) {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};
