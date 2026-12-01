import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { CloseIcon, EditIcon, EyeIcon, ThumbsUpIcon, TrashIcon, UploadIcon } from "../components/Icons";
import { formatDuration, formatRelativeTime, formatViews } from "../utils";

export default function Studio() {
  const { user, loading: authLoading, notify } = useAuth();
  const [videos, setVideos] = useState([]);
  const [filterText, setFilterText] = useState("");
  const [stats, setStats] = useState({
    totalVideos: 0,
    publishedVideos: 0,
    totalViews: 0,
    totalLikes: 0,
    subscriberCount: 0
  });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editThumb, setEditThumb] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const editDialogRef = useRef(null);
  const deleteDialogRef = useRef(null);

  const loadStudio = async () => {
    setLoading(true);
    try {
      const data = await api("/videos/mine");
      setVideos(data?.videos || []);
      if (data?.stats) setStats(data.stats);
    } catch (err) {
      notify(err.message || "Failed to load studio", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadStudio();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading]);

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editing && !dialog.open) dialog.showModal();
    else if (!editing && dialog.open) dialog.close();
  }, [editing]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleting && !dialog.open) dialog.showModal();
    else if (!deleting && dialog.open) dialog.close();
  }, [deleting]);

  const filteredVideos = useMemo(() => {
    const term = filterText.trim().toLowerCase();
    if (!term) return videos;
    return videos.filter(
      (v) =>
        v.title.toLowerCase().includes(term) ||
        (v.description || "").toLowerCase().includes(term)
    );
  }, [videos, filterText]);

  const openEdit = (video) => {
    setEditing(video);
    setEditTitle(video.title);
    setEditDescription(video.description);
    setEditThumb(null);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      let body;
      if (editThumb) {
        body = new FormData();
        body.append("title", editTitle.trim());
        body.append("description", editDescription.trim());
        body.append("thumbnail", editThumb);
      } else {
        body = JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim()
        });
      }
      const updated = await api(`/videos/${editing._id}`, { method: "PATCH", body });
      setVideos((prev) =>
        prev.map((v) =>
          v._id === editing._id
            ? { ...v, title: updated.title, description: updated.description, thumbnail: updated.thumbnail }
            : v
        )
      );
      setEditing(null);
      notify("Video updated", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (video) => {
    try {
      const updated = await api(`/videos/${video._id}/toggle-publish`, {
        method: "PATCH",
        body: "{}"
      });
      setVideos((prev) =>
        prev.map((v) => (v._id === video._id ? { ...v, isPublished: updated.isPublished } : v))
      );
      setStats((prev) => ({
        ...prev,
        publishedVideos: prev.publishedVideos + (updated.isPublished ? 1 : -1)
      }));
      notify(updated.isPublished ? "Visibility set to Public" : "Moved to Drafts", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await api(`/videos/${deleting._id}`, { method: "DELETE" });
      setVideos((prev) => prev.filter((v) => v._id !== deleting._id));
      setStats((prev) => ({
        ...prev,
        totalVideos: Math.max(0, prev.totalVideos - 1),
        publishedVideos: Math.max(0, prev.publishedVideos - (deleting.isPublished ? 1 : 0))
      }));
      notify("Video deleted", "info");
      setDeleting(null);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <h3>Sign in to open Creator Studio</h3>
          <Link className="pill-btn pill-btn-accent" to="/login">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Channel content</h1>
          <p className="muted">Analytics, visibility controls, and video management.</p>
        </div>
        <Link className="pill-btn pill-btn-accent btn-sm" to="/upload">
          <UploadIcon width={16} height={16} /> Upload video
        </Link>
      </div>

      <section className="stats-grid">
        <div className="stat-card">
          <span className="muted-sm">Total views</span>
          <strong>{formatViews(stats.totalViews)}</strong>
        </div>
        <div className="stat-card">
          <span className="muted-sm">Subscribers</span>
          <strong>{formatViews(stats.subscriberCount)}</strong>
        </div>
        <div className="stat-card">
          <span className="muted-sm">Total likes</span>
          <strong>{formatViews(stats.totalLikes)}</strong>
        </div>
        <div className="stat-card">
          <span className="muted-sm">Published / Total</span>
          <strong>
            {stats.publishedVideos} / {stats.totalVideos}
          </strong>
        </div>
      </section>

      <section className="panel-card table-panel">
        <div className="panel-head studio-head">
          <h2>Uploads ({filteredVideos.length})</h2>
          <input
            className="studio-filter-input"
            type="search"
            placeholder="Filter your videos..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>

        {loading ? (
          <div style={{ padding: 22 }}>
            <p className="muted">Loading your videos...</p>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="empty-state compact">
            <h3>{filterText ? "No matching uploads" : "No videos uploaded yet"}</h3>
            <p>
              {filterText
                ? "Try clearing your filter."
                : "Upload your first video to manage it from Creator Studio."}
            </p>
            {!filterText && (
              <Link className="pill-btn pill-btn-accent btn-sm" to="/upload">
                Upload video
              </Link>
            )}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="studio-table">
              <thead>
                <tr>
                  <th>Video</th>
                  <th>Visibility</th>
                  <th>Views</th>
                  <th>Likes</th>
                  <th>Date</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredVideos.map((video) => (
                  <tr key={video._id}>
                    <td>
                      <Link to={`/watch/${video._id}`} className="studio-video-cell">
                        <div className="studio-thumb">
                          <img src={video.thumbnail} alt="" />
                          <span>{formatDuration(video.duration)}</span>
                        </div>
                        <div className="studio-video-text">
                          <strong>{video.title}</strong>
                          <span className="muted-sm">{video.description}</span>
                        </div>
                      </Link>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`status-pill ${video.isPublished ? "published" : "draft"}`}
                        onClick={() => handleTogglePublish(video)}
                        title="Toggle visibility"
                      >
                        {video.isPublished ? "Public" : "Draft"}
                      </button>
                    </td>
                    <td>
                      <span className="metric-inline">
                        <EyeIcon width={14} height={14} /> {formatViews(video.views)}
                      </span>
                    </td>
                    <td>
                      <span className="metric-inline">
                        <ThumbsUpIcon width={14} height={14} /> {formatViews(video.likesCount)}
                      </span>
                    </td>
                    <td className="muted-sm">{formatRelativeTime(video.createdAt)}</td>
                    <td className="align-right">
                      <div className="row-end">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEdit(video)}
                          aria-label={`Edit ${video.title}`}
                        >
                          <EditIcon width={16} height={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => setDeleting(video)}
                          aria-label={`Delete ${video.title}`}
                        >
                          <TrashIcon width={16} height={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <dialog
        ref={editDialogRef}
        className="modal-dialog"
        onCancel={(e) => {
          e.preventDefault();
          setEditing(null);
        }}
        onClick={(e) => {
          if (e.target === editDialogRef.current) setEditing(null);
        }}
      >
        <div className="modal-header">
          <h2>Edit video details</h2>
          <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <form className="modal-body form-stack" onSubmit={handleSaveEdit}>
          <label className="field">
            <span>Title</span>
            <input required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea
              required
              rows={4}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Replace thumbnail (optional)</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setEditThumb(e.target.files?.[0] || null)}
            />
          </label>
          <div className="row-end">
            <button type="button" className="pill-btn pill-btn-ghost btn-sm" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" className="pill-btn pill-btn-accent btn-sm" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={deleteDialogRef}
        className="modal-dialog"
        onCancel={(e) => {
          e.preventDefault();
          setDeleting(null);
        }}
        onClick={(e) => {
          if (e.target === deleteDialogRef.current) setDeleting(null);
        }}
      >
        <div className="modal-header">
          <h2>Delete video permanently?</h2>
          <button type="button" className="icon-btn" onClick={() => setDeleting(null)} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body">
          <p className="muted">
            Delete <strong>{deleting?.title}</strong>? Comments and likes associated with this video will also be removed.
          </p>
          <div className="row-end" style={{ marginTop: 18 }}>
            <button type="button" className="pill-btn pill-btn-ghost btn-sm" onClick={() => setDeleting(null)}>
              Cancel
            </button>
            <button type="button" className="pill-btn pill-btn-danger btn-sm" onClick={confirmDelete}>
              Delete
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
