/**
 * OpenAPI 3.1 description of the API, served at /api/docs.
 * Request bodies and query parameters are generated from the same Zod schemas the routes
 * validate with, so the docs can't drift from what the API accepts.
 *
 * The hidden admin area (/auth/admin/login, /admin/*) is left out in production:
 * documenting it publicly would reveal it. In development it is included.
 */
import { z } from 'zod';

import {
  actionsQuery,
  adminDesignsQuery,
  hideSchema,
  roleSchema,
  statsQuery,
  usersQuery,
} from '../validators/admin.validators.js';
import {
  adminLoginSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.validators.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validators.js';
import {
  createDesignSchema,
  createOriginalSchema,
  listDesignsQuery,
  updateDesignSchema,
  updateOriginalSchema,
} from '../validators/design.validators.js';
import {
  createRequestSchema,
  customRequestSchema,
  inboxQuery,
  mineQuery,
  progressSchema,
  statusChangeSchema,
  toDesignSchema,
} from '../validators/request.validators.js';
import { reviewDecisionSchema, reviewListQuery } from '../validators/review.validators.js';
import {
  listShopsQuery,
  offeringsSchema,
  updateShopSchema,
} from '../validators/shop.validators.js';
import { listFavouritesQuery } from '../validators/user.validators.js';

/** Zod → JSON Schema (OpenAPI 3.1 uses JSON Schema 2020-12 as is). */
function schema(zodSchema) {
  const { $schema, ...rest } = z.toJSONSchema(zodSchema, { io: 'input', unrepresentable: 'any' }); // eslint-disable-line no-unused-vars
  return rest;
}

const json = (zodSchema) => ({
  required: true,
  content: { 'application/json': { schema: schema(zodSchema) } },
});

/** Query parameters from a Zod object schema. */
function query(zodSchema) {
  const { properties = {}, required = [] } = schema(zodSchema);
  return Object.entries(properties).map(([name, s]) => ({
    name,
    in: 'query',
    required: required.includes(name),
    schema: s,
    ...(s.anyOf ? { style: 'form', explode: true } : {}),
  }));
}

const path = (name, description, extra = {}) => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', ...extra },
});
const ID = path('id', 'Database id', { pattern: '^[a-f0-9]{24}$' });
const SLUG = path('slug', 'Design slug, e.g. little-bee-amigurumi');
const DESIGN_ID = path('designId', 'Design id', { pattern: '^[a-f0-9]{24}$' });
const HANDLE = path('handle', 'Shop handle, e.g. meera-loops');

const ref = (name) => ({ $ref: `#/components/responses/${name}` });
const ok = (description, status = 200) => ({
  [status]: { $ref: '#/components/responses/Success', description },
});
const noContent = { 204: { description: 'Done; no body' } };

const errors = {
  validation: { 400: ref('ValidationError') },
  auth: { 401: ref('Unauthorized') },
  role: { 401: ref('Unauthorized'), 403: ref('Forbidden') },
  notFound: { 404: ref('NotFound') },
  conflict: { 409: ref('Conflict') },
  limited: { 429: ref('TooManyRequests') },
};

const signedIn = [{ bearerAuth: [] }];

/** One operation. `roles` is shown in the summary so the UI reads "who can call this". */
function op({ tag, summary, description, roles, params = [], body, responses, security }) {
  return {
    tags: [tag],
    summary: roles ? `${summary} (${roles})` : summary,
    ...(description ? { description } : {}),
    ...(params.length ? { parameters: params } : {}),
    ...(body ? { requestBody: body } : {}),
    ...(security ?? (roles && roles !== 'public' ? { security: signedIn } : { security: [] })),
    responses: { ...responses, 500: ref('ServerError') },
  };
}

function publicPaths() {
  return {
    '/health': {
      get: op({ tag: 'Health', summary: 'Liveness check', responses: ok('The API is up') }),
    },

    // ---------- Auth ----------
    '/auth/register': {
      post: op({
        tag: 'Auth',
        summary: 'Create an account (customer or crocheter)',
        description:
          'Signs the new user in: returns an access token and sets the httpOnly refresh cookie. Admin accounts cannot be created through the API.',
        body: json(registerSchema),
        responses: {
          ...ok('Account created, signed in', 201),
          ...errors.validation,
          ...errors.conflict,
          ...errors.limited,
        },
      }),
    },
    '/auth/login': {
      post: op({
        tag: 'Auth',
        summary: 'Sign in',
        description:
          'Wrong email and wrong password give the same 401 message. 10 attempts per 15 minutes per IP.',
        body: json(loginSchema),
        responses: { ...ok('Signed in'), ...errors.validation, ...errors.auth, ...errors.limited },
      }),
    },
    '/auth/forgot-password': {
      post: op({
        tag: 'Auth',
        summary: 'Email a password reset link',
        description:
          'Gives the same answer whether or not the email has an account. The link opens `/reset-password#token=...` on the site and works once, for 30 minutes. 5 per hour per IP. 503 `EMAIL_UNAVAILABLE` when the API has no email service set up.',
        body: json(forgotPasswordSchema),
        responses: {
          ...ok('Sent, if the email has an account'),
          ...errors.validation,
          ...errors.limited,
          503: ref('ServerError'),
        },
      }),
    },
    '/auth/reset-password': {
      post: op({
        tag: 'Auth',
        summary: 'Set a new password with the emailed token',
        description:
          'Signs the user out everywhere; sign in again with the new password. An unknown, expired or used token gets 400 `RESET_LINK_INVALID`. 10 attempts per 15 minutes per IP.',
        body: json(resetPasswordSchema),
        responses: { ...ok('Password changed'), ...errors.validation, ...errors.limited },
      }),
    },
    '/auth/refresh': {
      post: op({
        tag: 'Auth',
        summary: 'New access token from the refresh cookie',
        description:
          'Rotates the refresh cookie. A reused (already rotated) cookie ends the session.',
        security: { security: [{ refreshCookie: [] }] },
        responses: { ...ok('New access token'), ...errors.auth },
      }),
    },
    '/auth/logout': {
      post: op({
        tag: 'Auth',
        summary: 'Sign out',
        security: { security: [{ refreshCookie: [] }] },
        responses: noContent,
      }),
    },
    '/auth/me': {
      get: op({
        tag: 'Auth',
        summary: 'The signed-in user',
        roles: 'signed in',
        responses: { ...ok('Current user'), ...errors.auth },
      }),
    },

    // ---------- Categories ----------
    '/categories': {
      get: op({
        tag: 'Categories',
        summary: 'All categories, in display order',
        responses: ok('Categories'),
      }),
      post: op({
        tag: 'Categories',
        summary: 'Add a category',
        roles: 'admin',
        body: json(createCategorySchema),
        responses: {
          ...ok('Created', 201),
          ...errors.validation,
          ...errors.role,
          ...errors.conflict,
        },
      }),
    },
    '/categories/{id}': {
      patch: op({
        tag: 'Categories',
        summary: 'Rename or reorder a category',
        roles: 'admin',
        params: [ID],
        body: json(updateCategorySchema),
        responses: {
          ...ok('Updated'),
          ...errors.validation,
          ...errors.role,
          ...errors.notFound,
          ...errors.conflict,
        },
      }),
      delete: op({
        tag: 'Categories',
        summary: 'Delete an unused category',
        roles: 'admin',
        params: [ID],
        responses: { ...noContent, ...errors.role, ...errors.notFound, ...errors.conflict },
      }),
    },

    // ---------- Designs: gallery ----------
    '/designs': {
      get: op({
        tag: 'Designs',
        summary: 'Gallery: search and filter published library designs',
        params: query(listDesignsQuery),
        responses: {
          ...ok('Design cards; meta has page, limit, total, pages, sort'),
          ...errors.validation,
        },
      }),
      post: op({
        tag: 'Designs',
        summary: 'Add a library design',
        roles: 'admin',
        description:
          'Images must be uploaded to Cloudinary first with a signature from POST /uploads/signature.',
        body: json(createDesignSchema),
        responses: {
          ...ok('Created', 201),
          ...errors.validation,
          ...errors.role,
          ...errors.conflict,
        },
      }),
    },
    '/designs/{slug}': {
      get: op({
        tag: 'Designs',
        summary: 'Design page',
        description:
          'Drafts and hidden designs are visible only to their owner and admins. Send a token to see your own.',
        params: [SLUG],
        security: { security: [{}, { bearerAuth: [] }] },
        responses: { ...ok('The design, with a preview of its make kit'), ...errors.notFound },
      }),
    },
    '/designs/{slug}/shops': {
      get: op({
        tag: 'Designs',
        summary: 'Who can make this design, cheapest first',
        description:
          "Listed shops offering it, with their price and delivery time. Empty for an original that isn't in the library: only its maker sells it.",
        params: [SLUG],
        responses: { ...ok('Shops with price and deliveryDays'), ...errors.notFound },
      }),
    },
    '/designs/{slug}/kit': {
      get: op({
        tag: 'Designs',
        summary: 'Make kit: video chapters and the full written pattern',
        description:
          "A crocheter's private original (403 PATTERN_PRIVATE) is only for its owner and admins.",
        params: [SLUG],
        security: { security: [{}, { bearerAuth: [] }] },
        responses: { ...ok('Video and pattern'), 403: ref('Forbidden'), ...errors.notFound },
      }),
    },
    '/designs/{id}': {
      patch: op({
        tag: 'Designs',
        summary: 'Edit a library design',
        roles: 'admin',
        params: [ID],
        body: json(updateDesignSchema),
        responses: {
          ...ok('Updated'),
          ...errors.validation,
          ...errors.role,
          ...errors.notFound,
          ...errors.conflict,
        },
      }),
      delete: op({
        tag: 'Designs',
        summary: 'Delete a library design',
        roles: 'admin',
        description: 'Refused (409 DESIGN_IN_USE) while orders or shops use it; hide it instead.',
        params: [ID],
        responses: { ...noContent, ...errors.role, ...errors.notFound, ...errors.conflict },
      }),
    },

    // ---------- Designs: crocheters' originals ----------
    '/designs/mine': {
      get: op({
        tag: 'My designs',
        summary: 'My original designs',
        roles: 'crocheter',
        responses: { ...ok('Designs with price, review state'), ...errors.role },
      }),
      post: op({
        tag: 'My designs',
        summary: 'Add an original design',
        roles: 'crocheter',
        description:
          'Live in your shop at once (unless saved as a draft), with the given price and delivery days. The video and pattern stay private unless patternPrivate is false.',
        body: json(createOriginalSchema),
        responses: { ...ok('Created', 201), ...errors.validation, ...errors.role },
      }),
    },
    '/designs/mine/{id}': {
      get: op({
        tag: 'My designs',
        summary: 'One of my designs, for the editor',
        roles: 'crocheter',
        params: [ID],
        responses: { ...ok('Full design'), ...errors.role, ...errors.notFound },
      }),
      patch: op({
        tag: 'My designs',
        summary: 'Edit my design',
        roles: 'crocheter',
        description:
          'Editing a design shared with the library sends it back for review (changing only status or patternPrivate does not). Library designs cannot make their pattern private.',
        params: [ID],
        body: json(updateOriginalSchema),
        responses: {
          ...ok('Updated'),
          ...errors.validation,
          ...errors.role,
          ...errors.notFound,
          ...errors.conflict,
        },
      }),
      delete: op({
        tag: 'My designs',
        summary: 'Delete my design',
        roles: 'crocheter',
        params: [ID],
        responses: { ...noContent, ...errors.role, ...errors.notFound, ...errors.conflict },
      }),
    },
    '/designs/mine/{id}/share': {
      post: op({
        tag: 'My designs',
        summary: 'Share with the library (goes to admin review)',
        roles: 'crocheter',
        params: [ID],
        responses: {
          ...ok('Now pending review'),
          ...errors.validation,
          ...errors.role,
          ...errors.notFound,
          ...errors.conflict,
        },
      }),
    },

    // ---------- Uploads ----------
    '/uploads/signature': {
      post: op({
        tag: 'Uploads',
        summary: 'Signature for a direct upload to Cloudinary',
        roles: 'admin, crocheter',
        description:
          'The browser uploads the image straight to Cloudinary, then sends the returned url and publicId to the API.',
        responses: {
          ...ok('Upload URL, signature, folder, allowed formats, max bytes'),
          ...errors.role,
          ...errors.limited,
        },
      }),
    },

    // ---------- Shops ----------
    '/shops': {
      get: op({
        tag: 'Shops',
        summary: 'Shops ready to take orders',
        description:
          'Shops with a design showing or custom orders open, and a WhatsApp number or Instagram handle. Shops that switched `listed` off are left out; their link still works.',
        params: query(listShopsQuery),
        responses: {
          ...ok('Shop cards; meta has page, limit, total, pages'),
          ...errors.validation,
        },
      }),
    },
    '/shops/me': {
      get: op({
        tag: 'Shops',
        summary: 'My shop (null before setup)',
        roles: 'crocheter',
        responses: { ...ok('Shop settings and offerings'), ...errors.role },
      }),
      patch: op({
        tag: 'Shops',
        summary: 'Set up or update my shop',
        roles: 'crocheter',
        description: 'The first save needs a handle. null clears a field.',
        body: json(updateShopSchema),
        responses: { ...ok('Saved'), ...errors.validation, ...errors.role, ...errors.conflict },
      }),
    },
    '/shops/me/offerings': {
      put: op({
        tag: 'Shops',
        summary: 'Replace the designs my shop offers, with prices',
        roles: 'crocheter',
        body: json(offeringsSchema),
        responses: { ...ok('Saved offerings'), ...errors.validation, ...errors.role },
      }),
    },
    '/shops/{handle}': {
      get: op({
        tag: 'Shops',
        summary: 'Public shop page',
        params: [HANDLE],
        responses: { ...ok('Shop with the designs it offers'), ...errors.notFound },
      }),
    },
    '/shops/{handle}/requests': {
      post: op({
        tag: 'Requests',
        summary: 'Send a request for a design (no account needed)',
        description:
          "Returns the tracking code and a ready WhatsApp message. 10 per hour per IP. A resend within 2 minutes returns the first request. Sent with a customer's access token, it also appears in GET /requests/mine; an expired token gets 401 TOKEN_EXPIRED.",
        params: [HANDLE],
        body: json(createRequestSchema),
        responses: {
          ...ok('Request sent', 201),
          ...errors.validation,
          ...errors.notFound,
          ...errors.limited,
        },
      }),
    },
    '/shops/{handle}/custom-requests': {
      post: op({
        tag: 'Requests',
        summary: 'Send a custom order with up to 3 reference photos',
        description:
          'multipart/form-data (or JSON without photos). Photos: field "photos", up to 3, 5 MB each, jpg/png/webp (checked by content). 413 if a file is too large; 409 CUSTOM_CLOSED if the shop takes no custom orders. A signed-in customer\'s request also appears in GET /requests/mine.',
        params: [HANDLE],
        body: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                ...schema(customRequestSchema),
                properties: {
                  ...schema(customRequestSchema).properties,
                  photos: {
                    type: 'array',
                    maxItems: 3,
                    items: { type: 'string', format: 'binary' },
                  },
                },
              },
            },
            'application/json': { schema: schema(customRequestSchema) },
          },
        },
        responses: {
          ...ok('Request sent', 201),
          ...errors.validation,
          ...errors.notFound,
          ...errors.conflict,
          413: ref('TooLarge'),
          ...errors.limited,
          502: { description: 'Photo upload failed; nothing was saved' },
        },
      }),
    },

    '/requests/mine': {
      get: op({
        tag: 'Requests',
        summary: 'Requests I sent',
        roles: 'signed in',
        description:
          'Newest first. Only requests sent while signed in as a customer; guests follow theirs by tracking code.',
        params: query(mineQuery),
        responses: {
          ...ok(
            'Requests with design (or description for custom ones), shop, status and trackingCode; meta has page, limit, total, pages',
          ),
          ...errors.validation,
          ...errors.auth,
        },
      }),
    },

    // ---------- Tracking ----------
    '/track/{code}': {
      get: op({
        tag: 'Requests',
        summary: "Customer's tracking page",
        description:
          'Unknown and malformed codes both give 404. Payment details appear once the crocheter accepts.',
        params: [path('code', 'Tracking code, e.g. rq-1001-ab3k9xyz')],
        responses: { ...ok('Status, steps, timeline, contact links'), ...errors.notFound },
      }),
    },

    // ---------- Favourites ----------
    '/users/me/favourites': {
      get: op({
        tag: 'Favourites',
        summary: 'My saved designs',
        roles: 'signed in',
        description:
          'Design cards, most recently saved first. Drafts and hidden designs are left out (they stay saved and come back if published again). GET /auth/me also lists the ids of every saved design.',
        params: query(listFavouritesQuery),
        responses: {
          ...ok('Design cards; meta has page, limit, total, pages'),
          ...errors.validation,
          ...errors.auth,
        },
      }),
    },
    '/users/me/favourites/{designId}': {
      post: op({
        tag: 'Favourites',
        summary: 'Save a design',
        roles: 'signed in',
        description:
          'Only published designs can be saved. Saving one that is already saved changes nothing. 409 FAVOURITES_FULL after 500 saved designs.',
        params: [DESIGN_ID],
        responses: {
          ...ok("{ designId, saved: true, favourites } (the design's new count)"),
          ...errors.validation,
          ...errors.auth,
          ...errors.notFound,
          ...errors.conflict,
        },
      }),
      delete: op({
        tag: 'Favourites',
        summary: 'Remove a saved design',
        roles: 'signed in',
        description: 'Removing a design that is not saved changes nothing.',
        params: [DESIGN_ID],
        responses: {
          ...ok('{ designId, saved: false, favourites }'),
          ...errors.validation,
          ...errors.auth,
        },
      }),
    },

    // ---------- Inbox ----------
    '/requests/inbox': {
      get: op({
        tag: 'Inbox',
        summary: 'My requests',
        roles: 'crocheter',
        params: query(inboxQuery),
        responses: {
          ...ok(
            'Requests; meta.counts per status and group. Custom orders carry madeDesign ({ id, title, status }) once turned into a design',
          ),
          ...errors.validation,
          ...errors.role,
        },
      }),
    },
    '/requests/{id}': {
      get: op({
        tag: 'Inbox',
        summary: 'One request',
        roles: 'crocheter',
        params: [ID],
        responses: {
          ...ok('Request with contact and next steps'),
          ...errors.role,
          ...errors.notFound,
        },
      }),
    },
    '/requests/{id}/status': {
      patch: op({
        tag: 'Inbox',
        summary: 'Move a request to its next status',
        roles: 'crocheter',
        description:
          'sent → accepted | declined; accepted → paid | cancelled; paid → in_progress | cancelled; in_progress → shipped | cancelled; shipped → finished. Accepting a custom request needs price and agreedDate.',
        params: [ID],
        body: json(statusChangeSchema),
        responses: {
          ...ok('Updated'),
          ...errors.validation,
          ...errors.role,
          ...errors.notFound,
          ...errors.conflict,
        },
      }),
    },
    '/requests/{id}/progress': {
      get: op({
        tag: 'Inbox',
        summary: 'Rows done so far',
        roles: 'crocheter',
        params: [ID],
        responses: { ...ok('Completed row keys'), ...errors.role, ...errors.notFound },
      }),
      patch: op({
        tag: 'Inbox',
        summary: 'Tick or untick pattern rows',
        roles: 'crocheter',
        description: 'Row keys are "<section title>-<row label>", e.g. "Body-R3".',
        params: [ID],
        body: json(progressSchema),
        responses: {
          ...ok('Completed row keys'),
          ...errors.validation,
          ...errors.role,
          ...errors.notFound,
          ...errors.conflict,
        },
      }),
    },
    '/requests/{id}/to-design': {
      post: op({
        tag: 'Inbox',
        summary: 'Turn a finished custom order into a draft original design',
        roles: 'crocheter',
        params: [ID],
        body: json(toDesignSchema),
        responses: {
          ...ok('Draft design', 201),
          ...errors.validation,
          ...errors.role,
          ...errors.notFound,
          ...errors.conflict,
        },
      }),
    },
  };
}

function hiddenPaths() {
  const admin = (args) =>
    op({
      tag: 'Admin (hidden)',
      roles: 'admin',
      ...args,
      responses: {
        ...args.responses,
        404: { description: 'Shown to everyone who is not an admin' },
      },
    });
  return {
    '/auth/admin/login': {
      post: op({
        tag: 'Admin (hidden)',
        summary: 'Admin sign-in with password and authenticator code',
        description:
          '5 attempts per 15 minutes. The session ends after 8 hours and is never remembered.',
        body: json(adminLoginSchema),
        responses: { ...ok('Signed in'), ...errors.validation, ...errors.auth, ...errors.limited },
      }),
    },
    '/admin/stats': {
      get: admin({
        summary: 'Dashboard numbers',
        params: query(statsQuery),
        responses: ok('Counts, top designs, requests per week'),
      }),
    },
    '/admin/users': {
      get: admin({
        summary: 'Users',
        params: query(usersQuery),
        responses: ok('Users; meta has paging'),
      }),
    },
    '/admin/users/{id}/role': {
      patch: admin({
        summary: 'Change a user between customer and crocheter',
        params: [ID],
        body: json(roleSchema),
        responses: {
          ...ok('Updated'),
          ...errors.validation,
          403: ref('Forbidden'),
          ...errors.conflict,
        },
      }),
    },
    '/admin/designs': {
      get: admin({
        summary: 'All designs for the admin table',
        description:
          'Drafts, hidden designs and originals included. q searches title and slug; ' +
          'status=review lists originals waiting for a decision.',
        params: query(adminDesignsQuery),
        responses: { ...ok('Designs; meta has paging'), ...errors.validation },
      }),
    },
    '/admin/designs/{id}': {
      get: admin({
        summary: 'One design with its video and pattern, for the design editor',
        description: 'Any status. Stored shape: video.youtubeId, chapters and sections in seconds.',
        params: [ID],
        responses: { ...ok('The design'), ...errors.notFound },
      }),
    },
    '/admin/designs/{id}/hide': {
      patch: admin({
        summary: 'Hide (with a reason) or unhide any design',
        params: [ID],
        body: json(hideSchema),
        responses: { ...ok('Updated'), ...errors.validation, ...errors.conflict },
      }),
    },
    '/admin/reviews': {
      get: admin({
        summary: 'Originals shared with the library',
        params: query(reviewListQuery),
        responses: ok('Review queue'),
      }),
    },
    '/admin/reviews/{id}': {
      patch: admin({
        summary: 'Approve or reject (with a reason)',
        params: [ID],
        body: json(reviewDecisionSchema),
        responses: { ...ok('Decided'), ...errors.validation, ...errors.conflict },
      }),
    },
    '/admin/actions': {
      get: admin({
        summary: 'Admin action log',
        params: query(actionsQuery),
        responses: ok('Log entries; meta has paging'),
      }),
    },
  };
}

const errorBody = (example) => ({
  'application/json': {
    schema: { $ref: '#/components/schemas/Error' },
    example: { success: false, error: example },
  },
});

/** The whole spec. `includeHidden` adds the admin area (development only). */
export function buildOpenApi({ includeHidden = false, serverUrl = '/api/v1' } = {}) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Loopbook API',
      version: '1.0.0',
      description:
        "Crochet design library: a public gallery, crocheters' shops and inboxes, and order tracking.\n\n" +
        'Every response is `{ success: true, data, meta? }` or `{ success: false, error: { code, message, fields? } }`.\n\n' +
        'Sign in with POST /auth/login and use the returned `accessToken` as a Bearer token (it lasts 15 minutes; POST /auth/refresh gets a new one).',
    },
    servers: [{ url: serverUrl }],
    tags: [
      { name: 'Health' },
      { name: 'Auth' },
      { name: 'Designs', description: 'Public gallery and design pages; library designs' },
      { name: 'My designs', description: "Crocheters' own original designs" },
      { name: 'Categories' },
      { name: 'Uploads' },
      { name: 'Shops' },
      { name: 'Requests', description: 'Ordering without an account, and tracking' },
      { name: 'Inbox', description: "A crocheter's requests" },
      { name: 'Favourites', description: 'Saved designs, for any signed-in account' },
      ...(includeHidden
        ? [{ name: 'Admin (hidden)', description: 'Not in the production docs' }]
        : []),
    ],
    paths: { ...publicPaths(), ...(includeHidden ? hiddenPaths() : {}) },
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        refreshCookie: { type: 'apiKey', in: 'cookie', name: 'refreshToken' },
      },
      schemas: {
        Success: {
          type: 'object',
          required: ['success', 'data'],
          properties: { success: { const: true }, data: {}, meta: { type: 'object' } },
        },
        Error: {
          type: 'object',
          required: ['success', 'error'],
          properties: {
            success: { const: false },
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code: { type: 'string', examples: ['VALIDATION_ERROR', 'NOT_FOUND'] },
                message: { type: 'string' },
                fields: {
                  type: 'object',
                  additionalProperties: { type: 'string' },
                  description: 'Per-field messages for 400s',
                },
              },
            },
          },
        },
      },
      responses: {
        Success: {
          description: 'OK',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Success' } } },
        },
        ValidationError: {
          description: 'Some fields are invalid',
          content: errorBody({
            code: 'VALIDATION_ERROR',
            message: 'Some fields are invalid',
            fields: { email: 'Enter a valid email address' },
          }),
        },
        Unauthorized: {
          description: 'Not signed in, or the token expired',
          content: errorBody({ code: 'UNAUTHORIZED', message: 'Please sign in' }),
        },
        Forbidden: {
          description: 'Signed in, but not allowed',
          content: errorBody({ code: 'FORBIDDEN', message: 'You do not have access to this' }),
        },
        NotFound: {
          description: 'Not found',
          content: errorBody({ code: 'NOT_FOUND', message: 'Design not found' }),
        },
        Conflict: {
          description: 'Conflicts with the current state (see error.code)',
          content: errorBody({
            code: 'INVALID_TRANSITION',
            message: 'This request is accepted. Next it can be: paid or cancelled',
          }),
        },
        TooLarge: {
          description: 'A file or body is too large',
          content: errorBody({
            code: 'PAYLOAD_TOO_LARGE',
            message: 'Each photo can be at most 5 MB',
          }),
        },
        TooManyRequests: {
          description: 'Rate limit reached; see the Retry-After header',
          content: errorBody({ code: 'TOO_MANY_REQUESTS', message: 'Too many requests' }),
        },
        ServerError: {
          description: 'Unexpected error',
          content: errorBody({
            code: 'INTERNAL_ERROR',
            message: 'Something went wrong. Please try again.',
          }),
        },
      },
    },
  };
}
