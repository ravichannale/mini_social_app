# Mini Social — Interview Preparation

This guide explains every major part of the project in plain language so you can walk an interviewer through the code with confidence.

Author: ravichannale

---

## 1. What the application does

Mini Social is a small social network. Anyone can view the public feed. After signup or login, a user can publish a post (text, image, or both), like or unlike a post, and leave comments.

The assignment required a MERN stack: MongoDB, Express, React, Node.js. The frontend is React with Vite (not Next.js). Styling is hand-written CSS (not Tailwind). Data lives in MongoDB only (not Firebase).

---

## 2. Architecture

There are two programs:

1. **Frontend** (`frontend/`): a React single-page app. It draws the UI and talks to the API with Axios.
2. **Backend** (`backend/`): an Express server. It validates requests, checks JWTs, talks to MongoDB, and stores images.

They communicate over HTTP JSON (and `multipart/form-data` when a file is uploaded).

```
User → React pages/components → Axios (Authorization: Bearer <jwt>)
     → Express routes → middleware (auth, validation, rate limit)
     → controllers → Mongoose models → MongoDB
```

---

## 3. How the frontend is organized

- `pages/` — full screens: Feed, Login, Signup, Profile.
- `components/` — reusable pieces: Navbar, CreatePost, PostCard, CommentSection, Avatar.
- `context/` — shared state: who is logged in, theme, toast messages.
- `services/api.js` — Axios instance. Attaches the JWT from `localStorage` on every request.
- `hooks/` — small reusable logic such as debounce for search.

**State vs props**

- State is data a component owns (`useState`). Example: comment text in `CommentSection`.
- Props are data passed down. Example: `PostCard` receives `post` and `onUpdated`.
- Context is global-ish state so we do not pass `user` through every layer.

**Important React hooks used**

- `useState` — form fields, posts list, loading flags.
- `useEffect` — load the current user from `/api/auth/me` on refresh; load the feed when search changes.
- `useCallback` / `useMemo` — keep fetch functions and context values stable.
- `useRef` — the hidden file input in Create Post.

Protected routes (`ProtectedRoute`) send guests to `/login` if they try to open `/create` or `/profile`.

Login persistence: the JWT is stored in `localStorage`. On refresh, `AuthContext` calls `/api/auth/me`. If the token is valid, the user stays logged in. If not, we clear storage.

---

## 4. Node.js and Express fundamentals

Node.js runs JavaScript on the server. Express is a thin HTTP framework.

A typical request path:

1. `app.js` mounts middleware (`helmet`, `cors`, `express.json`).
2. A router matches `/api/posts`.
3. Middleware runs (`optionalAuth` or `requireAuth`, rate limiter, multer).
4. A controller function talks to MongoDB and sends JSON.
5. If anything throws, `errorHandler` returns a consistent error body.

`asyncHandler` catches rejected promises so we do not need `try/catch` in every controller.

---

## 5. REST API design

REST means we use HTTP methods to mean something:

- `GET` — read
- `POST` — create or toggle (like)

We return:

```json
{ "success": true, "message": "Post published", "data": { "post": {} } }
```

Status codes we use:

- 200 OK, 201 Created
- 400 validation error
- 401 missing/invalid token
- 404 not found
- 409 duplicate username/email
- 500 unexpected server error

The client never sends `userId` for likes or comments. The server trusts only the JWT.

---

## 6. MongoDB schemas and embedded documents

We use **two collections only**.

**users** stores account data. `passwordHash` uses `select: false` so a normal `find` will not include it.

**posts** stores the feed item **and** its likes and comments as arrays (embedded documents).

Why embed likes and comments?

- The assignment forbids extra collections.
- A post and its social data are usually read together, so one document is efficient at this scale.
- Trade-off: a post with tens of thousands of comments would grow large. For a mini app this is acceptable.

Indexes:

- Unique username and email
- `{ createdAt: -1 }` for newest-first feed

---

## 7. JWT authentication flow

1. User signs up or logs in.
2. Server checks password with bcrypt, then signs a JWT containing `userId` and `username`.
3. Frontend stores the token.
4. Every protected request sends `Authorization: Bearer <token>`.
5. `requireAuth` verifies the signature with `JWT_SECRET`, loads the user, and sets `req.user`.

If the token is missing, expired, or forged, the API returns 401.

---

## 8. Password hashing

We never store the raw password.

`bcrypt.hash(password, 12)` creates a slow hash with a salt. On login, `bcrypt.compare` checks the typed password against the hash. Even the developer cannot reverse the hash to get the original password.

---

## 9. Image upload

1. Frontend checks type (JPEG/PNG/GIF/WebP) and size (max 2 MB) and shows a preview with `URL.createObjectURL`.
2. The file is sent as `multipart/form-data` field `image`.
3. Multer reads the file into memory (`memoryStorage`) — not Render’s disk.
4. Backend validates type and size again (never trust the client).
5. If Cloudinary keys exist, the buffer is uploaded and we save `secure_url`.
6. Otherwise (local/tests) we save a data URL on the post document.

Why not save files on Render? Render’s filesystem is ephemeral. A new deploy or restart would delete images.

---

## 10. Likes and comments

**Like** is a toggle:

- If the current user is not in `likes`, we `$push` `{ userId, username }` only when `'likes.userId': { $ne: currentUser }` (atomic, prevents duplicates).
- If they already liked, we `$pull` that entry.

The UI updates immediately (optimistic update). If the request fails, we restore the previous post object.

**Comments** `$push` `{ userId, username, text, createdAt }`. Empty strings are rejected on both client and server.

---

## 11. Pagination and search

`GET /api/posts?page=1&limit=5&search=alice`

- `skip = (page - 1) * limit`
- Sort `createdAt: -1`
- Search uses a safe regex on `text` and `username` (special characters are escaped so users cannot inject regex).
- `hasMore` tells the frontend whether to show **Load More**.
- The frontend also de-duplicates by post id in case the same page is requested twice.

---

## 12. Security measures

- bcrypt hashes
- JWT expiry
- Helmet HTTP headers
- CORS allow-list (`CLIENT_URL`)
- Rate limits on auth and write routes
- Input sanitization (`validator.stripLow`, length caps)
- Auth identity from token only
- Atomic like updates
- File type/size limits
- `.env` not committed
- User text rendered as React text nodes (not `dangerouslySetInnerHTML`)

---

## 13. Deployment architecture

- **MongoDB Atlas** — managed database
- **Render** — Node API (`npm start` in `backend/`)
- **Vercel** — static Vite build + SPA rewrite to `index.html`
- Frontend `VITE_API_URL` points at the Render URL
- Render `CLIENT_URL` must include the Vercel origin or the browser will block requests

---

## 14. Important decisions and trade-offs

| Decision | Why | Trade-off |
| --- | --- | --- |
| Embedded likes/comments | Two-collection rule, simple reads | Large posts if viral |
| Toggle like endpoint | One route for like and unlike | Client must treat response as source of truth |
| Multer memory + Cloudinary | Survives Render restarts | Needs a Cloudinary account in production |
| Skip/limit pagination | Simple to implement and test | Deep pages are slower than cursors |
| JWT in localStorage | Easy persistent login | XSS could steal it; we avoid innerHTML |
| In-memory Mongo for local/tests | App runs without Atlas credentials | Data disappears on restart |

---

## 15. Thirty interview questions and answers

**1. What is the MERN stack?**  
MongoDB, Express, React, Node.js — database, API framework, UI library, and JavaScript runtime.

**2. Why Vite instead of Create React App?**  
Vite starts faster using native ES modules. The assignment also specified Vite.

**3. Why not Next.js?**  
The assignment forbade Next.js. This app is a client-rendered SPA with a separate Express API.

**4. How does React Router work here?**  
`BrowserRouter` maps `/`, `/login`, `/signup`, `/create`, `/profile`. Unknown paths redirect home. Vercel rewrites to `index.html` so refresh on `/login` still works.

**5. How do you protect routes?**  
`ProtectedRoute` checks `isAuthenticated`. Guests are redirected to login. The API still enforces auth — UI protection is not enough.

**6. What happens on page refresh?**  
`AuthProvider` reads the token, calls `/api/auth/me`, and restores the user or logs them out.

**7. Why bcrypt?**  
Hashing is one-way and salted. Two users with the same password get different hashes.

**8. What is stored in the JWT?**  
`userId` and `username`, signed with `JWT_SECRET`, with an expiry. We do not put the password in the token.

**9. Why verify the user still exists after decoding the JWT?**  
The account might have been deleted. A valid signature is not enough.

**10. How do you prevent duplicate emails?**  
Unique index on `email` plus an application check that returns 409.

**11. Why two collections only?**  
Assignment constraint. Likes and comments are arrays on the post.

**12. What is an embedded document?**  
A nested object stored inside a parent document, e.g. a like inside a post.

**13. How do you stop two likes from the same user?**  
`findOneAndUpdate` with `'likes.userId': { $ne: userId }` so a second insert does not match.

**14. Why atomic updates?**  
Two clicks at the same time could both read “not liked” and both push. The query condition makes only one succeed.

**15. How does unlike work?**  
`$pull` removes the like object whose `userId` matches the authenticated user.

**16. How are comments ordered?**  
They are appended with `$push`, so they appear in creation order. The post list itself is newest-first.

**17. Why validate images on both frontend and backend?**  
Frontend gives fast feedback. Backend is the real security boundary because anyone can call the API with curl.

**18. Why Cloudinary?**  
Render’s disk is temporary. Cloudinary keeps a stable HTTPS URL in `imageUrl`.

**19. What is Multer memory storage?**  
The file stays in a Buffer in RAM, then we upload that buffer. We never write to `/uploads` on the server disk.

**20. How does pagination avoid duplicates?**  
Server uses skip/limit. Client keeps a `Set` of ids when appending pages.

**21. How does search work?**  
Case-insensitive regex on `text` and `username`. User input is regex-escaped.

**22. What is CORS and why configure it?**  
Browsers block cross-origin API calls unless the server allows the frontend origin. `CLIENT_URL` lists allowed origins.

**23. What does Helmet do?**  
Sets security-related HTTP headers (e.g. reduce clickjacking, hide `X-Powered-By`).

**24. Why rate limit login?**  
To slow brute-force password guessing.

**25. How do you handle a failed like in the UI?**  
Optimistic update, then restore the previous post if Axios errors.

**26. How is user-generated text made safe?**  
React escapes text by default. We do not use `dangerouslySetInnerHTML`. Length limits reduce abuse.

**27. What does `/api/auth/me` return?**  
The current user without `passwordHash`. Used to restore sessions.

**28. How would you explain Express middleware?**  
Functions that run before the controller: parse JSON, check JWT, reject bad uploads, then `next()`.

**29. What would you improve next?**  
Cursor-based pagination, Cloudinary signed uploads from the client, refresh tokens, and automated browser E2E tests in CI.

**30. Walk me through creating a post.**  
User types text and/or picks an image → preview → Publish → `FormData` to `POST /api/posts` with JWT → server validates, stores image, inserts post with `authorId` from the token → JSON post returned → Feed prepends it without a full page reload.

**31. Why is `passwordHash` `select: false`?**  
So accidental `User.find()` cannot leak hashes in JSON. Login explicitly `.select('+passwordHash')`.

**32. How do tests isolate MongoDB?**  
`mongodb-memory-server` starts a temporary database. Collections are cleared after each test.

---

Use this file as a speaking script. Open the matching source file while you explain so you can point at real lines instead of memorizing.
