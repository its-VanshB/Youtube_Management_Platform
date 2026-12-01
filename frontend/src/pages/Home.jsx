import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import VideoCard from "../components/VideoCard";
import PlaylistModal from "../components/PlaylistModal";
import { UploadIcon } from "../components/Icons";

const FEED_FILTERS = [
  { id: "latest", label: "All", sortBy: "createdAt", sortType: "desc" },
  { id: "popular", label: "Popular", sortBy: "views", sortType: "desc" },
  { id: "recent", label: "Recently uploaded", sortBy: "createdAt", sortType: "desc" },
  { id: "oldest", label: "Oldest first", sortBy: "createdAt", sortType: "asc" },
  { id: "az", label: "Title A–Z", sortBy: "title", sortType: "asc" }
];

export default function Home() {
  const { user, notify } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";

  const [filterId, setFilterId] = useState("latest");
  const [page, setPage] = useState(1);
  const [videos, setVideos] = useState([]);
  const [meta, setMeta] = useState({ totalDocs: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveVideoId, setSaveVideoId] = useState(null);

  const activeFilter = FEED_FILTERS.find((f) => f.id === filterId) || FEED_FILTERS[0];

  useEffect(() => {
    setPage(1);
  }, [query, filterId]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      page: String(page),
      limit: "16",
      sortBy: activeFilter.sortBy,
      sortType: activeFilter.sortType
    });
    if (query.trim()) params.set("query", query.trim());

    api(`/videos?${params.toString()}`, { signal: controller.signal })
      .then((data) => {
        setVideos(data?.docs || []);
        setMeta({
          totalDocs: data?.totalDocs || 0,
          totalPages: data?.totalPages || 1,
          hasNextPage: Boolean(data?.hasNextPage),
          hasPrevPage: Boolean(data?.hasPrevPage)
        });
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Could not load videos");
        setVideos([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [query, page, activeFilter.sortBy, activeFilter.sortType]);

  const handleQuickSave = (videoId) => {
    if (!user) {
      notify("Sign in to save videos to playlists", "info");
      navigate("/login");
      return;
    }
    setSaveVideoId(videoId);
  };

  return (
    <div className="feed-shell">
      <div className="chip-strip" role="tablist" aria-label="Feed filters">
        <div className="chip-strip-inner">
          {FEED_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filterId === item.id}
              className={`filter-chip ${filterId === item.id ? "active" : ""}`}
              onClick={() => setFilterId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="feed-content">
        {query && (
          <div className="search-summary">
            <span>
              Showing {meta.totalDocs} result{meta.totalDocs === 1 ? "" : "s"} for{" "}
              <strong>&ldquo;{query}&rdquo;</strong>
            </span>
            <button
              type="button"
              className="pill-btn pill-btn-ghost btn-xs"
              onClick={() => setSearchParams({})}
            >
              Clear search
            </button>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <section className="feed-grid" aria-busy="true">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div className="skeleton-card" key={idx}>
                <div className="skeleton skeleton-thumb" />
                <div className="skeleton-row">
                  <div className="skeleton skeleton-avatar" />
                  <div className="skeleton-lines">
                    <div className="skeleton skeleton-line" />
                    <div className="skeleton skeleton-line short" />
                  </div>
                </div>
              </div>
            ))}
          </section>
        ) : videos.length > 0 ? (
          <>
            <section className="feed-grid">
              {videos.map((video) => (
                <VideoCard key={video._id} video={video} onSave={handleQuickSave} />
              ))}
            </section>

            {meta.totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  className="pill-btn pill-btn-surface btn-sm"
                  disabled={!meta.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="muted-sm">
                  Page {page} of {meta.totalPages}
                </span>
                <button
                  type="button"
                  className="pill-btn pill-btn-surface btn-sm"
                  disabled={!meta.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <h3>{query ? "No videos match your search" : "Your feed is ready for its first upload"}</h3>
            <p>
              {query
                ? "Try different keywords or browse all videos."
                : "Upload a video to start building your channel and populating the Streamly feed."}
            </p>
            {query ? (
              <button
                type="button"
                className="pill-btn pill-btn-surface"
                onClick={() => setSearchParams({})}
              >
                Show all videos
              </button>
            ) : (
              <Link className="pill-btn pill-btn-accent" to={user ? "/upload" : "/register"}>
                <UploadIcon width={16} height={16} />
                {user ? "Upload video" : "Create account"}
              </Link>
            )}
          </div>
        )}
      </div>

      <PlaylistModal
        videoId={saveVideoId}
        open={Boolean(saveVideoId)}
        onClose={() => setSaveVideoId(null)}
      />
    </div>
  );
}
