import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "./connectDB.js";
import { User } from "../models/user.model.js";
import { Video } from "../models/video.model.js";
import { Comment } from "../models/comment.model.js";
import { Like } from "../models/like.model.js";
import { Playlist } from "../models/playlist.model.js";
import { Subscription } from "../models/subscription.model.js";
import { Tweet } from "../models/tweet.model.js";

const DEMO_PASSWORD = "DemoPassword123!";

const SAMPLE_VIDEOS = {
    sintelTrailer: "https://media.w3.org/2010/05/sintel/trailer.mp4",
    bunnyTrailer: "https://media.w3.org/2010/05/bunny/trailer.mp4",
    w3Movie: "https://media.w3.org/2010/05/video/movie_300.mp4",
    mdnFlower: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    elephants: "https://res.cloudinary.com/demo/video/upload/elephants.mp4",
    seaTurtle: "https://res.cloudinary.com/demo/video/upload/sea_turtle.mp4",
    dogClip: "https://res.cloudinary.com/demo/video/upload/dog.mp4",
    rafting: "https://res.cloudinary.com/demo/video/upload/rafting.mp4",
    cldSample: "https://res.cloudinary.com/demo/video/upload/cld-sample-video.mp4"
};

const SEED_USERS = [
    {
        username: "vansh",
        email: "demo@streamly.dev",
        fullname: "Vansh Bhardwaj",
        avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=256&h=256&q=80",
        coverImage: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&h=400&q=80"
    },
    {
        username: "codecraft",
        email: "elena@streamly.dev",
        fullname: "Elena Vance",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&h=256&q=80",
        coverImage: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1600&h=400&q=80"
    },
    {
        username: "cloudscale",
        email: "marcus@streamly.dev",
        fullname: "Marcus Chen",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&h=256&q=80",
        coverImage: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&h=400&q=80"
    },
    {
        username: "designpulse",
        email: "priya@streamly.dev",
        fullname: "Priya Nair",
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&h=256&q=80",
        coverImage: "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1600&h=400&q=80"
    },
    {
        username: "cinemaworld",
        email: "liam@streamly.dev",
        fullname: "Liam O'Connor",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&h=256&q=80",
        coverImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&h=400&q=80"
    }
];

const daysAgo = (days, extraHours = 0) =>
    new Date(Date.now() - (days * 24 + extraHours) * 60 * 60 * 1000);

const SEED_VIDEOS = [
    {
        key: "vansh-mern-architecture",
        ownerUsername: "vansh",
        title: "Designing a Production Video Streaming Platform with Node.js, MongoDB & React",
        description:
            "End-to-end architecture walkthrough of Streamly: JWT authentication with rotating refresh tokens, MongoDB aggregation pipelines for channel profiles and feed pagination, Cloudinary media uploads, and deploying frontend and backend separately on Vercel.\n\nChapters:\n00:00 System overview & data modeling\n03:40 Access & refresh token rotation\n08:15 MongoDB aggregation pipelines\n14:20 Serverless deployment on Vercel",
        videoFile: SAMPLE_VIDEOS.sintelTrailer,
        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "596",
        views: 128450,
        isPublished: true,
        createdAt: daysAgo(1, 4)
    },
    {
        key: "cloudscale-distributed-caching",
        ownerUsername: "cloudscale",
        title: "System Design Deep Dive: Caching Strategies That Scale to 1M Requests/Sec",
        description:
            "Cache-aside, write-through, write-behind, and preventing cache stampedes under sudden traffic spikes. Includes real latency benchmarks and production Redis topologies.\n\nTopics covered:\n- Hot key mitigation & request coalescing\n- TTL jitter and probabilistic early expiration\n- Multi-region invalidation patterns",
        videoFile: SAMPLE_VIDEOS.bunnyTrailer,
        thumbnail: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "734",
        views: 342900,
        isPublished: true,
        createdAt: daysAgo(2, 6)
    },
    {
        key: "codecraft-react-perf",
        ownerUsername: "codecraft",
        title: "React 19 Rendering Internals: Profiling and Fixing Jank in Large Feeds",
        description:
            "Why large video grids drop frames and how to diagnose unnecessary re-renders with React DevTools Profiler. We walk through abortable fetches, optimistic UI updates, and accessible native dialog modals.",
        videoFile: SAMPLE_VIDEOS.cldSample,
        thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "888",
        views: 194320,
        isPublished: true,
        createdAt: daysAgo(4, 2)
    },
    {
        key: "designpulse-dark-ui",
        ownerUsername: "designpulse",
        title: "Crafting Cinema-Grade Dark Mode Interfaces & Token Systems",
        description:
            "How contrast hierarchy, elevated surfaces, and subtle hairline borders make media-heavy apps feel effortless to browse for hours. We break down color tokens, skeleton loaders, and responsive 16:9 grids.",
        videoFile: SAMPLE_VIDEOS.w3Movie,
        thumbnail: "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "653",
        views: 87640,
        isPublished: true,
        createdAt: daysAgo(6, 5)
    },
    {
        key: "vansh-mongo-pipelines",
        ownerUsername: "vansh",
        title: "Mastering MongoDB Aggregation Pipelines: $lookup, Pagination & Indexes",
        description:
            "A practical guide to writing fast MongoDB aggregation pipelines in Express apps. Learn how to compute subscriber counts, enrich comment threads with like status, and avoid N+1 query bottlenecks.",
        videoFile: SAMPLE_VIDEOS.elephants,
        thumbnail: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "465",
        views: 74210,
        isPublished: true,
        createdAt: daysAgo(9, 1)
    },
    {
        key: "cinemaworld-alpine-4k",
        ownerUsername: "cinemaworld",
        title: "Golden Hour in the Dolomites — Cinematic Travel Film & Color Grading Breakdown",
        description:
            "Shot over five mornings in northern Italy. Watch the full short film followed by our LUT pipeline, exposure balancing for snow peaks, and sound design layering.",
        videoFile: SAMPLE_VIDEOS.rafting,
        thumbnail: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "312",
        views: 418900,
        isPublished: true,
        createdAt: daysAgo(12, 3)
    },
    {
        key: "cloudscale-docker-k8s",
        ownerUsername: "cloudscale",
        title: "Zero-Downtime Deployments: Blue-Green vs Canary Rollouts Explained",
        description:
            "Compare rolling updates, blue-green environments, and progressive canary traffic shifting with automated rollback triggers on error-rate spikes.",
        videoFile: SAMPLE_VIDEOS.seaTurtle,
        thumbnail: "https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "540",
        views: 162300,
        isPublished: true,
        createdAt: daysAgo(16, 8)
    },
    {
        key: "codecraft-css-grid",
        ownerUsername: "codecraft",
        title: "Modern CSS Layout Patterns: Responsive Video Grids Without Media-Query Bloat",
        description:
            "Build fluid multi-column cards, sticky filter strips, collapsible sidebars, and theater-mode video players using CSS Grid, container queries, and custom properties.",
        videoFile: SAMPLE_VIDEOS.mdnFlower,
        thumbnail: "https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "428",
        views: 113500,
        isPublished: true,
        createdAt: daysAgo(21, 0)
    },
    {
        key: "vansh-jwt-security",
        ownerUsername: "vansh",
        title: "JWT Authentication Done Right: HttpOnly Cookies, Refresh Rotation & CORS",
        description:
            "Everything you need to know about securing modern SPAs across separate frontend and backend domains. Covers access token lifetimes, refresh token revocation on logout, and SameSite cookie behavior.",
        videoFile: SAMPLE_VIDEOS.dogClip,
        thumbnail: "https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "618",
        views: 91850,
        isPublished: true,
        createdAt: daysAgo(27, 4)
    },
    {
        key: "designpulse-motion",
        ownerUsername: "designpulse",
        title: "Micro-Interactions That Make Web Apps Feel Native",
        description:
            "Subtle hover previews, spring-like button feedback, toast notifications, and skeleton transitions that reduce perceived latency without getting in the user's way.",
        videoFile: SAMPLE_VIDEOS.cldSample,
        thumbnail: "https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "594",
        views: 64120,
        isPublished: true,
        createdAt: daysAgo(34, 7)
    },
    {
        key: "cloudscale-api-observability",
        ownerUsername: "cloudscale",
        title: "Production API Reliability: Rate Limiting, Health Checks & Graceful Error Handling",
        description:
            "How to structure Express error handlers, validate ObjectIds early, map Mongoose validation and duplicate key errors to clean HTTP status codes, and monitor serverless cold starts.",
        videoFile: SAMPLE_VIDEOS.sintelTrailer,
        thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "594",
        views: 53890,
        isPublished: true,
        createdAt: daysAgo(45, 2)
    },
    {
        key: "cinemaworld-night-tokyo",
        ownerUsername: "cinemaworld",
        title: "Midnight Streets of Tokyo — Low-Light Lens Test & Audio Ambience",
        description:
            "Exploring neon-lit alleyways after rain with fast prime lenses. Includes full unedited street ambience and tips for keeping highlights clean at high ISO.",
        videoFile: SAMPLE_VIDEOS.seaTurtle,
        thumbnail: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "276",
        views: 289400,
        isPublished: true,
        createdAt: daysAgo(58, 9)
    },
    {
        key: "codecraft-testing-apis",
        ownerUsername: "codecraft",
        title: "Fast API Integration Testing with Node's Built-In Test Runner & Supertest",
        description:
            "Ditch heavy test setups: write crisp, zero-bloat HTTP contract tests using node:test, assert/strict, and Supertest to catch regressions before every deploy.",
        videoFile: SAMPLE_VIDEOS.bunnyTrailer,
        thumbnail: "https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "385",
        views: 46700,
        isPublished: true,
        createdAt: daysAgo(68, 3)
    },
    {
        key: "vansh-draft-upcoming",
        ownerUsername: "vansh",
        title: "Upcoming Live Walkthrough: Scaling Video Transcoding Pipelines with Queues (Draft)",
        description:
            "Work-in-progress draft video covering asynchronous FFmpeg transcoding, HLS adaptive bitrate playlists, and webhook notifications. Toggle publish in Creator Studio to make it live!",
        videoFile: SAMPLE_VIDEOS.elephants,
        thumbnail: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1280&h=720&q=80",
        duration: "412",
        views: 0,
        isPublished: false,
        createdAt: daysAgo(0, 3)
    }
];

const SEED_COMMENTS = [
    {
        videoKey: "vansh-mern-architecture",
        author: "codecraft",
        content: "Super clean breakdown of the refresh-token rotation flow! Separating the aggregation pipelines from route handlers keeps the Express layer so readable.",
        hoursAgo: 5,
        likedBy: ["vansh", "cloudscale", "designpulse"]
    },
    {
        videoKey: "vansh-mern-architecture",
        author: "cloudscale",
        content: "Great callout on caching the MongoDB connection promise in serverless environments — that saves huge cold-start overhead on Vercel.",
        hoursAgo: 12,
        likedBy: ["vansh", "codecraft"]
    },
    {
        videoKey: "vansh-mern-architecture",
        author: "designpulse",
        content: "Love how smooth the theater mode and dark/light theme transitions feel in the React frontend.",
        hoursAgo: 19,
        likedBy: ["vansh"]
    },
    {
        videoKey: "cloudscale-distributed-caching",
        author: "vansh",
        content: "The request coalescing explanation at 06:20 completely solved a hot-key issue we were seeing during load tests. Bookmarked!",
        hoursAgo: 10,
        likedBy: ["cloudscale", "codecraft", "cinemaworld"]
    },
    {
        videoKey: "cloudscale-distributed-caching",
        author: "codecraft",
        content: "TTL jitter is one of those tiny tricks that prevents massive synchronized cache expiration storms.",
        hoursAgo: 28,
        likedBy: ["cloudscale", "vansh"]
    },
    {
        videoKey: "codecraft-react-perf",
        author: "designpulse",
        content: "Using AbortController inside feed effects is so underrated. Eliminates race conditions when switching filter chips quickly.",
        hoursAgo: 20,
        likedBy: ["codecraft", "vansh"]
    },
    {
        videoKey: "codecraft-react-perf",
        author: "vansh",
        content: "Tested these profiling tips on our video grid and cut redundant re-renders in half!",
        hoursAgo: 44,
        likedBy: ["codecraft"]
    },
    {
        videoKey: "designpulse-dark-ui",
        author: "cinemaworld",
        content: "True black vs layered dark charcoal surfaces makes such a massive difference when displaying vibrant thumbnails.",
        hoursAgo: 30,
        likedBy: ["designpulse", "vansh", "codecraft"]
    },
    {
        videoKey: "designpulse-dark-ui",
        author: "vansh",
        content: "Those contrast guidelines for muted metadata text are spot on.",
        hoursAgo: 52,
        likedBy: ["designpulse"]
    },
    {
        videoKey: "vansh-mongo-pipelines",
        author: "cloudscale",
        content: "Single-query $lookup with $size for subscriber and like counts is way cleaner than firing four separate database calls.",
        hoursAgo: 60,
        likedBy: ["vansh", "codecraft"]
    },
    {
        videoKey: "cinemaworld-alpine-4k",
        author: "designpulse",
        content: "The warm highlights against the cool alpine shadows look straight out of a cinema release. Incredible grading!",
        hoursAgo: 70,
        likedBy: ["cinemaworld", "vansh"]
    },
    {
        videoKey: "cinemaworld-alpine-4k",
        author: "vansh",
        content: "Watched this in theater mode — the crispness and pacing are unreal.",
        hoursAgo: 95,
        likedBy: ["cinemaworld"]
    },
    {
        videoKey: "vansh-jwt-security",
        author: "codecraft",
        content: "Supporting both HttpOnly cookies and Bearer tokens with automatic 401 refresh retry makes cross-domain deployments rock solid.",
        hoursAgo: 120,
        likedBy: ["vansh", "cloudscale"]
    },
    {
        videoKey: "cinemaworld-night-tokyo",
        author: "cloudscale",
        content: "The ambient rain audio mix is so relaxing to keep on while coding.",
        hoursAgo: 180,
        likedBy: ["cinemaworld", "designpulse"]
    }
];

const SEED_TWEETS = [
    {
        owner: "vansh",
        content:
            "Just shipped Streamly's full-stack architecture on Vercel with separate frontend and backend deployments, MongoDB Atlas aggregation pipelines, and one-click Creator Studio analytics! Check out the latest walkthrough video.",
        hoursAgo: 4
    },
    {
        owner: "cloudscale",
        content:
            "Hot take: 90% of 'we need microservices' problems are actually missing database indexes and uncached hot queries. Measure with real p95 latency before splitting services.",
        hoursAgo: 14
    },
    {
        owner: "codecraft",
        content:
            "Working on a new deep dive comparing optimistic UI updates vs server-confirmed state in React 19. Drop any edge cases you want covered!",
        hoursAgo: 26
    },
    {
        owner: "designpulse",
        content:
            "Design tip: Pair subtle 1px translucent borders with slightly elevated surface tokens in dark mode. Your cards instantly gain depth without heavy drop shadows.",
        hoursAgo: 42
    },
    {
        owner: "cinemaworld",
        content:
            "Back from editing the Dolomites golden hour film! Next month we're heading to Kyoto for an autumn cinematography & sound design series.",
        hoursAgo: 68
    },
    {
        owner: "vansh",
        content:
            "Added a curated 'Full-Stack Architecture & Node.js' playlist on my channel for anyone preparing for backend or full-stack engineering interviews. Happy building!",
        hoursAgo: 96
    },
    {
        owner: "cloudscale",
        content:
            "Reminder: always return structured JSON errors with accurate HTTP status codes (400, 401, 404, 409, 503) instead of letting stack traces leak as 500s.",
        hoursAgo: 140
    },
    {
        owner: "codecraft",
        content:
            "Node's built-in `node --test` runner is so fast now that I stopped reaching for heavier test frameworks on Express APIs.",
        hoursAgo: 190
    }
];

const SEED_SUBSCRIPTIONS = [
    // Demo user (vansh) subscribes to all 4 other creators
    ["vansh", "codecraft"],
    ["vansh", "cloudscale"],
    ["vansh", "designpulse"],
    ["vansh", "cinemaworld"],
    // Other creators subscribe to vansh (gives vansh 4 subscribers in Creator Studio & Channel)
    ["codecraft", "vansh"],
    ["cloudscale", "vansh"],
    ["designpulse", "vansh"],
    ["cinemaworld", "vansh"],
    // Cross-subscriptions between other creators
    ["codecraft", "cloudscale"],
    ["codecraft", "designpulse"],
    ["cloudscale", "codecraft"],
    ["cloudscale", "cinemaworld"],
    ["designpulse", "codecraft"],
    ["designpulse", "cinemaworld"],
    ["cinemaworld", "designpulse"]
];

async function seed() {
    await connectDB();

    const demoEmails = SEED_USERS.map((u) => u.email);
    const existingUsers = await User.find({ email: { $in: demoEmails } }).select("_id").lean();
    const existingUserIds = existingUsers.map((u) => u._id);

    if (existingUserIds.length) {
        const existingVideos = await Video.find({ owner: { $in: existingUserIds } }).select("_id").lean();
        const existingVideoIds = existingVideos.map((v) => v._id);
        const existingComments = await Comment.find({
            $or: [{ owner: { $in: existingUserIds } }, { video: { $in: existingVideoIds } }]
        })
            .select("_id")
            .lean();
        const existingCommentIds = existingComments.map((c) => c._id);

        await Promise.all([
            Like.deleteMany({
                $or: [
                    { likedBy: { $in: existingUserIds } },
                    { video: { $in: existingVideoIds } },
                    { comment: { $in: existingCommentIds } }
                ]
            }),
            Comment.deleteMany({ _id: { $in: existingCommentIds } }),
            Playlist.deleteMany({ owner: { $in: existingUserIds } }),
            Subscription.deleteMany({
                $or: [
                    { subscriber: { $in: existingUserIds } },
                    { channel: { $in: existingUserIds } }
                ]
            }),
            Tweet.deleteMany({ owner: { $in: existingUserIds } }),
            Video.deleteMany({ _id: { $in: existingVideoIds } }),
            User.deleteMany({ _id: { $in: existingUserIds } })
        ]);
        console.log(`Cleaned up previous seeded data for ${existingUserIds.length} demo accounts.`);
    }

    // 1. Create users (sequentially so bcrypt pre-save hook hashes passwords cleanly)
    const userByUsername = new Map();
    for (const userData of SEED_USERS) {
        const created = await User.create({
            ...userData,
            password: DEMO_PASSWORD
        });
        userByUsername.set(created.username, created);
    }

    // 2. Create videos with realistic staggered createdAt dates
    const videoByKey = new Map();
    for (const item of SEED_VIDEOS) {
        const owner = userByUsername.get(item.ownerUsername);
        const video = await Video.create({
            title: item.title,
            description: item.description,
            videoFile: item.videoFile,
            thumbnail: item.thumbnail,
            duration: item.duration,
            views: item.views,
            isPublished: item.isPublished,
            owner: owner._id,
            createdAt: item.createdAt,
            updatedAt: item.createdAt
        });
        videoByKey.set(item.key, video);
    }

    // 3. Create subscriptions
    await Subscription.insertMany(
        SEED_SUBSCRIPTIONS.map(([subName, channelName]) => ({
            subscriber: userByUsername.get(subName)._id,
            channel: userByUsername.get(channelName)._id
        }))
    );

    // 4. Create video likes across videos
    const videoLikePairs = [
        ["vansh-mern-architecture", ["codecraft", "cloudscale", "designpulse", "cinemaworld"]],
        ["cloudscale-distributed-caching", ["vansh", "codecraft", "designpulse", "cinemaworld"]],
        ["codecraft-react-perf", ["vansh", "cloudscale", "designpulse"]],
        ["designpulse-dark-ui", ["vansh", "codecraft", "cinemaworld"]],
        ["vansh-mongo-pipelines", ["codecraft", "cloudscale", "designpulse"]],
        ["cinemaworld-alpine-4k", ["vansh", "codecraft", "cloudscale", "designpulse"]],
        ["cloudscale-docker-k8s", ["vansh", "codecraft"]],
        ["codecraft-css-grid", ["vansh", "designpulse"]],
        ["vansh-jwt-security", ["codecraft", "cloudscale", "cinemaworld"]],
        ["designpulse-motion", ["codecraft", "cinemaworld"]],
        ["cloudscale-api-observability", ["vansh", "codecraft"]],
        ["cinemaworld-night-tokyo", ["vansh", "designpulse", "cloudscale"]],
        ["codecraft-testing-apis", ["vansh", "cloudscale"]]
    ];

    const likeDocs = [];
    for (const [videoKey, likers] of videoLikePairs) {
        const video = videoByKey.get(videoKey);
        for (const username of likers) {
            likeDocs.push({
                video: video._id,
                likedBy: userByUsername.get(username)._id
            });
        }
    }

    // 5. Create comments & comment likes
    for (const c of SEED_COMMENTS) {
        const createdAt = new Date(Date.now() - c.hoursAgo * 60 * 60 * 1000);
        const comment = await Comment.create({
            content: c.content,
            video: videoByKey.get(c.videoKey)._id,
            owner: userByUsername.get(c.author)._id,
            createdAt,
            updatedAt: createdAt
        });
        for (const liker of c.likedBy || []) {
            likeDocs.push({
                comment: comment._id,
                likedBy: userByUsername.get(liker)._id
            });
        }
    }

    await Like.insertMany(likeDocs);

    // 6. Create playlists
    const vanshUser = userByUsername.get("vansh");
    const codecraftUser = userByUsername.get("codecraft");
    await Playlist.insertMany([
        {
            name: "Full-Stack Architecture & Node.js",
            description: "Backend engineering, MongoDB pipelines, JWT authentication, and scalable API design.",
            owner: vanshUser._id,
            videos: [
                videoByKey.get("vansh-mern-architecture")._id,
                videoByKey.get("vansh-mongo-pipelines")._id,
                videoByKey.get("vansh-jwt-security")._id,
                videoByKey.get("cloudscale-api-observability")._id
            ]
        },
        {
            name: "System Design & Cloud Scale",
            description: "High-throughput caching, zero-downtime deployments, and production reliability.",
            owner: vanshUser._id,
            videos: [
                videoByKey.get("cloudscale-distributed-caching")._id,
                videoByKey.get("cloudscale-docker-k8s")._id,
                videoByKey.get("cloudscale-api-observability")._id
            ]
        },
        {
            name: "Watch Later",
            description: "Saved UI engineering, design systems, and 4K cinema inspiration.",
            owner: vanshUser._id,
            videos: [
                videoByKey.get("codecraft-react-perf")._id,
                videoByKey.get("designpulse-dark-ui")._id,
                videoByKey.get("cinemaworld-alpine-4k")._id,
                videoByKey.get("cinemaworld-night-tokyo")._id
            ]
        },
        {
            name: "Frontend Craft & Testing",
            description: "React rendering performance, responsive CSS Grid layouts, and fast API testing.",
            owner: codecraftUser._id,
            videos: [
                videoByKey.get("codecraft-react-perf")._id,
                videoByKey.get("codecraft-css-grid")._id,
                videoByKey.get("codecraft-testing-apis")._id,
                videoByKey.get("designpulse-motion")._id
            ]
        }
    ]);

    // 7. Create community posts (tweets)
    await Tweet.insertMany(
        SEED_TWEETS.map((t) => {
            const createdAt = new Date(Date.now() - t.hoursAgo * 60 * 60 * 1000);
            return {
                content: t.content,
                owner: userByUsername.get(t.owner)._id,
                createdAt,
                updatedAt: createdAt
            };
        })
    );

    // 8. Populate watch history for demo account
    await User.findByIdAndUpdate(vanshUser._id, {
        $set: {
            watchHistory: [
                videoByKey.get("cloudscale-distributed-caching")._id,
                videoByKey.get("codecraft-react-perf")._id,
                videoByKey.get("cinemaworld-alpine-4k")._id,
                videoByKey.get("designpulse-dark-ui")._id,
                videoByKey.get("cloudscale-docker-k8s")._id,
                videoByKey.get("cinemaworld-night-tokyo")._id
            ]
        }
    });

    console.log("Database seeded successfully!");
    console.log(`- Users: ${SEED_USERS.length}`);
    console.log(`- Videos: ${SEED_VIDEOS.length} (${SEED_VIDEOS.filter((v) => v.isPublished).length} published, 1 draft)`);
    console.log(`- Comments: ${SEED_COMMENTS.length}`);
    console.log(`- Likes: ${likeDocs.length}`);
    console.log(`- Subscriptions: ${SEED_SUBSCRIPTIONS.length}`);
    console.log(`- Playlists: 4`);
    console.log(`- Community posts: ${SEED_TWEETS.length}`);
    console.log(`Demo login -> email: demo@streamly.dev | username: vansh | password: ${DEMO_PASSWORD}`);
}

seed()
    .then(async () => {
        await mongoose.disconnect();
        process.exit(0);
    })
    .catch(async (error) => {
        console.error("Seed failed:", error);
        await mongoose.disconnect().catch(() => {});
        process.exit(1);
    });
