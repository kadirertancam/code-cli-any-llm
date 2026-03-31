export const corsConfig = {
  // Configure CORS for development and production
  origin: (
    origin: string | undefined,
    callback: (error: Error | null, allow?: boolean) => void,
  ) => {
    const allowedOrigins = process.env.CAL_ALLOWED_ORIGINS?.split(',') || [
      'http://localhost:3000',
      'http://localhost:4200',
      'http://localhost:8080',
      'app://localhost', // For desktop apps
    ];

    // Allow requests with no origin (like mobile apps, Postman, CLI tools)
    // Note: This is intentional for non-browser clients but weakens CORS for browser contexts
    if (!origin) {
      return callback(null, true);
    }

    // In development, allow localhost origins only
    if (process.env.NODE_ENV === 'development') {
      try {
        const url = new URL(origin);
        if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
          return callback(null, true);
        }
      } catch {
        // Invalid origin URL, fall through to allowlist check
      }
    }

    // Check if the origin is allowed
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Allow subdomains of allowed origins (with proper boundary check)
    const isSubdomainAllowed = allowedOrigins.some((allowedOrigin) => {
      if (allowedOrigin.startsWith('*.')) {
        const domain = allowedOrigin.slice(1); // Keep the leading dot for boundary check
        return origin.endsWith(domain) || origin === `http${allowedOrigin.slice(1)}` || origin === `https${allowedOrigin.slice(1)}`;
      }
      return false;
    });

    if (isSubdomainAllowed) {
      return callback(null, true);
    }

    callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Allow-Origin',
    'Access-Control-Allow-Headers',
    'Access-Control-Allow-Methods',
    'x-api-key',
    'x-gemini-api-key',
  ],
  credentials: true,
  maxAge: 86400, // 24 hours
  optionsSuccessStatus: 200, // Some legacy browsers choke on 204
};
