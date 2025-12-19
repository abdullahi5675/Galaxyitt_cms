const responseUtils = {
  // Success responses
  success: (data = null, message = 'Success') => ({
    success: true,
    message,
    data
  }),

  created: (data = null, message = 'Resource created successfully') => ({
    success: true,
    message,
    data
  }),

  // Paginated response
  paginated: (data, page, limit, total) => ({
    success: true,
    data,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1
    }
  }),

  // Error responses
  error: (message = 'An error occurred', statusCode = 500, errors = null) => ({
    success: false,
    message,
    statusCode,
    ...(errors && { errors })
  }),

  validationError: (errors) => ({
    success: false,
    message: 'Validation failed',
    statusCode: 400,
    errors
  }),

  notFound: (resource = 'Resource') => ({
    success: false,
    message: `${resource} not found`,
    statusCode: 404
  }),

  unauthorized: (message = 'Unauthorized access') => ({
    success: false,
    message,
    statusCode: 401
  }),

  forbidden: (message = 'Insufficient permissions') => ({
    success: false,
    message,
    statusCode: 403
  }),

  conflict: (message = 'Resource already exists') => ({
    success: false,
    message,
    statusCode: 409
  }),

  tooManyRequests: (message = 'Too many requests') => ({
    success: false,
    message,
    statusCode: 429
  }),

  // File responses
  fileDownload: (fileBuffer, filename, contentType) => ({
    fileBuffer,
    filename,
    contentType,
    headers: {
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Type': contentType
    }
  }),

  // Empty response (for DELETE operations)
  noContent: () => ({
    success: true,
    message: 'Resource deleted successfully',
    data: null
  }),

  // Custom response
  custom: (success, message, data = null, statusCode = 200) => ({
    success,
    message,
    data,
    statusCode
  })
};

module.exports = responseUtils;
