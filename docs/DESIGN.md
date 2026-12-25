# Loopbook — Project Design

> Working name: **Loopbook** (rename freely). A place where customers pick crochet designs from pictures, and crocheters get everything they need to make them: a YouTube tutorial, a written stitch pattern, materials, and a row tracker.

---

## 1. The idea in one paragraph

A **customer** browses a picture gallery of crochet designs (amigurumi, bags, tops, blankets…), picks one, chooses options (colour, size, notes) and **sends a request**. A **crocheter** sees the request in their inbox, clicks it, and gets the full "make kit" for that design: an embedded **YouTube tutorial**, the **written stitch pattern**, materials list, hook size and an interactive **row counter**. An **admin** uploads and manages all designs (images, YouTube link, pattern, materials) from a separate admin area.

### Who uses it

| Role | What they do |
|---|---|
| **Customer** | Browse and search designs, save favourites, send a request for a design, track its status |
| **Crocheter** | Accept requests, open the make kit (video + pattern), track rows, update status to done |
| **Admin** | Upload designs (images, YT link, pattern), manage categories, users and requests, see stats |

> Alternate reading: if "customer" and "crocheter" are the same person (someone who just wants to find a pattern), the request step simply becomes "Save to my projects" and everything else stays the same. The design below supports both: the gallery and make kit are public; requests are an extra layer.

---

## 2. Core user flows

### Flow A — Customer picks and sends a design
1. Lands on Home → sees featured designs and categories
2. Opens **Gallery** → filters by category, difficulty, yarn weight, time
3. Clicks a design card → **Design page** (photos, difficulty, materials, preview)
4. Clicks **Request this design** → picks colour, size, notes → sends
5. Sees the request in **My Requests** with a status timeline: `Sent → Accepted → In progress → Finished`

### Flow B — Crocheter makes it
1. Logs in → **Inbox** of open requests
2. Clicks a request → **Accept**
3. Opens the **Make kit**:
   - Embedded YouTube tutorial (with chapter timestamps)
   - Written pattern, split into sections and rows
   - Tap a row to mark it done; the row counter saves progress
   - Stitch abbreviations show a tooltip (e.g. *sc = single crochet*)
4. Marks the request **Finished** (optionally uploads a photo of the finished piece)

### Flow C — Admin uploads a design
1. Logs in to **/admin**
2. **New design** form: title, category, difficulty, images (drag & drop, multiple), YouTube URL, materials, hook size, yarn weight, written pattern (section → rows editor), tags
3. Save as **Draft** or **Publish**
4. Manage requests, users, categories; see a small analytics dashboard

---

## 2b. How customers reach the right crocheter

**With a shop link** (the main way): each crocheter brings their own customers (from Instagram, WhatsApp, word of mouth) using **their own shop link**. Chat and payment stay where the crocheter already talks to customers. The site only handles *choosing the design* and *tracking the order*.

**Without a link**, the customer chooses a crocheter first. Both ways end on that crocheter's offer:
- **Crocheter first:** `/crocheters` lists the shops, and picking one opens it
- **Design first:** a library design lists who can make it, with each crocheter's price and delivery time

Rules for both lists:
- A shop is listed when it has a design showing or takes custom orders, and has a WhatsApp number or Instagram handle
- Crocheters can switch "Show my shop in the list" off; their link keeps working
- Originals that aren't in the library are only sold in their maker's shop
- A shared link (`/c/:handle` or `/designs/:slug?shop=handle`) never offers other crocheters

### Step by step (with a shop link)
1. **Crocheter signs up** and picks a handle → gets a shop link: `loop-book.netlify.app/c/priya`
2. Crocheter adds **contact details** to their profile: WhatsApp number and/or Instagram handle, plus a UPI ID or payment note (shown only after a request is sent)
3. Crocheter **chooses which designs they offer** from the shared library and can set their own price and delivery time for each
4. Crocheter puts the shop link in their **Instagram bio** (or sends it in DMs)
5. **Customer opens the link** → sees only that crocheter's designs, with prices. No account needed
6. Customer picks a design → fills a short form: name, WhatsApp number or Instagram handle, colour, size, notes → **Send request**
7. The request goes **only to that crocheter** (the shop link decides who). The customer gets a **tracking link** (`/track/RQ-1042-x7k2`) to bookmark
8. The confirmation screen shows a **"Continue on WhatsApp"** button (and an Instagram option) that opens a chat with the crocheter, with a pre-filled message:
   > "Hi Priya! I just requested *Honey Bear Amigurumi* (pink, standard). Request RQ-1042: loop-book.netlify.app/track/RQ-1042-x7k2"
9. **Conversation happens on WhatsApp/Instagram**, where both people already are. No chat system to build
10. **Payment happens off-site**: the crocheter shares their UPI ID or QR in the chat; the customer pays there
11. Crocheter updates the request in their inbox: `Sent → Accepted → Paid → In progress → Shipped / Ready → Finished`. They tick "Paid" themselves after checking their UPI app
12. Customer opens the tracking link anytime to see the status, no login needed

### Why this works for v1
- No customer accounts, no chat, no payment gateway, no matching algorithm
- Fits how small crochet businesses already sell (Instagram + WhatsApp + UPI)
- The crocheter's link means a request can never go to the wrong person

### Later (talk about these in interviews as "next steps")
- **Filters on the list of crocheters** (city, price) once there are enough shops to need them
- **In-app chat** (Socket.IO) to keep everything in one place
- **Online payments** with Razorpay or Stripe, including a deposit before work starts
- **Reviews and ratings** after an order is finished
- **WhatsApp/email notifications** when the status changes

---

## 2c. Crocheters' own designs and custom orders

A shop can now hold three kinds of things:

| Kind | Who made the design | Example |
|---|---|---|
| **Library design** | Admin uploaded it; any crocheter can offer it | Honey Bear Amigurumi |
| **Original design** | The crocheter invented it and uploaded it | "Priya's Mango Bunny" |
| **Custom order** | Nobody yet: the customer describes it with reference photos | "A bear like this photo, but in my dog's colours" |

### A. Crocheter uploads their own design
1. In the dashboard, **My designs → New design**: a simpler version of the admin form
2. **Required:** photos, title, category, price, delivery days. **Optional:** YouTube link, written pattern, materials
3. **Choose who can see it:**
   - **Only my shop** (default): goes live right away, shows an **"Original by Priya"** badge
   - **Share with the library**: goes to the admin's review queue; once approved, other crocheters can offer it too, always credited to Priya
4. **The pattern stays private by default.** Customers only see photos, price and details. The video and written pattern are visible only to the owner, unless they share the design with the library
5. The admin can hide any design that breaks the rules (copied work, wrong photos)

**Why the review step:** anything shown to every crocheter needs a check. Shop-only designs don't, because each crocheter answers for their own shop.

### B. Customer asks for something custom
1. The crocheter turns on **"Accepting custom orders"** in My shop and can set a starting price (e.g. "Custom pieces from ₹600")
2. The shop shows a **"Request something custom"** card next to the designs
3. The customer fills a short form:
   - What they want, in their own words
   - **Up to 3 reference photos** (5 MB each, jpg/png/webp) and/or a link (Pinterest, Instagram post)
   - Size, colours, budget range, needed-by date (optional)
   - Name + WhatsApp/Instagram (still no account)
4. The request reaches only that crocheter, marked **Custom**, with the photos shown large
5. The customer gets the same tracking link and the **"Continue on WhatsApp"** message, which now includes the reference photos' links
6. **Price is agreed in the chat.** When the crocheter accepts, they type the **agreed price and delivery date**, so both sides have a record on the tracking page
7. From there it follows the normal steps: Paid → Being made → Shipped → Delivered
8. **Bonus:** after delivering, the crocheter can tap **"Turn into a design"** to list the finished piece as a new original design in their shop

### How the status flow differs
| Step | Normal request | Custom request |
|---|---|---|
| 1 | Sent | Sent (with references) |
| 2 | Accepted (price already known) | Accepted **with agreed price + date** |
| 3 → 6 | Paid → Being made → Shipped → Delivered | same |

### Upload safety (customers have no account)
- Reference photos are uploaded through your API (or with a short-lived signature from it) into a separate Cloudinary folder, e.g. `loopbook/refs/`
- Rate-limit the custom request endpoint per IP, check file type and size on the server, and allow at most 3 files
- Delete reference photos automatically some time after the order is delivered or declined (e.g. 60 days), so storage stays inside the free tier

### Later
- Crocheter sends a **quote on the site** and the customer taps **Accept quote** on the tracking page
- **Sell the pattern itself** (PDF download) for original designs
- Several crocheters can **bid** on one custom request on a public request board

---

## 3. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | **React + Vite** | Fast dev server, simple build |
| State | **Redux Toolkit + RTK Query** | Slices for UI/auth state, RTK Query for API calls with caching |
| Routing | React Router | Public, crocheter and admin route groups |
| Styling | Tailwind CSS or CSS Modules | Your pick; Tailwind is quickest |
| Forms | React Hook Form + Zod | Validation shared in spirit with backend |
| Backend | **Node.js + Express** | REST API |
| Database | **MongoDB Atlas** (free M0 cluster) + Mongoose | Flexible schema fits patterns with nested sections/rows |
| Image storage | **Cloudinary** (free tier) | Free storage + on-the-fly resizing/WebP; signed direct uploads from the browser |
| Auth | JWT (access token + httpOnly refresh cookie), bcrypt | Role-based access: customer / crocheter / admin |
| Frontend hosting | **Netlify** | As requested |
| Backend hosting | **Render** (free web service, `render.yaml` Blueprint) | Sleeps after 15 min idle; Koyeb stopped taking new services, Railway / Fly.io need a card or paid plan |
| Email | Brevo free tier (HTTP API) | Password reset links; later perhaps "Your request was accepted" emails |

**Image storage alternatives:** ImageKit (free tier, similar to Cloudinary), Firebase Storage, Supabase Storage. Cloudinary is the most common in portfolios and has the best image transforms.

---

## 4. System architecture

```
 ┌──────────────────────┐        HTTPS / JSON        ┌───────────────────────┐
 │  React (Vite) SPA    │ ─────────────────────────▶ │  Express API          │
 │  Netlify             │ ◀───────────────────────── │  Render               │
 │  Redux + RTK Query   │                            │  JWT auth, RBAC, Zod  │
 └─────────┬────────────┘                            └──────────┬────────────┘
           │ 1. ask API for a signed upload                     │ Mongoose
           │ 2. upload image directly                           ▼
           ▼                                         ┌───────────────────────┐
 ┌──────────────────────┐                            │  MongoDB Atlas (M0)   │
 │  Cloudinary          │                            │  users, designs,      │
 │  images (CDN, WebP)  │                            │  requests, categories │
 └──────────────────────┘                            └───────────────────────┘
           ▲
           │ YouTube videos are embedded by ID (no storage needed)
```

**Signed direct upload** (impressive and efficient): the admin's browser asks the API for a short-lived Cloudinary signature, uploads the image straight to Cloudinary, then sends only the returned URL + `publicId` to the API. The server never handles large files.

---

## 5. Data model (MongoDB collections)

### `users`
| Field | Type | Notes |
|---|---|---|
| name | String | |
| email | String | unique, indexed |
| passwordHash | String | bcrypt |
| passwordChangedAt | Date | set by a password reset; older access tokens stop working |
| role | `customer` \| `crocheter` \| `admin` | default `customer` |
| avatar | { url, publicId } | optional |
| favourites | [ObjectId → designs] | |
| createdAt | Date | |

### `passwordResets` (one per emailed link)
| Field | Type | Notes |
|---|---|---|
| user | ObjectId → users | customers and crocheters only; admins use the `create-admin` script |
| tokenHash | String | SHA-256 of the token in the link; the token itself is never stored |
| expiresAt | Date | 30 minutes; TTL index deletes it. Also deleted when used |

### `crocheterProfiles` (one per crocheter)
| Field | Type | Notes |
|---|---|---|
| user | ObjectId → users | unique |
| handle | String | unique, used in the shop link `/c/:handle` |
| displayName, bio, city | String | |
| listed | Boolean | default true; off = only people with the link find the shop |
| whatsapp | String | for the "Continue on WhatsApp" button (`wa.me/<number>?text=...`) |
| custom | { accepting: Boolean, startingPrice: Number, note: String } | "Request something custom" settings |
| instagram | String | handle, for the Instagram link |
| paymentNote | String | e.g. "UPI: priya@okaxis", shown after a request is sent |
| offerings | [{ design: ObjectId, price: Number, deliveryDays: Number, active: Boolean }] | designs this crocheter makes |

### `categories`
| Field | Type | Notes |
|---|---|---|
| name | String | e.g. Amigurumi, Bags, Tops, Blankets, Accessories, Home decor |
| slug | String | unique |
| order | Number | display order |

### `designs`
| Field | Type | Notes |
|---|---|---|
| title, slug | String | slug unique |
| description | String | |
| images | [{ url, publicId, alt }] | first = cover |
| category | ObjectId → categories | |
| tags | [String] | e.g. "beginner", "gift", "summer" |
| difficulty | `beginner` \| `easy` \| `intermediate` \| `advanced` | |
| yarnWeight | String | e.g. "DK (3)", "Worsted (4)" |
| hookSize | String | e.g. "4.0 mm (G-6)" |
| materials | [{ item, quantity }] | yarn, stuffing, safety eyes… |
| estimatedHours | Number | |
| finishedSize | String | e.g. "12 cm tall" |
| video | { youtubeId, chapters: [{ seconds, label }] } | store the ID, not the full URL |
| pattern | see below | |
| terminology | `US` \| `UK` | which terms the pattern is written in |
| status | `draft` \| `published` \| `hidden` | `hidden` = taken down by admin |
| stats | { views, requests, favourites } | for analytics |
| createdBy | ObjectId → users | |
| owner | ObjectId → users \| null | null = library design (admin); set = a crocheter's original |
| visibility | `shop` \| `library` | `shop` = only the owner's shop; `library` = any crocheter can offer it |
| review | `none` \| `pending` \| `approved` \| `rejected` | for originals shared with the library |
| patternPrivate | Boolean | true by default for originals: only the owner sees the video + pattern |
| fromRequest | ObjectId → requests | set when made with "Turn into a design" |

**Pattern sub-document:**
```
pattern: {
  abbreviations: [{ code: "sc", meaning: "single crochet" }],
  sections: [
    { title: "Head", rows: [
        { label: "R1", text: "6 sc in magic ring", stitchCount: 6 },
        { label: "R2", text: "inc x6", stitchCount: 12 }
    ]},
    { title: "Body", rows: [...] }
  ],
  notes: "Work in continuous rounds; use a stitch marker."
}
```
Storing rows individually (instead of one big text block) is what makes the row tracker, stitch-count checks and video-chapter links possible.

### `requests` (orders)
| Field | Type | Notes |
|---|---|---|
| design | ObjectId → designs | |
| crocheter | ObjectId → users | set when the request is created, from the shop link |
| customer | { name, whatsapp, instagram } | no account needed in v1 |
| customerUser | ObjectId → users | the signed-in customer who sent it, for "My requests"; null for guests |
| trackingCode | String | random, unique; used in `/track/:code` |
| type | `design` \| `custom` | |
| price | Number | copied from the offering; for custom, the agreed price entered on accept |
| custom | { description, references: [{ url, publicId }], link, colours, budgetMin, budgetMax, neededBy, agreedDate } | only for `custom`; `design` is null |
| options | { colour, size, notes } | |
| status | `sent` \| `accepted` \| `paid` \| `in_progress` \| `shipped` \| `finished` \| `declined` \| `cancelled` | `paid` is ticked by the crocheter |
| timeline | [{ status, at, by }] | drives the status timeline UI |
| progress | { completedRows: [String] } | row labels done, e.g. "Head-R1" |
| finishedPhoto | { url, publicId } | optional |

**Indexes:** text index on `designs.title, description, tags` for search; compound index `{ category, difficulty, status }` for filters; `{ crocheter, status }` and `{ customerUser, createdAt }` on requests.

---

## 6. REST API (backend)

Base URL: `/api/v1`

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | /auth/register | public | Create account |
| POST | /auth/login | public | Get access token + refresh cookie |
| POST | /auth/admin/login | public (hidden, strict rate limit) | Admin sign-in with password + 6-digit authenticator code |
| POST | /auth/forgot-password | public (strict rate limit) | Email a one-time reset link (30 minutes); same answer for every email |
| POST | /auth/reset-password | public (rate limited) | Set a new password with the emailed token; ends all sessions |
| POST | /auth/refresh | public | New access token |
| POST | /auth/logout | logged in | Clear refresh cookie |
| GET | /auth/me | logged in | Current user |
| GET | /designs | public | List with `?q=&category=&difficulty=&page=&sort=` |
| GET | /designs/:slug | public | Design page (cover, materials, preview) |
| GET | /designs/:slug/kit | crocheter, admin | Full make kit: video + full pattern |
| POST | /designs | admin | Create |
| PATCH | /designs/:id | admin | Update |
| DELETE | /designs/:id | admin | Delete (also removes Cloudinary images) |
| GET | /categories | public | List |
| POST/PATCH/DELETE | /categories(/:id) | admin | Manage |
| POST | /uploads/signature | admin | Cloudinary signed-upload params |
| GET | /shops | public | Shops taking orders, for customers without a link (paged) |
| GET | /designs/:slug/shops | public | Who can make a library design, cheapest first |
| GET | /shops/:handle | public | Crocheter's shop: profile + offered designs with prices |
| GET/PATCH | /shops/me | crocheter | Edit own profile, contact details, payment note |
| PUT | /shops/me/offerings | crocheter | Choose designs, price, delivery days |
| POST | /shops/:handle/requests | public | Send a request to that crocheter (no login; rate-limited) |
| POST | /shops/:handle/custom-requests | public | Custom request with up to 3 reference photos (multipart; rate-limited) |
| GET | /track/:code | public | Request status for the customer |
| GET | /requests/mine | logged in | Requests I sent while signed in as a customer, newest first |
| GET/POST | /designs/mine | crocheter | List / create my original designs |
| PATCH/DELETE | /designs/mine/:id | crocheter | Edit / delete my original design |
| POST | /designs/mine/:id/share | crocheter | Send to the library review queue |
| POST | /requests/:id/to-design | crocheter | "Turn into a design" from a delivered custom order |
| GET | /admin/reviews | admin | Originals waiting for review |
| PATCH | /admin/reviews/:id | admin | Approve / reject (with a reason) |
| PATCH | /admin/designs/:id/hide | admin | Take down a design |
| GET | /requests/inbox | crocheter | Requests sent to me |
| PATCH | /requests/:id/status | crocheter | accept / decline / paid / in_progress / shipped / finished |
| PATCH | /requests/:id/progress | crocheter | Save completed rows |
| POST/DELETE | /users/me/favourites/:designId | logged in | Favourite toggle |
| GET | /admin/stats | admin | Counts, top designs, requests per week |
| GET | /admin/users | admin | List users, change role |

**Response shape** (keep it consistent):
```
{ "success": true, "data": {...}, "meta": { "page": 1, "total": 42 } }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "fields": {...} } }
```

---

## 7. Frontend pages & routes

| Route | Page | Access |
|---|---|---|
| `/` | Home: hero, how it works, categories, newest designs, a few crocheters, invitation for makers (sections with nothing to show are left out) | public |
| `/designs` | Gallery with filters, search, infinite scroll | public |
| `/designs/:slug` | Design page | public |
| `/designs/:slug/kit` | Make kit (video + pattern + row tracker) | crocheter |
| `/login`, `/register` | Customer and crocheter sign-in / sign-up (choose "I am a customer / crocheter") | public |
| `/forgot-password` | Ask for a password reset email | public |
| `/reset-password#token=…` | Choose a new password, from the emailed link | public |
| `/admin/login` | Admin sign-in (not linked from anywhere) | public URL, hidden |
| `/crocheters` | Choose a crocheter, for customers without a shop link | public |
| `/c/:handle` | Crocheter's shop (the Instagram bio link) | public |
| `/track/:code` | Request status + "Continue on WhatsApp" | public |
| `/shop/settings` | Crocheter profile, contact, payment note, offerings, custom-order settings | crocheter |
| `/c/:handle/custom` | "Request something custom" form | public |
| `/shop/designs`, `/shop/designs/new` | My original designs + editor | crocheter |
| `/admin/reviews` | Review queue for originals shared with the library | admin |
| `/me/favourites` | Saved designs | logged in |
| `/me/requests` | My requests: the ones sent while signed in, each opening its tracking page | logged in |
| `/inbox` | Crocheter inbox | crocheter |
| `/admin` | Dashboard (stats) | admin |
| `/admin/designs` | Design table (search, status, edit, delete) | admin |
| `/admin/designs/new`, `/admin/designs/:id/edit` | Design editor | admin |
| `/admin/categories` | Category manager | admin |
| `/admin/requests` | All requests | admin |
| `/admin/users` | Users + roles | admin |

### Keeping the admin site hidden
Hiding the address keeps casual visitors out; the server-side checks are what actually protect it.

**Hide it**
- The public `/login` only offers Customer and Crocheter. Nothing on the public site links to `/admin/login` or mentions an admin
- No admin sign-up: admin accounts are created with a backend script (`npm run create-admin`), never through the API
- Add `<meta name="robots" content="noindex">` on admin pages. Don't list `/admin` in `robots.txt`, because that file is public and would reveal it
- **Lazy-load the admin code** (`React.lazy` + a separate route chunk) so the admin pages aren't in the JavaScript that public visitors download
- Signed-in customers or crocheters who open an `/admin/...` URL see the normal **404 page**, not "access denied", so the admin area doesn't appear to exist
- Generic error on failed sign-in ("Email or password is wrong"), never "this email is not an admin"

**Protect it (the part that really matters)**
- Every `/api/v1/admin/*` route checks `requireRole('admin')` on the server, and the role is read from the database, never trusted from the browser
- Non-admin requests to admin API routes return **404**, matching the frontend
- **Rate-limit** `/auth/admin/login` hard (e.g. 5 tries per 15 minutes per IP and per email)
- **Two-factor sign-in** for admins with an authenticator app (TOTP, e.g. the `otplib` package)
- Shorter admin sessions (e.g. 30 minutes idle) and a log of admin actions (who approved, hid or deleted what)

### Redux store
| Slice / API | Holds |
|---|---|
| `authSlice` | user, accessToken, role |
| `uiSlice` | theme, toasts, modals |
| `filtersSlice` | gallery filters (synced to URL query) |
| `trackerSlice` | current row progress (also persisted to localStorage, synced to API) |
| `api` (RTK Query) | `designsApi`, `requestsApi`, `categoriesApi`, `adminApi`, `uploadsApi` — with cache tags so lists refresh after mutations |

### Look and feel: the cozy yarn style
Warm, hand-made and a little playful, like a yarn shop. Every page uses the same colours, drawings and stitched parts, so they feel like one place. See them all at `/ui` while `npm run dev` runs.

**Colours** (`frontend/src/index.css`; components use the names, never hex values)
- Backgrounds are undyed wool: creams in light, blue-violet dusk in dark
- Deep mint (`accent`) is for main buttons, links and good news. Red is only for problems and declining, green only for WhatsApp
- Tints for panels and labels: `blush`, `butter`, `peach`, `sky` and `accent-soft`. `stitch` is the thread
- Yarn colours (`yarn-pink`, `-yellow`, `-mint`, `-lilac`, `-orange`, `-blue`, `-cream`) are for drawings and pictures. Text on them is `yarn-ink`
- `src/theme/contrast.test.js` checks that text stays readable on every background in both themes

**Type:** Fredoka for headings and prices, semi-bold rather than bold. Inter for everything people read. JetBrains Mono for request codes and pattern rows.

**Drawings** (`frontend/src/components/art`): `YarnBall`, `YarnBasket`, `EmptyBasket`, `YarnShelf`, `CrochetHook`, `GrannySquare`, `StitchMarker`, `SewingButton`, `SafetyEyes`, `Letter`, `ChatBubbles`, `BlankLabel` (custom orders), `Parcel`, `ProjectBag` (no requests yet), `ThumbsUp`, `CoinPurse` and `YarnAndHook` (tracking steps), `PomPoms` (just sent), `YarnBurst` (bits of yarn flying out once, for celebrations), `WishBasket` (saved designs), `SleepingCat` (nothing new in the inbox), `PatternPage`, `Sketchbook` and `ApprovedBadge` (a crocheter's own designs), `CozyScene` (sign-in: changes with the role), `Padlock` and `SnippedStrand` (passwords), `StatusIcon` (in every request status chip), `TangledYarn` (nothing found), `LostInYarn` (page not found), `DroppedStitch` (something went wrong), `WindingBall` (loading), `SleepyBall` (server waking up), `Unplugged` (offline), `CrochetHeart` (saving), `YarnLevel` (difficulty, always with the word), `CategoryIcon`, `ShopSign` and `Phone` (shop settings), `PartIcon` (parts of the design form), `FactIcon` (hook, yarn, button, time, size, terms) and the bunny `Mascot`. All are our own SVGs with round 2-unit outlines and the theme's colours. New ones go in the same folder, inside `Art`. They are hidden from screen readers unless given a `label`.

**Kinds of design:** `categoryKinds.js` gives each category its drawing and yarn colour by a word in its address. A category without one gets a ball of yarn; to give it its own, add a line there and a drawing in `CategoryIcon`.

**A shop's colour:** `yarnFor(handle)` picks it, so it is the same everywhere. `YARN_TINTS` has the matching panel colour.

**People:** `YarnAvatar` is a ball of yarn with their initial; their id picks the colour, so it stays the same.

**Stitched parts:** `ChainDivider` between sections (and under the current page in the menu), `ScallopEdge` under a coloured panel, `Awning` over a shop front (in the shop's own yarn colour), `YarnLabel` for prices and short facts, `YarnSteps` for numbered steps on a strand of yarn, `PriceTag` for the one price that matters on a page, the `stitched` class for a dashed thread inside any frame, `<Card stitched>` for the one card that matters on a page, and `bg-stitches` for a faint knit background. A dialog for customers gets a sewn edge and a drawing with `<Modal art={…}>`.

**Rules**
- Photos and prices come first. Decoration sits at the edges and never behind long text
- One large drawing per screen; small ones can repeat
- Work pages (inbox, make kit, admin) stay calm
- Movement is a small squish or lift, and off for people who prefer less motion
- Colour never carries a meaning on its own; there is always a word too

### Key components
`DesignCard`, `FilterBar`, `ImageCarousel`, `DifficultyBadge`, `RequestModal`, `StatusTimeline`, `YouTubeEmbed`, `PatternViewer`, `RowItem`, `StitchTooltip`, `RowCounter`, `ImageUploader` (drag & drop, progress), `PatternEditor` (add section / add row), `ProtectedRoute`, `RoleRoute`.

---

## 8. Folder structure

```
Crochet/
├── frontend/                 React (Vite)
│   ├── public/
│   └── src/
│       ├── app/              store.js, api.js (RTK Query base)
│       ├── features/
│       │   ├── auth/
│       │   ├── designs/
│       │   ├── requests/
│       │   ├── kit/          pattern viewer, row tracker
│       │   └── admin/
│       ├── components/       shared UI: ui/ (buttons, fields, cards), art/ (yarn drawings, stitched parts)
│       ├── pages/
│       ├── routes/           public, crocheter, admin route groups
│       ├── hooks/
│       └── utils/
├── backend/                  Node + Express
│   └── src/
│       ├── config/           db, cloudinary, env validation
│       ├── models/           User, Design, Category, Request
│       ├── routes/
│       ├── controllers/
│       ├── services/         business logic (keeps controllers thin)
│       ├── middleware/       auth, requireRole, validate, errorHandler, rateLimit
│       ├── validators/       Zod schemas
│       ├── utils/
│       ├── seed/             sample categories + designs
│       └── tests/
└── docs/                     this design, prototype, screenshots
```

---

## 9. Deployment

| Piece | Where | Notes |
|---|---|---|
| Frontend | Netlify | Build `npm run build`, publish `dist/`; add a `_redirects` rule `/* /index.html 200` for React Router; env `VITE_API_URL` |
| Backend | Render (free web service; Koyeb stopped taking new services) | Deploy from GitHub; env vars below; health check route `GET /api/v1/health` |
| Database | MongoDB Atlas M0 | Allow the backend host's IPs (or 0.0.0.0/0 for a demo) |
| Images | Cloudinary | One folder per environment, e.g. `loopbook/prod` |

**Backend env vars:** `PORT`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL` (for CORS + cookies), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

**Cookies across domains:** frontend on `*.netlify.app` and backend on another domain means the refresh cookie needs `SameSite=None; Secure`, and CORS must allow `CLIENT_URL` with credentials.

**Free-tier sleep:** free backends often sleep when idle, so the first request is slow. Show a friendly "Waking up the server…" loader, and mention this in the README so interviewers aren't confused.

---

## 10. Features that will impress interviewers

Grouped by what they show off. Pick 4–6 for v1; the rest are great "next steps" to talk about.

### Product thinking (crochet-specific — this is what makes it memorable)
1. **Interactive row tracker** — tap rows to tick them off, progress bar per section, saved to the account so you can continue on another device.
2. **Video ↔ pattern sync** — each pattern section links to a YouTube chapter timestamp; clicking "Head" jumps the video to 2:14. (Uses the YouTube IFrame Player API.)
3. **Stitch glossary tooltips** — abbreviations in the pattern (`sc`, `inc`, `dec`) are underlined; hover/tap explains them, with a link to a short "how to" video.
4. **US ↔ UK terminology toggle** — US `sc` = UK `dc`. One click converts the whole pattern. Shows real domain knowledge.
5. **Stitch-count check** — each row shows its expected stitch count so crocheters can verify.
6. **Yarn calculator** — change finished size, get an estimated yarn amount.
7. **Printable / downloadable pattern** as a clean PDF.
8. **"Made it!" gallery** — crocheters upload a photo of their finished piece under the design.

### Engineering quality
9. **Role-based access control** (customer / crocheter / admin) with route guards on both frontend and backend.
10. **JWT access + refresh tokens** in an httpOnly cookie (not localStorage) — be ready to explain why.
11. **Signed direct uploads to Cloudinary** + responsive images (`srcset`, WebP, lazy loading).
12. **Search, filters, pagination** backed by MongoDB indexes; filters synced to the URL so results are shareable.
13. **RTK Query caching** with tag invalidation and optimistic updates (favourites, row ticks).
14. **Validation** with Zod on the API, central error handler, consistent error format.
15. **Security basics**: Helmet, rate limiting on auth routes, CORS allow-list, input sanitising.
16. **Real-time status updates** with Socket.IO: the customer's page updates live when a crocheter accepts.

### Professional polish
17. **Tests**: Vitest + React Testing Library (frontend), Jest/Vitest + Supertest (API), Playwright end-to-end tests: the main flows on every pull request, all of them every night.
18. **CI with GitHub Actions**: lint + test on every pull request; Netlify deploy previews per PR.
19. **API docs** with Swagger / OpenAPI at `/api/docs`.
20. **Seed script** with real sample designs so the live demo never looks empty.
21. **Accessibility + Lighthouse 90+**: keyboard navigation, alt text required in the uploader, colour contrast, dark mode.
22. **PWA**: saved patterns open offline (crocheters often work away from Wi-Fi).
23. **Admin analytics**: most viewed / most requested designs, requests per week chart.
24. **A strong README**: live demo link, demo logins for each role, architecture diagram, screenshots/GIF, "challenges I solved" section.

**Demo accounts tip:** put one-click "Log in as Customer / Crocheter / Admin" buttons on the login page of the live demo. Interviewers spend 2 minutes on a project — make every role reachable in one click.

---

## 11. Roadmap

| Phase | Scope |
|---|---|
| **1. Foundation** | Repo setup, Express + Mongo connection, models, auth (register/login/refresh), React app shell, routing, Redux store |
| **2. Designs** | Admin design CRUD, Cloudinary uploads, categories, public gallery + filters + design page |
| **3. Make kit** | YouTube embed, pattern viewer, row tracker, stitch tooltips |
| **4. Requests** | Customer sends request, crocheter inbox, accept, status timeline |
| **5. Polish** | Admin stats, seed data, tests, CI, Swagger, README, deploy |
| **6. Stretch** | Video ↔ pattern sync, US/UK toggle, PWA, Socket.IO, "Made it!" gallery, PDF export |

---

## 12. Things to keep in mind

- **Copyright:** only upload patterns you wrote or have permission to use; for third-party tutorials, embed the creator's YouTube video (embedding is allowed) and credit them with a link. Add a `credit` field on designs.
- **YouTube:** store the video ID, build the embed URL in the frontend, and use `youtube-nocookie.com` for privacy.
- **Image rules:** limit size (e.g. 5 MB), type (jpg/png/webp), and require alt text.
