import express from 'express';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/index.js';
import { swaggerSpec } from './config/swagger.js';
import { corsMiddleware } from './middleware/cors.js';
import { generalRateLimiter, loginRateLimiter } from './middleware/rateLimiter.js';
import authRoutes from './routes/authRoutes.js';
import roleRoutes from './routes/roleRoutes.js';
import userRoutes from './routes/userRoutes.js';
import organizationRoutes from './routes/organizationRoutes.js';
import { connectDB, closeDB } from './db/index.js';
import { initializeDatabase } from './db/init.js';
import { autoInitializeDatabases } from './db/autoInit.js';
import { closeRedis, checkRedisStatus } from './redis/index.js';
import { tenantExtractorMiddleware } from './middleware/tenantExtractor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(corsMiddleware);
app.use(tenantExtractorMiddleware);
app.use(generalRateLimiter);

// Request logging middleware
app.use((req, res, next) => {
  const startTime = Date.now();

  // Override res.end to capture status code
  const originalEnd = res.end;
  res.end = function (chunk, encoding) {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const method = req.method;
    const path = req.originalUrl || req.url;

    // Log: METHOD PATH STATUS_CODE (duration ms)
    console.log(`${method} ${path} ${statusCode} (${duration}ms)`);

    // Call original end
    originalEnd.call(this, chunk, encoding);
  };

  next();
});

// Static file serving for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Static file serving for Swagger custom scripts
app.use('/swagger-assets', express.static(path.join(__dirname, 'public')));

// Middleware to inject custom JavaScript into Swagger UI
app.use('/api-docs', (req, res, next) => {
  const originalSend = res.send;
  res.send = function (body) {
    if (typeof body === 'string' && body.includes('swagger-ui')) {
      body = body.replace(
        '</body>',
        '<script src="/swagger-assets/swagger-custom.js"></script></body>'
      );
    }
    return originalSend.call(this, body);
  };
  next();
});

// Swagger Documentation with custom styling
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: `
    .swagger-ui .topbar { display: none }
    
    /* Allow endpoint to expand normally - show description */
    .swagger-ui .opblock.is-open .opblock-body { 
      display: block !important; 
    }
    
    /* Hide execution section (parameters, request body, execute button) by default */
    .swagger-ui .opblock.is-open .opblock-body .parameters-container,
    .swagger-ui .opblock.is-open .opblock-body .request-body,
    .swagger-ui .opblock.is-open .opblock-body .btn-container,
    .swagger-ui .opblock.is-open .opblock-body .execute-wrapper {
      display: none !important;
    }
    
    /* Show execution section ONLY when Try it out is clicked */
    .swagger-ui .opblock.is-open.has-try-it-out .opblock-body .parameters-container,
    .swagger-ui .opblock.is-open.has-try-it-out .opblock-body .request-body,
    .swagger-ui .opblock.is-open.has-try-it-out .opblock-body .btn-container,
    .swagger-ui .opblock.is-open.has-try-it-out .opblock-body .execute-wrapper {
      display: block !important;
    }
    
    /* Alternative selectors for Swagger UI structure */
    .swagger-ui .opblock.is-open:not(.has-try-it-out) .parameters,
    .swagger-ui .opblock.is-open:not(.has-try-it-out) .body-param,
    .swagger-ui .opblock.is-open:not(.has-try-it-out) .execute {
      display: none !important;
    }
    
    .swagger-ui .opblock.is-open.has-try-it-out .parameters,
    .swagger-ui .opblock.is-open.has-try-it-out .body-param,
    .swagger-ui .opblock.is-open.has-try-it-out .execute {
      display: block !important;
    }
    
    /* Black background for request body textarea - matches response style */
    .swagger-ui textarea,
    .swagger-ui .body-param-content textarea,
    .swagger-ui .parameters-col_description textarea,
    .swagger-ui .body-param textarea,
    .swagger-ui .request-body textarea,
    .swagger-ui .body-param-content textarea[data-name="body"],
    .swagger-ui .body-param-content .CodeMirror,
    .swagger-ui .body-param-content .CodeMirror-code,
    .swagger-ui .body-param-content .CodeMirror-lines {
      background-color: #1a1a1a !important;
      color: #ffffff !important;
      border: 1px solid #333 !important;
      font-family: 'Courier New', monospace !important;
    }
    
    /* Hide status code column completely */
    .swagger-ui .response-col_status,
    .swagger-ui .response-col_links { 
      display: none !important; 
    }
    
    /* Hide response content type selector */
    .swagger-ui .response-content-type { 
      display: none !important; 
    }
    
    /* Style response body with black background */
    .swagger-ui .response .response-col_description__inner,
    .swagger-ui .response .response-col_description__inner pre,
    .swagger-ui .response .response-col_description__inner pre code,
    .swagger-ui .response .response-col_description__inner .highlight-code,
    .swagger-ui .response .response-col_description__inner .microlight {
      background-color: #1a1a1a !important;
      color: #ffffff !important;
      border: 1px solid #333 !important;
    }
    
    /* Hide curl command and request snippets */
    .swagger-ui .curl-command,
    .swagger-ui .request-snippets,
    .swagger-ui .request-headers { 
      display: none !important; 
    }
    
    /* Hide response headers section */
    .swagger-ui .response-headers { 
      display: none !important; 
    }
    
    /* Make Execute button prominent */
    .swagger-ui .btn.execute {
      background-color: #4CAF50 !important;
      color: white !important;
      border: none !important;
      padding: 10px 20px !important;
      font-weight: bold !important;
      border-radius: 4px !important;
    }
    
    .swagger-ui .btn.execute:hover {
      background-color: #45a049 !important;
    }
    
    /* Hide model schemas */
    .swagger-ui .model-box,
    .swagger-ui .model-container { 
      display: none !important; 
    }
    
    /* Make response description full width */
    .swagger-ui .response-col_description {
      width: 100% !important;
    }
    
    /* Hide response table header */
    .swagger-ui .response-table thead {
      display: none !important;
    }
  `,
  customSiteTitle: 'Backend Auth API Documentation',
  customJs: '/swagger-assets/swagger-custom.js',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: false,
    filter: true,
    tryItOutEnabled: true,
    defaultModelsExpandDepth: -1,
    defaultModelExpandDepth: -1,
    docExpansion: 'list',
    supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
    validatorUrl: null,
    displayOperationId: false,
    showExtensions: false,
    showCommonExtensions: false
  }
}));

// Swagger JSON endpoint
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: healthy
 *                 service:
 *                   type: string
 *                   example: auth-service
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'auth-service',
    timestamp: new Date().toISOString()
  });
});

/**
 * @swagger
 * /ready:
 *   get:
 *     summary: Readiness check endpoint
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is ready
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ready
 *                 service:
 *                   type: string
 *                 database:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       503:
 *         description: Service is not ready
 */
app.get('/ready', async (req, res) => {
  try {
    // Check database
    const db = await connectDB();
    await db.admin().ping();
    const dbStatus = 'connected';

    res.json({
      status: 'ready',
      service: 'auth-service',
      database: dbStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: 'not_ready',
      service: 'auth-service',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Routes
app.use('/auth', loginRateLimiter, authRoutes);
app.use('/roles', roleRoutes);
app.use('/users', userRoutes);
app.use('/organizations', organizationRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// Start server
const PORT = config.port;

async function startServer() {
  try {
    await connectDB();

    // Auto-initialize databases and seed users
    await autoInitializeDatabases();

    // Check Redis status (without connecting)
    const redisStatus = await checkRedisStatus();

    app.listen(PORT, () => {
      console.log(`🚀 Auth Service running on port ${PORT}`);
      console.log(`📊 Redis: ${redisStatus ? '✅ Running' : '❌ Not running'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await closeDB();
  await closeRedis();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await closeDB();
  await closeRedis();
  process.exit(0);
});

export default app;

