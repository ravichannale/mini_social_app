# Mini Social

A deployment-ready mini social network built with the MERN stack for the Round 1 Full Stack Development Internship assignment at 3W Business Private Limited.

Users can create an account, publish text and image posts, browse a public feed, like posts, and comment. The interface is inspired by a clean Social page layout (blue and white cards, search, composer, and post actions) without copying third-party branding.

**Author:** ravichannale

## Overview

Mini Social is split into a React (Vite) frontend and an Express REST API. Posts, likes, and comments live in a single MongoDB `posts` collection. Authentication uses JWT and bcrypt. Images are stored on Cloudinary in production (with a local data-URL fallback for development and tests).

## Features

- Signup and login with unique username and email
- JWT session persisted in `localStorage` until the token expires
- Public feed with reverse-chronological posts
- Text-only, image-only, and mixed posts
- Image type/size validation, preview, and removal before publish
- Like / unlike with optimistic UI and rollback on failure
- View usernames of people who liked a post
- Comments with expand/collapse
- Server-side pagination (`Load More`) and search (post text or username)
- Dark mode, toasts, loading skeletons, and responsive layout
- Helmet, CORS, rate limiting, and centralized error handling

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, React Router, Axios, CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose (two collections only) |
| Auth | JWT, bcryptjs |
| Images | Cloudinary (production), memory upload via Multer |
| Tests | Jest, Supertest, mongodb-memory-server |
| Deploy | Vercel (frontend), Render (backend), MongoDB Atlas |

Not used: TailwindCSS, Next.js, Firebase, or any extra database.

## Architecture

```
Browser (React / Vite)
        |  HTTPS + JWT
        v
Express API  (/api/auth, /api/posts)
        |
        +--> MongoDB Atlas (users, posts)
        +--> Cloudinary (image files)
```

The SPA never sends a user id for write operations. The API reads identity from the verified JWT.

## Folder structure

```
mini-social-app/
  frontend/          React + Vite SPA
  backend/           Express API, models, tests
  render.yaml        Render blueprint
  README.md
  INTERVIEW_PREPARATION.md
```

## Database schema

### users

- `_id`, `username` (unique), `email` (unique), `passwordHash`, `createdAt`, `updatedAt`

### posts

- `_id`, `authorId`, `username`, `text`, `imageUrl`
- `likes[]`: `{ userId, username }`
- `comments[]`: `{ userId, username, text, createdAt }`
- `createdAt`, `updatedAt`

Likes and comments are embedded documents. Duplicate likes are prevented with atomic `findOneAndUpdate` queries.

## API endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/signup` | No | Create account |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/posts` | Optional | Paginated feed (`page`, `limit`, `search`) |
| POST | `/api/posts` | Yes | Create post (`multipart/form-data`: `text`, `image`) |
| GET | `/api/posts/:id` | Optional | Single post |
| POST | `/api/posts/:id/like` | Yes | Toggle like |
| POST | `/api/posts/:id/comments` | Yes | Add comment |

Successful responses:

```json
{ "success": true, "message": "...", "data": {} }
```

Errors use `success: false` and an HTTP status such as 400, 401, 404, or 409.

## Prerequisites

- Node.js 18+
- npm
- MongoDB Atlas cluster (for persistent data)
- Cloudinary account (for production images)
- Git

## Installation

```bash
git clone https://github.com/ravichannale/mini_social_app.git
cd mini-social-app
cd backend && npm install
cd ../frontend && npm install
```

## Environment variables

Copy the example files and fill in real values for production:

**backend/.env**

```
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Set `MONGODB_URI=memory` for a local in-memory database (data is lost on restart).

**frontend/.env**

```
VITE_API_URL=http://localhost:5000/api
```

Never commit `.env` files.

## Local execution

Terminal 1:

```bash
cd backend
npm run dev
```

API: http://localhost:5000/api/health

Terminal 2:

```bash
cd frontend
npm run dev
```

App: http://localhost:5173

## Testing

```bash
cd backend
npm test
```

Tests run against an isolated in-memory MongoDB and cover signup, login, uniqueness, unauthorized access, post types, empty/invalid posts, pagination, search, likes, unlikes, duplicate like prevention, comments, and username storage.

Production frontend build:

```bash
cd frontend
npm run build
```

## Deployment

### MongoDB Atlas

1. Create a free cluster.
2. Add a database user and allow network access from Render (`0.0.0.0/0` if needed).
3. Copy the connection string into Render as `MONGODB_URI`.

### Backend on Render

- Root directory: `backend`
- Build: `npm install`
- Start: `npm start`
- Set `PORT`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (Vercel origin), and Cloudinary keys.

### Frontend on Vercel

- Root directory: `frontend`
- Build: `npm run build`
- Output: `dist`
- Environment: `VITE_API_URL=https://<render-service>.onrender.com/api`
- `vercel.json` rewrites all routes to `index.html` for React Router.

### Cloudinary

Create an unsigned-not-required API key pair and set the three Cloudinary variables on Render. Without Cloudinary, the API still stores small images as data URLs (suitable for local/dev only).

## Live demo

- Frontend (Vercel): _pending account deploy_
- Backend (Render): _pending account deploy_
- GitHub: https://github.com/ravichannale/mini_social_app

## Screenshots

Capture after local run (login, feed with posts, likes/comments, mobile width). Place files in `docs/` if you add them to the repository.

## Known limitations

- Local `MONGODB_URI=memory` does not persist after the API process stops.
- Data-URL image fallback is not intended for large production uploads; configure Cloudinary before public launch.
- GitHub/Vercel/Render deploys require authenticated accounts and cannot be completed without those logins.

## License

MIT
