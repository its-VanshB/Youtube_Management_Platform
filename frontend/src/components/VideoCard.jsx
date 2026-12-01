import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import { PlayIcon, PlaylistIcon } from "./Icons";
import { formatDuration, formatRelativeTime, formatViews } from "../utils";

export default function VideoCard({ video, compact = false, onSave = null, action = null }) {
  const owner = video.owner || {};
  const channelUrl = owner.username ? `/c/${owner.username}` : null;

  return (
    <article className={`vcard ${compact ? "vcard-compact" : ""}`}>
      <div className="vcard-thumb-wrap">
        <Link className="vcard-thumb" to={`/watch/${video._id}`}>
          <img src={video.thumbnail} alt={video.title} loading="lazy" />
          <div className="vcard-hover-play" aria-hidden="true">
            <PlayIcon width={18} height={18} />
          </div>
          {video.isPublished === false && <span className="pill-draft">Draft</span>}
          <span className="pill-duration">{formatDuration(video.duration)}</span>
        </Link>

        {onSave && !compact && (
          <button
            type="button"
            className="vcard-quick-save"
            aria-label={`Save ${video.title} to playlist`}
            title="Save to playlist"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSave(video._id);
            }}
          >
            <PlaylistIcon width={16} height={16} />
          </button>
        )}
      </div>

      <div className="vcard-body">
        {!compact &&
          (channelUrl ? (
            <Link to={channelUrl} className="vcard-avatar-link" aria-label={owner.fullname || owner.username}>
              <Avatar src={owner.avatar} name={owner.fullname || owner.username} size={36} />
            </Link>
          ) : (
            <Avatar src={owner.avatar} name={owner.fullname || owner.username} size={36} />
          ))}

        <div className="vcard-meta">
          <Link to={`/watch/${video._id}`} className="vcard-title" title={video.title}>
            {video.title}
          </Link>
          {channelUrl ? (
            <Link to={channelUrl} className="vcard-channel">
              {owner.fullname || owner.username || "Creator"}
            </Link>
          ) : (
            <span className="vcard-channel">{owner.fullname || owner.username || "Creator"}</span>
          )}
          <div className="vcard-stats">
            <span>{formatViews(video.views)} views</span>
            {video.createdAt && (
              <>
                <span aria-hidden="true">•</span>
                <span>{formatRelativeTime(video.createdAt)}</span>
              </>
            )}
          </div>
        </div>

        {action && <div className="vcard-action">{action}</div>}
      </div>
    </article>
  );
}
