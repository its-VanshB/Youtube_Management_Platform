import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import VideoCard from "../components/VideoCard";
import PlaylistModal from "../components/PlaylistModal";
import {
  CheckIcon,
  EditIcon,
  PlaylistIcon,
  ShareIcon,
  TheaterIcon,
  ThumbsUpIcon,
  TrashIcon
} from "../components/Icons";
import { formatRelativeTime, formatViews } from "../utils";

export default function Watch() {
  const { id } = useParams();
  const { user, notify, refreshSubscriptions } = useAuth();
  const navigate = useNavigate();

  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [upNext, setUpNext] = useState([]);
  const [upNextFilter, setUpNextFilter] = useState("all");

  const [comments, setComments] = useState([]);
  const [commentSort, setCommentSort] = useState("newest");
  const [commentText, setCommentText] = useState("");
  const [commentFocused, setCommentFocused] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingContent, setEditingContent] = useState("");

  const [descExpanded, setDescExpanded] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setDescExpanded(false);
    setUpNextFilter("all");

    Promise.all([
      api(`/videos/${id}`),
      api(`/comments/video/${id}`).catch(() => ({ docs: [] })),
      api("/videos?limit=16").catch(() => ({ docs: [] }))
    ])
      .then(([videoData, commentData, feedData]) => {
        if (!active) return;
        setVideo(videoData);
        setComments(commentData?.docs || []);
        setUpNext((feedData?.docs || []).filter((item) => item._id !== id));
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Video unavailable");
        setVideo(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const sortedComments = useMemo(() => {
    const list = [...comments];
    if (commentSort === "top") {
      list.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
    }
    return list;
  }, [comments, commentSort]);

  const filteredUpNext = useMemo(() => {
    if (upNextFilter === "creator" && video?.owner?._id) {
      return upNext.filter((item) => String(item.owner?._id) === String(video.owner._id));
    }
    return upNext.slice(0, 12);
  }, [upNext, upNextFilter, video?.owner?._id]);

  const requireLogin = (actionLabel) => {
    if (!user) {
      notify(`Sign in to ${actionLabel}`, "info");
      navigate("/login");
      return false;
    }
    return true;
  };

  const handleToggleLike = async () => {
    if (!requireLogin("like videos")) return;
    try {
      const res = await api(`/likes/video/${id}`, { method: "PATCH", body: "{}" });
      setVideo((prev) =>
        prev ? { ...prev, isLiked: res.isLiked, likesCount: res.likesCount } : prev
      );
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleToggleSubscribe = async () => {
    if (!requireLogin("subscribe to channels") || !video?.owner?._id) return;
    try {
      const res = await api(`/subscriptions/c/${video.owner._id}`, {
        method: "PATCH",
        body: "{}"
      });
      setVideo((prev) =>
        prev
          ? {
              ...prev,
              isSubscribed: res.isSubscribed,
              subscriberCount: res.subscriberCount
            }
          : prev
      );
      refreshSubscriptions();
      notify(res.isSubscribed ? "Subscribed" : "Subscription removed", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify("Link copied to clipboard", "success");
    } catch {
      notify("Copy the URL from your browser address bar", "info");
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!requireLogin("post comments")) return;
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const created = await api(`/comments/video/${id}`, {
        method: "POST",
        body: JSON.stringify({ content: commentText.trim() })
      });
      setComments((prev) => [created, ...prev]);
      setCommentText("");
      setCommentFocused(false);
      notify("Comment added", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setPostingComment(false);
    }
  };

  const handleUpdateComment = async (commentId) => {
    if (!editingContent.trim()) return;
    try {
      const updated = await api(`/comments/${commentId}`, {
        method: "PATCH",
        body: JSON.stringify({ content: editingContent.trim() })
      });
      setComments((prev) =>
        prev.map((c) => (c._id === commentId ? { ...c, content: updated.content } : c))
      );
      setEditingCommentId(null);
      setEditingContent("");
      notify("Comment updated", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api(`/comments/${commentId}`, { method: "DELETE" });
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      notify("Comment deleted", "info");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleToggleCommentLike = async (commentId) => {
    if (!requireLogin("like comments")) return;
    try {
      const res = await api(`/likes/comment/${commentId}`, { method: "PATCH", body: "{}" });
      setComments((prev) =>
        prev.map((c) =>
          c._id === commentId ? { ...c, isLiked: res.isLiked, likesCount: res.likesCount } : c
        )
      );
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) {
    return (
      <div className="watch-page">
        <div className="watch-grid">
          <div>
            <div className="skeleton skeleton-player" />
            <div className="skeleton skeleton-line" style={{ marginTop: 18, height: 26, width: "68%" }} />
            <div className="skeleton skeleton-line short" style={{ marginTop: 12 }} />
          </div>
          <div className="upnext-stack">
            {Array.from({ length: 5 }).map((_, i) => (
              <div className="skeleton" key={i} style={{ height: 92, borderRadius: 10 }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <h3>{error || "Video unavailable"}</h3>
          <p>This video may have been deleted or set to draft by its creator.</p>
          <Link className="pill-btn pill-btn-accent" to="/">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const owner = video.owner || {};
  const isOwner = user && String(user._id) === String(owner._id);

  const playerNode = (
    <div className={`player-stage ${theaterMode ? "theater" : ""}`}>
      <video controls playsInline poster={video.thumbnail} src={video.videoFile} />
    </div>
  );

  return (
    <div className={`watch-page ${theaterMode ? "is-theater" : ""}`}>
      {theaterMode && <div className="theater-stage-wrap">{playerNode}</div>}

      <div className="watch-grid">
        <div className="watch-primary">
          {!theaterMode && playerNode}

          <div className="watch-heading">
            <div className="watch-title-row">
              <h1>{video.title}</h1>
              {!video.isPublished && <span className="badge-draft-inline">Draft</span>}
            </div>

            <div className="watch-meta-bar">
              <div className="watch-creator">
                <Link to={owner.username ? `/c/${owner.username}` : "/"} className="watch-creator-link">
                  <Avatar src={owner.avatar} name={owner.fullname || owner.username} size={42} />
                  <div>
                    <strong>{owner.fullname || owner.username || "Creator"}</strong>
                    <span className="muted-sm">
                      {formatViews(video.subscriberCount || 0)} subscriber
                      {(video.subscriberCount || 0) === 1 ? "" : "s"}
                    </span>
                  </div>
                </Link>

                {isOwner ? (
                  <Link className="pill-btn pill-btn-surface btn-sm" to="/studio">
                    Edit in Studio
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={`pill-btn btn-sm ${
                      video.isSubscribed ? "pill-btn-surface" : "pill-btn-contrast"
                    }`}
                    onClick={handleToggleSubscribe}
                  >
                    {video.isSubscribed && <CheckIcon width={15} height={15} />}
                    {video.isSubscribed ? "Subscribed" : "Subscribe"}
                  </button>
                )}
              </div>

              <div className="watch-actions">
                <button
                  type="button"
                  className={`pill-btn btn-sm ${
                    video.isLiked ? "pill-btn-accent-soft" : "pill-btn-surface"
                  }`}
                  onClick={handleToggleLike}
                  aria-pressed={Boolean(video.isLiked)}
                >
                  <ThumbsUpIcon filled={Boolean(video.isLiked)} width={17} height={17} />
                  <span>{formatViews(video.likesCount || 0)}</span>
                </button>

                <button
                  type="button"
                  className="pill-btn pill-btn-surface btn-sm"
                  onClick={() => {
                    if (requireLogin("save videos to playlists")) setPlaylistModalOpen(true);
                  }}
                >
                  <PlaylistIcon width={17} height={17} />
                  <span>Save</span>
                </button>

                <button
                  type="button"
                  className="pill-btn pill-btn-surface btn-sm"
                  onClick={handleShare}
                >
                  <ShareIcon width={16} height={16} />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  className={`pill-btn btn-sm theater-toggle-btn ${
                    theaterMode ? "pill-btn-accent-soft" : "pill-btn-surface"
                  }`}
                  onClick={() => setTheaterMode((v) => !v)}
                  title={theaterMode ? "Default view" : "Theater mode"}
                  aria-pressed={theaterMode}
                >
                  <TheaterIcon width={17} height={17} />
                </button>
              </div>
            </div>
          </div>

          <section
            className={`desc-card ${descExpanded ? "expanded" : ""}`}
            onClick={() => !descExpanded && setDescExpanded(true)}
          >
            <div className="desc-stats">
              <strong>{formatViews(video.views)} views</strong>
              <span>{formatRelativeTime(video.createdAt)}</span>
            </div>
            <p className={descExpanded ? "desc-full" : "desc-clamped"}>{video.description}</p>
            {video.description?.length > 140 && (
              <button
                type="button"
                className="text-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setDescExpanded((v) => !v);
                }}
              >
                {descExpanded ? "Show less" : "...more"}
              </button>
            )}
          </section>

          <section className="comments-block">
            <div className="comments-header">
              <h2>
                {comments.length} Comment{comments.length === 1 ? "" : "s"}
              </h2>
              <div className="comment-sort">
                <button
                  type="button"
                  className={`sort-link ${commentSort === "newest" ? "active" : ""}`}
                  onClick={() => setCommentSort("newest")}
                >
                  Newest
                </button>
                <button
                  type="button"
                  className={`sort-link ${commentSort === "top" ? "active" : ""}`}
                  onClick={() => setCommentSort("top")}
                >
                  Top
                </button>
              </div>
            </div>

            <form className="comment-form-row" onSubmit={handleAddComment}>
              <Avatar src={user?.avatar} name={user?.fullname || "Guest"} size={40} />
              <div className="comment-input-col">
                <input
                  className="underline-input"
                  value={commentText}
                  onFocus={() => setCommentFocused(true)}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={user ? "Add a comment..." : "Sign in to add a comment..."}
                  aria-label="Add a comment"
                />
                {(commentFocused || commentText) && (
                  <div className="row-end">
                    <button
                      type="button"
                      className="pill-btn pill-btn-ghost btn-xs"
                      onClick={() => {
                        setCommentText("");
                        setCommentFocused(false);
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="pill-btn pill-btn-accent btn-xs"
                      disabled={postingComment || !commentText.trim()}
                    >
                      {postingComment ? "Posting..." : "Comment"}
                    </button>
                  </div>
                )}
              </div>
            </form>

            {sortedComments.length === 0 ? (
              <p className="muted">No comments yet. Be the first to share your thoughts.</p>
            ) : (
              <div className="comment-list">
                {sortedComments.map((comment) => {
                  const cOwner = comment.owner || {};
                  const canEdit = user && String(user._id) === String(cOwner._id);
                  const isEditing = editingCommentId === comment._id;

                  return (
                    <article className="comment-row" key={comment._id}>
                      <Link to={cOwner.username ? `/c/${cOwner.username}` : "/"}>
                        <Avatar src={cOwner.avatar} name={cOwner.fullname || cOwner.username} size={38} />
                      </Link>
                      <div className="comment-content">
                        <div className="comment-meta">
                          <Link
                            to={cOwner.username ? `/c/${cOwner.username}` : "/"}
                            className="comment-handle"
                          >
                            @{cOwner.username || "user"}
                          </Link>
                          <span className="muted-sm">{formatRelativeTime(comment.createdAt)}</span>
                        </div>

                        {isEditing ? (
                          <div className="comment-edit">
                            <input
                              className="underline-input"
                              value={editingContent}
                              onChange={(e) => setEditingContent(e.target.value)}
                              aria-label="Edit comment"
                            />
                            <div className="row-end">
                              <button
                                type="button"
                                className="pill-btn pill-btn-ghost btn-xs"
                                onClick={() => setEditingCommentId(null)}
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                className="pill-btn pill-btn-accent btn-xs"
                                onClick={() => handleUpdateComment(comment._id)}
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="comment-text">{comment.content}</p>
                        )}

                        <div className="comment-bar">
                          <button
                            type="button"
                            className={`micro-action ${comment.isLiked ? "active" : ""}`}
                            onClick={() => handleToggleCommentLike(comment._id)}
                          >
                            <ThumbsUpIcon filled={Boolean(comment.isLiked)} width={15} height={15} />
                            <span>{comment.likesCount || 0}</span>
                          </button>

                          {canEdit && !isEditing && (
                            <>
                              <button
                                type="button"
                                className="micro-action"
                                onClick={() => {
                                  setEditingCommentId(comment._id);
                                  setEditingContent(comment.content);
                                }}
                              >
                                <EditIcon width={14} height={14} /> Edit
                              </button>
                              <button
                                type="button"
                                className="micro-action danger"
                                onClick={() => handleDeleteComment(comment._id)}
                              >
                                <TrashIcon width={14} height={14} /> Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="watch-rail" aria-label="Up next">
          <div className="rail-chips">
            <button
              type="button"
              className={`filter-chip ${upNextFilter === "all" ? "active" : ""}`}
              onClick={() => setUpNextFilter("all")}
            >
              All
            </button>
            {owner.fullname && (
              <button
                type="button"
                className={`filter-chip ${upNextFilter === "creator" ? "active" : ""}`}
                onClick={() => setUpNextFilter("creator")}
              >
                From {owner.fullname.split(" ")[0]}
              </button>
            )}
          </div>

          {filteredUpNext.length === 0 ? (
            <p className="muted-sm">No more videos in this filter.</p>
          ) : (
            <div className="upnext-stack">
              {filteredUpNext.map((item) => (
                <VideoCard key={item._id} video={item} compact />
              ))}
            </div>
          )}
        </aside>
      </div>

      <PlaylistModal
        videoId={id}
        open={playlistModalOpen}
        onClose={() => setPlaylistModalOpen(false)}
      />
    </div>
  );
}
