import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';

import { buildOpenApi } from './docs/openapi.js';

import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { apiLimiter } from './middleware/rateLimit.js';
import apiRoutes from './routes/index.js';
import { ApiError } from './utils/ApiError.js';

/** Largest JSON body accepted. Images never come through the API (Cloudinary direct upload). */
export const JSON_BODY_LIMIT = '100kb';

/**
 * Origins of a Netlify site's deploy previews, e.g. https://deploy-preview-42--loop-book.netlify.app
 * for the frontend https://loop-book.netlify.app. Only that one site's previews match: Netlify
 * site names are unique, so no other account can serve these addresses. Takes the first
 * https://<site>.netlify.app address among the frontend URLs; null when there is none
 * (localhost, a custom domain).
 */
export function deployPreviewPattern(clientUrls) {
  for (const url of [clientUrls ?? []].flat()) {
    const { protocol, hostname } = new URL(url);
    const site = /^([a-z0-9-]+)\.netlify\.app$/.exec(hostname)?.[1];
    if (protocol === 'https:' && site) {
      return new RegExp(`^https://deploy-preview-\\d+--${site}\\.netlify\\.app$`);
    }
  }
  return null;
}

/**
 * Only the frontend may call the API from a browser.
 * Requests without an Origin header (curl, server-to-server, health checks) are allowed,
 * and so are requests from the API's own origin (Swagger UI's "Try it out" at /api/docs)
 * and, when switched on, the frontend's Netlify deploy previews (previewPattern).
 * A browser request from any other site is refused with 403, which also stops other
 * sites from posting forms with the user's cookies.
 */
function corsOptions(allowedOrigins, ownOrigin, previewPattern) {
  return {
    origin(origin, callback) {
      if (
        !origin ||
        origin === ownOrigin ||
        allowedOrigins.has(origin) ||
        previewPattern?.test(origin)
      )
        return callback(null, true);
      return callback(
        new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'This site is not allowed to use the API'),
      );
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  };
}

/**
 * Builds the Express app without starting a server,
 * so tests (Supertest) can import it directly.
 *
 * Express 5 passes rejected promises from async handlers to errorHandler on its own,
 * so routes can simply `throw` (or `await` something that throws); no wrapper needed.
 *
 * @param {object} [options]
 * @param {string|string[]} [options.clientUrls] frontend URLs allowed by CORS (env CLIENT_URL)
 * @param {boolean} [options.allowDeployPreviews] also allow the Netlify site's deploy previews (env ALLOW_DEPLOY_PREVIEWS)
 * @param {boolean} [options.trustProxy] true behind a host's proxy (Render) so req.ip is the real client
 * @param {boolean} [options.docsIncludeHidden] list the hidden admin routes in /api/docs (never in production)
 */
export function createApp({
  clientUrls,
  allowDeployPreviews = false,
  trustProxy = false,
  docsIncludeHidden = false,
} = {}) {
  const app = express();
  const urls = [clientUrls ?? []].flat();
  const allowedOrigins = new Set(urls.map((url) => new URL(url).origin));
  const previewPattern = allowDeployPreviews ? deployPreviewPattern(urls) : null;

  app.disable('x-powered-by');
  if (trustProxy) app.set('trust proxy', 1);

  app.use(helmet());
  app.use((req, res, next) =>
    cors(corsOptions(allowedOrigins, `${req.protocol}://${req.get('host')}`, previewPattern))(
      req,
      res,
      next,
    ),
  );
  app.use('/api/v1', apiLimiter);
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(cookieParser());

  app.use('/api/v1', apiRoutes);

  // API docs: Swagger UI at /api/docs, the raw spec at /api/docs/openapi.json.
  const spec = buildOpenApi({ includeHidden: docsIncludeHidden });
  app.get('/api/docs/openapi.json', (req, res) => res.json(spec));
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(spec, {
      customSiteTitle: 'Loopbook API docs',
      swaggerOptions: { persistAuthorization: true, deepLinking: true, tryItOutEnabled: false },
    }),
  );

  // Keep these two last.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
