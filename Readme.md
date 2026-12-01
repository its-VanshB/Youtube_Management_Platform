# Streamly — Video Management & Streaming Platform

A full-stack video streaming and creator management platform built with **Express 5**, **MongoDB / Mongoose**, **Cloudinary**, and **React + Vite**. Designed with familiar modern video-platform ergonomics (collapsible mini-rail sidebar, sticky filter chips, theater watch mode, Creator Studio, dark/light themes) and a clean original visual identity.

---

## Features

### Viewer & Discovery Experience
- **Responsive Video Feed**: Sticky filter chips (`All`, `Popular`, `Recently uploaded`, `Oldest first`, `Title A–Z`), search bar with `/` keyboard shortcut, skeleton loading states, and pagination.
- **Collapsible Navigation**: Expands into a full sidebar (including live subscribed channels) or collapses into a compact icon rail on desktop, plus a slide-over drawer on mobile and watch pages.
- **Dark & Light Themes**: One-click theme toggle persisted in `localStorage`.
- **Watch Page & Theater Mode**: HTML5 video player with Theater Mode toggle, live likes and view counts, Subscribe button, Save-to-Playlist dialog, Share link copy, expandable description, and an "Up next" rail with creator filtering.
- **Comments**: Add, edit, delete, like, and sort (`Newest` / `Top`) comments on videos.
- **Library**: Automatic Watch History, Liked Videos, Subscriptions list, and full Playlist creation & curation.
- **Community Posts**: Platform-wide and per-channel creator updates with create, edit, and delete support.

### Creator & Account Management
- **Frictionless Authentication**: Register and sign in using **email or username** with HTTP-only JWT cookies and automatic silent access-token refresh.
- **Optional Profile Media**: Both **avatar** and **cover image** are completely optional during registration (accounts without an avatar automatically receive a unique colored monogram avatar and can upload photos later in Settings).
- **Video Upload Studio**: Upload video + thumbnail files (up to 250 MB) with instant thumbnail preview and file-size feedback.
- **Creator Studio (`/studio`)**: Channel analytics summary (views, subscribers, likes, published vs. total uploads), search filter, Public/Draft visibility toggle, video metadata & thumbnail editing, and delete confirmation.
- **Channel Pages (`/c/:username`)**: Custom banner, avatar, subscriber stats, and tabbed Videos, Playlists, and Posts views.
- **Account Settings (`/settings`)**: Update profile details, upload or change avatar/cover banner, and change password.

---

## Tech Stack

- **Backend**: Node.js (ESM), Express 5, MongoDB, Mongoose 9, `mongoose-aggregate-paginate-v2`, JWT, bcrypt
- **Media Storage**: Multer (temp disk storage) + Cloudinary
- **Frontend**: React, React Router, Vite, custom CSS design system (dark & light mode, zero external UI bloat)
- **Testing**: Node built-in test runner (`node --test`) + Supertest

---

## Project Structure

```text
.
├── src/
│   ├── app.js                 # Express app, CORS, routes, centralized error handler
│   ├── index.js               # Server bootstrap & env initialization
│   ├── constants.js           # Database name constant
│   ├── db/connectDB.js        # MongoDB URI builder & connection
│   ├── middlewares/           # JWT auth (strict & optional) and Multer uploads
│   ├── models/                # User, Video, Comment, Like, Playlist, Subscription, Tweet
│   ├── controllers/           # Business logic for all API resources
│   ├── routes/                # Express routers mounted under /api/v1
│   └── utils/                 # ApiError, ApiResponse, asyncHandler, Cloudinary helper
├── frontend/
│   └── src/
│       ├── api.js             # Fetch client with automatic 401 token refresh
│       ├── context/           # Auth, live sidebar subscriptions, toasts, theme state
│       ├── components/        # Layout shell, VideoCard, Avatar, PlaylistModal, Icons, Toast
│       ├── pages/             # Home, Watch, Auth, Upload, Channel, Studio, Library, Settings
│       └── styles.css         # Dual-theme responsive design system
└── test/
    └── api.test.js            # Backend API & model unit tests
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
npm install --prefix frontend
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```env
PORT=8000
MONGODB_URI=mongodb://127.0.0.1:27017
CORS_ORIGIN=http://localhost:5173
ACCESS_TOKEN_SECRET=replace-with-a-long-random-access-secret
REFRESH_TOKEN_SECRET=replace-with-a-long-random-refresh-secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_EXPIRY=10d
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
NODE_ENV=development
```

> **Note**: Cloudinary credentials are required when uploading videos, thumbnails, or optional avatar/cover images. Registration without an avatar or cover image works without uploading any files.

### 3. Run the application

Start the backend API server (default `http://localhost:8000`):

```bash
npm run dev
```

In a second terminal, start the Vite frontend dev server (`http://localhost:5173`, automatically proxying `/api` to `http://localhost:8000`):

```bash
npm run client
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## API Overview (`/api/v1`)

| Resource | Endpoints |
|---|---|
| **Health** | `GET /health-check` |
| **Users** | `POST /users/register`, `POST /users/login`, `POST /users/refresh-token`, `POST /users/logout`, `GET /users/me`, `PATCH /users/account`, `PATCH /users/avatar`, `PATCH /users/cover-image`, `PATCH /users/password`, `GET /users/history`, `GET /users/c/:username` |
| **Videos** | `GET /videos`, `GET /videos/mine`, `POST /videos`, `GET /videos/:videoId`, `PATCH /videos/:videoId`, `DELETE /videos/:videoId`, `PATCH /videos/:videoId/toggle-publish` |
| **Comments** | `GET /comments/video/:videoId`, `POST /comments/video/:videoId`, `PATCH /comments/:commentId`, `DELETE /comments/:commentId` |
| **Likes** | `PATCH /likes/video/:videoId`, `PATCH /likes/comment/:commentId`, `GET /likes/videos` |
| **Subscriptions** | `PATCH /subscriptions/c/:channelId`, `GET /subscriptions/channels` |
| **Playlists** | `POST /playlists`, `GET /playlists/user/:userId`, `GET /playlists/:playlistId`, `PATCH /playlists/:playlistId`, `DELETE /playlists/:playlistId`, `PATCH /playlists/:playlistId/add/:videoId`, `PATCH /playlists/:playlistId/remove/:videoId` |
| **Community / Tweets** | `GET /tweets`, `POST /tweets`, `GET /tweets/user/:userId`, `PATCH /tweets/:tweetId`, `DELETE /tweets/:tweetId` |

---

## Scripts & Verification

```bash
npm test              # Run backend API & model tests
npm run client:build  # Build production frontend bundle into frontend/dist
npm start             # Run backend in production mode
```

---

## Production Notes

- Set `NODE_ENV=production` so authentication cookies are sent with `Secure`.
- Restrict `CORS_ORIGIN` to your exact frontend domain(s).
- Use strong, unique random values for `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`.
- Never commit `.env` or secret credentials to version control.
