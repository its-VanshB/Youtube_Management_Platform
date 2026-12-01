import { useEffect, useState } from "react";
import { getInitials } from "../utils";

const PALETTE = [
  ["#e11d48", "#fb7185"],
  ["#ea580c", "#fb923c"],
  ["#0284c7", "#38bdf8"],
  ["#7c3aed", "#a78bfa"],
  ["#059669", "#34d399"],
  ["#c026d3", "#e879f9"],
  ["#2563eb", "#60a5fa"],
  ["#0d9488", "#2dd4bf"]
];

function getGradient(seed = "") {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const [from, to] = PALETTE[Math.abs(hash) % PALETTE.length];
  return `linear-gradient(135deg, ${from}, ${to})`;
}

export default function Avatar({ src, name = "", size = 36, className = "" }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name ? `${name} avatar` : ""}
        className={`avatar ${className}`}
        style={{ width: size, height: size }}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      className={`avatar avatar-fallback ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.37)),
        background: getGradient(name || "streamly")
      }}
      aria-hidden="true"
    >
      {getInitials(name || "S")}
    </span>
  );
}
