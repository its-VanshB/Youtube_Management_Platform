import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import "dotenv/config";

const { app } = await import("../src/app.js");
const { buildMongoUri } = await import("../src/db/connectDB.js");
const { User } = await import("../src/models/user.model.js");
const { Comment } = await import("../src/models/comment.model.js");
const { Playlist } = await import("../src/models/playlist.model.js");

test("root route returns API status JSON", async () => {
    const response = await request(app).get("/");
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
});

test("health check returns success", async () => {
    const response = await request(app).get("/api/v1/health-check");
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
});

test("unknown routes return JSON 404", async () => {
    const response = await request(app).get("/api/v1/not-a-route");
    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
});

test("protected route rejects missing token", async () => {
    const response = await request(app).get("/api/v1/users/me");
    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
});

test("login validates required fields", async () => {
    const response = await request(app).post("/api/v1/users/login").send({});
    assert.equal(response.status, 400);
});

test("refresh-token handles missing body without crashing", async () => {
    const response = await request(app).post("/api/v1/users/refresh-token");
    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
});

test("invalid ObjectIds return 400 instead of 500", async () => {
    const [videoRes, commentRes, playlistRes, tweetsRes] = await Promise.all([
        request(app).get("/api/v1/videos/not-an-id"),
        request(app).get("/api/v1/comments/video/not-an-id"),
        request(app).get("/api/v1/playlists/not-an-id"),
        request(app).get("/api/v1/tweets/user/not-an-id")
    ]);
    assert.equal(videoRes.status, 400);
    assert.equal(commentRes.status, 400);
    assert.equal(playlistRes.status, 400);
    assert.equal(tweetsRes.status, 400);
});

test("register rejects missing required text fields cleanly", async () => {
    const response = await request(app).post("/api/v1/users/register").send({
        fullname: "Test User",
        email: "test@example.com"
    });
    assert.equal(response.status, 400);
    assert.match(response.body.message, /all fields are required/i);
});

test("User model allows registration without avatar or coverImage", async () => {
    const user = new User({
        username: "noavataruser",
        email: "noavatar@example.com",
        fullname: "No Avatar",
        password: "password123"
    });
    await assert.doesNotReject(() => user.validate());
    assert.equal(user.avatar, "");
    assert.equal(user.coverImage, "");
});

test("buildMongoUri appends database name when missing and preserves query params", () => {
    assert.equal(
        buildMongoUri("mongodb://127.0.0.1:27017"),
        "mongodb://127.0.0.1:27017/videotube"
    );
    assert.equal(
        buildMongoUri("mongodb+srv://user:pass@cluster0.example.mongodb.net/?retryWrites=true"),
        "mongodb+srv://user:pass@cluster0.example.mongodb.net/videotube?retryWrites=true"
    );
    assert.equal(
        buildMongoUri("mongodb+srv://user:pass@cluster0.example.mongodb.net/customdb?retryWrites=true"),
        "mongodb+srv://user:pass@cluster0.example.mongodb.net/customdb?retryWrites=true"
    );
});

test("Comment model exposes aggregatePaginate plugin", () => {
    assert.equal(typeof Comment.aggregatePaginate, "function");
});

test("Playlist model allows empty description", async () => {
    const playlist = new Playlist({
        name: "Watch Later",
        owner: "507f1f77bcf86cd799439011"
    });
    await assert.doesNotReject(() => playlist.validate());
    assert.equal(playlist.description, "");
});

test("User model generates tokens with configured secrets", () => {
    const user = new User({
        username: "alice",
        email: "alice@example.com",
        fullname: "Alice",
        avatar: "https://example.com/a.png",
        password: "secretpassword"
    });
    assert.ok(user.generateAccessToken());
    assert.ok(user.generateRefreshToken());
});
