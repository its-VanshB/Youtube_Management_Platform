import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { CloseIcon, PlusIcon } from "./Icons";

export default function PlaylistModal({ videoId, open, onClose }) {
  const { user, notify } = useAuth();
  const dialogRef = useRef(null);
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open || !user?._id) return;
    setLoading(true);
    api(`/playlists/user/${user._id}`)
      .then((data) => setPlaylists(data || []))
      .catch((err) => notify(err.message, "error"))
      .finally(() => setLoading(false));
  }, [open, user?._id, notify]);

  const toggleVideoInPlaylist = async (playlist) => {
    const hasVideo = (playlist.videos || []).some(
      (item) => String(item._id || item) === String(videoId)
    );
    setBusyId(playlist._id);
    try {
      const endpoint = hasVideo
        ? `/playlists/${playlist._id}/remove/${videoId}`
        : `/playlists/${playlist._id}/add/${videoId}`;
      const updated = await api(endpoint, { method: "PATCH", body: "{}" });
      setPlaylists((prev) =>
        prev.map((item) => (item._id === playlist._id ? { ...item, videos: updated.videos } : item))
      );
      notify(hasVideo ? `Removed from "${playlist.name}"` : `Saved to "${playlist.name}"`, "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const createNewPlaylist = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusyId("new");
    try {
      const created = await api("/playlists", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), description: description.trim() })
      });
      const updated = await api(`/playlists/${created._id}/add/${videoId}`, {
        method: "PATCH",
        body: "{}"
      });
      setPlaylists((prev) => [{ ...created, videos: updated.videos }, ...prev]);
      setName("");
      setDescription("");
      setShowNew(false);
      notify(`Saved to "${created.name}"`, "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="modal-header">
        <h2>Save video to...</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
          <CloseIcon />
        </button>
      </div>

      <div className="modal-body">
        {loading ? (
          <p className="muted">Loading playlists...</p>
        ) : playlists.length === 0 ? (
          <p className="muted">You haven&apos;t created any playlists yet.</p>
        ) : (
          <ul className="checklist">
            {playlists.map((pl) => {
              const checked = (pl.videos || []).some(
                (item) => String(item._id || item) === String(videoId)
              );
              return (
                <li key={pl._id}>
                  <label className="checklist-item">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={busyId === pl._id}
                      onChange={() => toggleVideoInPlaylist(pl)}
                    />
                    <span className="checklist-name">{pl.name}</span>
                    <span className="muted-sm">{(pl.videos || []).length}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        {showNew ? (
          <form className="inline-form" onSubmit={createNewPlaylist}>
            <input
              required
              placeholder="Playlist title"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="row-end">
              <button
                type="button"
                className="pill-btn pill-btn-ghost btn-xs"
                onClick={() => setShowNew(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="pill-btn pill-btn-accent btn-xs"
                disabled={busyId === "new"}
              >
                {busyId === "new" ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            className="pill-btn pill-btn-surface btn-full btn-sm"
            onClick={() => setShowNew(true)}
          >
            <PlusIcon width={16} height={16} /> New playlist
          </button>
        )}
      </div>
    </dialog>
  );
}
