import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { UploadIcon } from "../components/Icons";
import { formatFileSize } from "../utils";

export default function Upload() {
  const { user, loading: authLoading, notify } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbPreview, setThumbPreview] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!thumbnail) {
      setThumbPreview("");
      return;
    }
    const url = URL.createObjectURL(thumbnail);
    setThumbPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbnail]);

  if (!authLoading && !user) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <h3>Sign in to upload videos</h3>
          <p>Create or sign in to a Streamly account to publish videos.</p>
          <Link className="pill-btn pill-btn-accent" to="/login">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!videoFile || !thumbnail) {
      setError("Please select both a video file and a thumbnail image.");
      return;
    }
    setError("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("videoFile", videoFile);
      formData.append("thumbnail", thumbnail);

      const created = await api("/videos", { method: "POST", body: formData });
      notify("Video published!", "success");
      navigate(created?._id ? `/watch/${created._id}` : "/studio");
    } catch (err) {
      setError(err.message || "Failed to upload video");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="page-container narrow">
      <div className="page-header">
        <div>
          <h1>Upload video</h1>
          <p className="muted">Publish a new video to your channel (up to 250 MB per file).</p>
        </div>
      </div>

      <form className="panel-card form-stack" onSubmit={handleSubmit}>
        <div className="upload-zones">
          <label className={`drop-zone ${videoFile ? "has-file" : ""}`}>
            <UploadIcon width={26} height={26} />
            <strong>{videoFile ? videoFile.name : "Select video file"}</strong>
            <span className="muted-sm">
              {videoFile ? formatFileSize(videoFile.size) : "MP4, WebM, MOV"}
            </span>
            <input
              type="file"
              accept="video/*"
              required
              onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
            />
          </label>

          <label className={`drop-zone ${thumbnail ? "has-file" : ""}`}>
            {thumbPreview ? (
              <img src={thumbPreview} alt="Thumbnail preview" className="drop-preview" />
            ) : (
              <>
                <UploadIcon width={26} height={26} />
                <strong>Select thumbnail</strong>
                <span className="muted-sm">16:9 JPG, PNG, or WebP</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              required
              onChange={(e) => setThumbnail(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <label className="field">
          <span>Title</span>
          <input
            required
            maxLength={120}
            placeholder="Add a title that describes your video"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Description</span>
          <textarea
            required
            rows={5}
            placeholder="Tell viewers about your video..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="row-end">
          <Link className="pill-btn pill-btn-ghost btn-sm" to="/studio">
            Cancel
          </Link>
          <button type="submit" className="pill-btn pill-btn-accent btn-sm" disabled={uploading}>
            {uploading ? "Uploading..." : "Publish"}
          </button>
        </div>
      </form>
    </div>
  );
}
