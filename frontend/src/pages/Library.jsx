import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import VideoCard from "../components/VideoCard";
import { CheckIcon, EditIcon, PlusIcon, TrashIcon } from "../components/Icons";
import { formatRelativeTime, formatViews } from "../utils";

function RequireAuth({ title }) {
  return (
    <div className="page-container">
      <div className="empty-state">
        <h3>Sign in to view {title}</h3>
        <p>Your watch history, liked videos, subscriptions, and playlists appear here once signed in.</p>
        <Link className="pill-btn pill-btn-accent" to="/login">
          Sign in
        </Link>
      </div>
    </div>
  );
}

export function HistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      if (!authLoading) setLoading(false);
      return;
    }
    api("/users/history")
      .then((data) => setVideos(data || []))
      .catch(() => setVideos([]))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  if (!authLoading && !user) return <RequireAuth title="Watch history" />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Watch history</h1>
          <p className="muted">Videos you&apos;ve recently watched.</p>
        </div>
      </div>

      {loading ? (
        <p className="muted">Loading watch history...</p>
      ) : videos.length ? (
        <section className="feed-grid">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} />
          ))}
        </section>
      ) : (
        <div className="empty-state">
          <h3>No watch history yet</h3>
          <p>Videos you watch will be listed here automatically.</p>
          <Link className="pill-btn pill-btn-accent" to="/">
            Browse videos
          </Link>
        </div>
      )}
    </div>
  );
}

export function LikedPage() {
  const { user, loading: authLoading } = useAuth();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      if (!authLoading) setLoading(false);
      return;
    }
    api("/likes/videos")
      .then((data) => setVideos(data || []))
      .catch(() => setVideos([]))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  if (!authLoading && !user) return <RequireAuth title="Liked videos" />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Liked videos</h1>
          <p className="muted">
            {videos.length} video{videos.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {loading ? (
        <p className="muted">Loading liked videos...</p>
      ) : videos.length ? (
        <section className="feed-grid">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} />
          ))}
        </section>
      ) : (
        <div className="empty-state">
          <h3>No liked videos yet</h3>
          <p>Tap Like on videos you enjoy to save them here.</p>
          <Link className="pill-btn pill-btn-accent" to="/">
            Explore videos
          </Link>
        </div>
      )}
    </div>
  );
}

export function SubscriptionsPage() {
  const { user, loading: authLoading, notify, refreshSubscriptions } = useAuth();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      if (!authLoading) setLoading(false);
      return;
    }
    api("/subscriptions/channels")
      .then((data) => setChannels(data || []))
      .catch(() => setChannels([]))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const handleUnsubscribe = async (channelId) => {
    try {
      await api(`/subscriptions/c/${channelId}`, { method: "PATCH", body: "{}" });
      setChannels((prev) => prev.filter((c) => c._id !== channelId));
      refreshSubscriptions();
      notify("Subscription removed", "info");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (!authLoading && !user) return <RequireAuth title="Subscriptions" />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Subscriptions</h1>
          <p className="muted">
            {channels.length} channel{channels.length === 1 ? "" : "s"} you follow
          </p>
        </div>
      </div>

      {loading ? (
        <p className="muted">Loading subscriptions...</p>
      ) : channels.length ? (
        <section className="channel-grid">
          {channels.map((ch) => (
            <div className="channel-card" key={ch._id}>
              <Link to={`/c/${ch.username}`} className="channel-card-link">
                <Avatar src={ch.avatar} name={ch.fullname} size={52} />
                <div>
                  <strong>{ch.fullname}</strong>
                  <span className="muted-sm">@{ch.username}</span>
                  <span className="muted-sm">
                    {formatViews(ch.subscriberCount || 0)} subscriber
                    {(ch.subscriberCount || 0) === 1 ? "" : "s"}
                  </span>
                </div>
              </Link>
              <button
                type="button"
                className="pill-btn pill-btn-surface btn-xs"
                onClick={() => handleUnsubscribe(ch._id)}
              >
                <CheckIcon width={14} height={14} /> Subscribed
              </button>
            </div>
          ))}
        </section>
      ) : (
        <div className="empty-state">
          <h3>No subscriptions yet</h3>
          <p>Subscribe to channels to see them here and in your sidebar.</p>
          <Link className="pill-btn pill-btn-accent" to="/">
            Discover creators
          </Link>
        </div>
      )}
    </div>
  );
}

export function PlaylistsPage() {
  const { user, loading: authLoading, notify } = useAuth();
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!user) {
      if (!authLoading) setLoading(false);
      return;
    }
    api(`/playlists/user/${user._id}`)
      .then((data) => setPlaylists(data || []))
      .catch(() => setPlaylists([]))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const created = await api("/playlists", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), description: description.trim() })
      });
      setPlaylists((prev) => [created, ...prev]);
      setName("");
      setDescription("");
      notify("Playlist created", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (playlistId) => {
    try {
      await api(`/playlists/${playlistId}`, { method: "DELETE" });
      setPlaylists((prev) => prev.filter((p) => p._id !== playlistId));
      notify("Playlist deleted", "info");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (!authLoading && !user) return <RequireAuth title="Playlists" />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Playlists</h1>
          <p className="muted">Group videos into collections you can revisit anytime.</p>
        </div>
      </div>

      <form className="panel-card playlist-create-bar" onSubmit={handleCreate}>
        <input
          required
          placeholder="New playlist name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button type="submit" className="pill-btn pill-btn-accent btn-sm" disabled={creating}>
          <PlusIcon width={16} height={16} /> {creating ? "Creating..." : "Create"}
        </button>
      </form>

      {loading ? (
        <p className="muted">Loading playlists...</p>
      ) : playlists.length ? (
        <section className="playlist-grid">
          {playlists.map((pl) => (
            <div className="playlist-card" key={pl._id}>
              <Link to={`/playlist/${pl._id}`} className="playlist-cover">
                {pl.videos?.[0]?.thumbnail ? (
                  <img src={pl.videos[0].thumbnail} alt={pl.name} />
                ) : (
                  <div className="playlist-placeholder">Empty playlist</div>
                )}
                <span className="pill-duration">{(pl.videos || []).length} videos</span>
              </Link>
              <div className="playlist-card-foot">
                <div>
                  <Link to={`/playlist/${pl._id}`}>
                    <h3>{pl.name}</h3>
                  </Link>
                  {pl.description && <p className="muted-sm">{pl.description}</p>}
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete ${pl.name}`}
                  onClick={() => handleDelete(pl._id)}
                >
                  <TrashIcon width={16} height={16} />
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : (
        <div className="empty-state">
          <h3>No playlists yet</h3>
          <p>Create a playlist above or click Save on any video.</p>
        </div>
      )}
    </div>
  );
}

export function PlaylistDetailPage() {
  const { id } = useParams();
  const { user, notify } = useAuth();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api(`/playlists/${id}`)
      .then(setPlaylist)
      .catch(() => setPlaylist(null))
      .finally(() => setLoading(false));
  }, [id]);

  const removeVideo = async (videoId) => {
    try {
      await api(`/playlists/${id}/remove/${videoId}`, { method: "PATCH", body: "{}" });
      setPlaylist((prev) =>
        prev ? { ...prev, videos: prev.videos.filter((v) => v._id !== videoId) } : prev
      );
      notify("Removed from playlist", "info");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <p className="muted">Loading playlist...</p>
      </div>
    );
  }
  if (!playlist) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <h3>Playlist not found</h3>
          <button
            type="button"
            className="pill-btn pill-btn-accent"
            onClick={() => navigate("/playlists")}
          >
            Back to playlists
          </button>
        </div>
      </div>
    );
  }

  const isOwner = user && String(user._id) === String(playlist.owner?._id || playlist.owner);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>{playlist.name}</h1>
          {playlist.description && <p className="muted">{playlist.description}</p>}
          <p className="muted-sm">
            {(playlist.videos || []).length} videos
            {playlist.owner?.fullname ? ` • ${playlist.owner.fullname}` : ""}
          </p>
        </div>
      </div>

      {(playlist.videos || []).length ? (
        <section className="feed-grid">
          {playlist.videos.map((video) => (
            <VideoCard
              key={video._id}
              video={video}
              action={
                isOwner ? (
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Remove ${video.title}`}
                    onClick={() => removeVideo(video._id)}
                  >
                    <TrashIcon width={15} height={15} />
                  </button>
                ) : null
              }
            />
          ))}
        </section>
      ) : (
        <div className="empty-state">
          <h3>No videos in this playlist</h3>
          <Link className="pill-btn pill-btn-accent" to="/">
            Find videos to save
          </Link>
        </div>
      )}
    </div>
  );
}

export function CommunityPage() {
  const { user, notify } = useAuth();
  const [tweets, setTweets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    api("/tweets")
      .then((data) => setTweets(data || []))
      .catch(() => setTweets([]))
      .finally(() => setLoading(false));
  }, []);

  const handlePost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const created = await api("/tweets", {
        method: "POST",
        body: JSON.stringify({ content: content.trim() })
      });
      setTweets((prev) => [created, ...prev]);
      setContent("");
      notify("Post published", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setPosting(false);
    }
  };

  const handleUpdate = async (tweetId) => {
    if (!editValue.trim()) return;
    try {
      const updated = await api(`/tweets/${tweetId}`, {
        method: "PATCH",
        body: JSON.stringify({ content: editValue.trim() })
      });
      setTweets((prev) => prev.map((t) => (t._id === tweetId ? updated : t)));
      setEditingId(null);
      notify("Post updated", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleDelete = async (tweetId) => {
    try {
      await api(`/tweets/${tweetId}`, { method: "DELETE" });
      setTweets((prev) => prev.filter((t) => t._id !== tweetId));
      notify("Post deleted", "info");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div className="page-container narrow">
      <div className="page-header">
        <div>
          <h1>Community</h1>
          <p className="muted">Short updates and conversations from Streamly creators.</p>
        </div>
      </div>

      {user ? (
        <form className="panel-card form-stack" onSubmit={handlePost} style={{ marginBottom: 22 }}>
          <textarea
            rows={3}
            placeholder="Share an update with your audience..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <div className="row-end">
            <button
              type="submit"
              className="pill-btn pill-btn-accent btn-sm"
              disabled={posting || !content.trim()}
            >
              {posting ? "Publishing..." : "Post"}
            </button>
          </div>
        </form>
      ) : (
        <div
          className="panel-card"
          style={{
            marginBottom: 22,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16
          }}
        >
          <p className="muted" style={{ margin: 0 }}>
            Sign in to publish community posts.
          </p>
          <Link className="pill-btn pill-btn-accent btn-sm" to="/login">
            Sign in
          </Link>
        </div>
      )}

      {loading ? (
        <p className="muted">Loading posts...</p>
      ) : tweets.length ? (
        <div className="narrow-stack">
          {tweets.map((tweet) => {
            const owner = tweet.owner || {};
            const canEdit = user && String(user._id) === String(owner._id);
            const isEditing = editingId === tweet._id;
            return (
              <article className="tweet-card" key={tweet._id}>
                <div className="tweet-head-row">
                  <Link to={owner.username ? `/c/${owner.username}` : "/"} className="tweet-head">
                    <Avatar src={owner.avatar} name={owner.fullname || owner.username} size={40} />
                    <div>
                      <strong>{owner.fullname || owner.username || "Creator"}</strong>
                      <span className="muted-sm">
                        {" "}@{owner.username} • {formatRelativeTime(tweet.createdAt)}
                      </span>
                    </div>
                  </Link>
                  {canEdit && !isEditing && (
                    <div className="row-end">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Edit post"
                        onClick={() => {
                          setEditingId(tweet._id);
                          setEditValue(tweet.content);
                        }}
                      >
                        <EditIcon width={15} height={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label="Delete post"
                        onClick={() => handleDelete(tweet._id)}
                      >
                        <TrashIcon width={15} height={15} />
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="form-stack" style={{ marginTop: 12 }}>
                    <textarea
                      rows={3}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                    />
                    <div className="row-end">
                      <button
                        type="button"
                        className="pill-btn pill-btn-ghost btn-xs"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="pill-btn pill-btn-accent btn-xs"
                        onClick={() => handleUpdate(tweet._id)}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="tweet-body">{tweet.content}</p>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <h3>No community posts yet</h3>
          <p>Be the first creator to post an update.</p>
        </div>
      )}
    </div>
  );
}
