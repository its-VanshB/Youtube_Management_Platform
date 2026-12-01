import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import VideoCard from "../components/VideoCard";
import { CheckIcon } from "../components/Icons";
import { formatRelativeTime, formatViews } from "../utils";

export default function Channel() {
  const { username } = useParams();
  const { user, notify, refreshSubscriptions } = useAuth();
  const navigate = useNavigate();

  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [tweets, setTweets] = useState([]);
  const [tab, setTab] = useState("videos");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setTab("videos");

    api(`/users/c/${encodeURIComponent(username)}`)
      .then(async (profile) => {
        if (!active) return;
        setChannel(profile);
        const [vidData, plData, twData] = await Promise.all([
          api(`/videos?userId=${profile._id}&limit=30`).catch(() => ({ docs: [] })),
          api(`/playlists/user/${profile._id}`).catch(() => []),
          api(`/tweets/user/${profile._id}`).catch(() => [])
        ]);
        if (!active) return;
        setVideos(vidData?.docs || []);
        setPlaylists(plData || []);
        setTweets(twData || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Channel not found");
        setChannel(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [username]);

  const handleSubscribe = async () => {
    if (!user) {
      notify("Sign in to subscribe", "info");
      navigate("/login");
      return;
    }
    try {
      const res = await api(`/subscriptions/c/${channel._id}`, {
        method: "PATCH",
        body: "{}"
      });
      setChannel((prev) =>
        prev
          ? {
              ...prev,
              isSubscribed: res.isSubscribed,
              subscriberCount: res.subscriberCount
            }
          : prev
      );
      refreshSubscriptions();
      notify(res.isSubscribed ? "Subscribed" : "Unsubscribed", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPost.trim()) return;
    setPosting(true);
    try {
      const created = await api("/tweets", {
        method: "POST",
        body: JSON.stringify({ content: newPost.trim() })
      });
      setTweets((prev) => [created, ...prev]);
      setNewPost("");
      notify("Post published", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="skeleton skeleton-banner" />
      </div>
    );
  }

  if (error || !channel) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <h3>{error || "Channel not found"}</h3>
          <Link className="pill-btn pill-btn-accent" to="/">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = user && String(user._id) === String(channel._id);

  return (
    <div className="page-container channel-page">
      {channel.coverImage && (
        <div
          className="channel-banner"
          style={{ backgroundImage: `url(${channel.coverImage})` }}
        />
      )}

      <header className="channel-head">
        <Avatar src={channel.avatar} name={channel.fullname} size={116} />
        <div className="channel-head-meta">
          <h1>{channel.fullname}</h1>
          <p className="muted">
            @{channel.username} • {formatViews(channel.subscriberCount)} subscriber
            {channel.subscriberCount === 1 ? "" : "s"} • {channel.videosCount || videos.length} video
            {(channel.videosCount || videos.length) === 1 ? "" : "s"}
          </p>
          <div className="channel-head-actions">
            {isOwner ? (
              <>
                <Link className="pill-btn pill-btn-surface btn-sm" to="/settings">
                  Customize channel
                </Link>
                <Link className="pill-btn pill-btn-surface btn-sm" to="/studio">
                  Manage videos
                </Link>
              </>
            ) : (
              <button
                type="button"
                className={`pill-btn btn-sm ${
                  channel.isSubscribed ? "pill-btn-surface" : "pill-btn-contrast"
                }`}
                onClick={handleSubscribe}
              >
                {channel.isSubscribed && <CheckIcon width={15} height={15} />}
                {channel.isSubscribed ? "Subscribed" : "Subscribe"}
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "videos"}
          className={`tab ${tab === "videos" ? "active" : ""}`}
          onClick={() => setTab("videos")}
        >
          Videos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "playlists"}
          className={`tab ${tab === "playlists" ? "active" : ""}`}
          onClick={() => setTab("playlists")}
        >
          Playlists
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "community"}
          className={`tab ${tab === "community" ? "active" : ""}`}
          onClick={() => setTab("community")}
        >
          Posts
        </button>
      </div>

      {tab === "videos" && (
        videos.length ? (
          <section className="feed-grid">
            {videos.map((v) => (
              <VideoCard key={v._id} video={v} />
            ))}
          </section>
        ) : (
          <div className="empty-state">
            <h3>No videos published yet</h3>
            <p>
              {isOwner
                ? "Upload your first video to start building your channel."
                : "This channel hasn't uploaded any public videos yet."}
            </p>
            {isOwner && (
              <Link className="pill-btn pill-btn-accent" to="/upload">
                Upload video
              </Link>
            )}
          </div>
        )
      )}

      {tab === "playlists" && (
        playlists.length ? (
          <section className="playlist-grid">
            {playlists.map((pl) => (
              <Link className="playlist-card" key={pl._id} to={`/playlist/${pl._id}`}>
                <div className="playlist-cover">
                  {pl.videos?.[0]?.thumbnail ? (
                    <img src={pl.videos[0].thumbnail} alt={pl.name} />
                  ) : (
                    <div className="playlist-placeholder">Empty playlist</div>
                  )}
                  <span className="pill-duration">{(pl.videos || []).length} videos</span>
                </div>
                <h3>{pl.name}</h3>
                {pl.description && <p className="muted-sm">{pl.description}</p>}
              </Link>
            ))}
          </section>
        ) : (
          <div className="empty-state">
            <h3>No playlists yet</h3>
          </div>
        )
      )}

      {tab === "community" && (
        <div className="narrow-stack">
          {isOwner && (
            <form className="panel-card form-stack" onSubmit={handleCreatePost}>
              <textarea
                rows={3}
                placeholder="Share an update with your subscribers..."
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
              />
              <div className="row-end">
                <button
                  type="submit"
                  className="pill-btn pill-btn-accent btn-sm"
                  disabled={posting || !newPost.trim()}
                >
                  {posting ? "Posting..." : "Post"}
                </button>
              </div>
            </form>
          )}

          {tweets.length ? (
            tweets.map((tweet) => (
              <article className="tweet-card" key={tweet._id}>
                <div className="tweet-head">
                  <Avatar src={channel.avatar} name={channel.fullname} size={38} />
                  <div>
                    <strong>{channel.fullname}</strong>
                    <span className="muted-sm"> • {formatRelativeTime(tweet.createdAt)}</span>
                  </div>
                </div>
                <p className="tweet-body">{tweet.content}</p>
              </article>
            ))
          ) : (
            <div className="empty-state">
              <h3>No community posts yet</h3>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
