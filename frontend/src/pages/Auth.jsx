import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import { PlayIcon } from "../components/Icons";

export default function Auth({ register = false }) {
  const { user, setUser, refreshUser, notify } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullname: "",
    username: "",
    identifier: "",
    email: "",
    password: ""
  });
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [coverImage, setCoverImage] = useState(null);
  const [showBranding, setShowBranding] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!avatar) {
      setAvatarPreview("");
      return;
    }
    const url = URL.createObjectURL(avatar);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (register) {
        let options;
        if (avatar || coverImage) {
          const body = new FormData();
          body.append("fullname", form.fullname.trim());
          body.append("username", form.username.trim());
          body.append("email", form.email.trim());
          body.append("password", form.password);
          if (avatar) body.append("avatar", avatar);
          if (coverImage) body.append("coverImage", coverImage);
          options = { method: "POST", body };
        } else {
          options = {
            method: "POST",
            body: JSON.stringify({
              fullname: form.fullname.trim(),
              username: form.username.trim(),
              email: form.email.trim(),
              password: form.password
            })
          };
        }

        const created = await api("/users/register", options);
        const { accessToken: _at, refreshToken: _rt, ...createdUser } = created || {};
        setUser(createdUser);
        notify(`Welcome to Streamly, ${createdUser.fullname}!`, "success");
      } else {
        const res = await api("/users/login", {
          method: "POST",
          body: JSON.stringify({
            identifier: form.identifier.trim(),
            password: form.password
          })
        });
        if (res?.user) {
          setUser(res.user);
          refreshUser();
        } else {
          await refreshUser();
        }
        notify("Signed in", "success");
      }
      navigate("/");
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const loginAsDemo = async () => {
    setError("");
    setSubmitting(true);
    try {
      const res = await api("/users/login", {
        method: "POST",
        body: JSON.stringify({
          identifier: "demo@streamly.dev",
          password: "DemoPassword123!"
        })
      });
      if (res?.user) {
        setUser(res.user);
        refreshUser();
      } else {
        await refreshUser();
      }
      notify("Signed in as demo creator (@vansh)", "success");
      navigate("/");
    } catch (err) {
      setError(err.message || "Demo sign-in failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-stage">
      <form className="auth-box" onSubmit={submit}>
        <div className="auth-logo">
          <span className="yt-brand-badge" aria-hidden="true">
            <PlayIcon width={14} height={14} />
          </span>
          <span className="yt-brand-name">Streamly</span>
        </div>

        <h1>{register ? "Create your account" : "Sign in"}</h1>
        <p className="muted">
          {register
            ? "Start uploading videos and building your channel. Profile photos are optional."
            : "Continue to Streamly with your email or username."}
        </p>

        {register ? (
          <>
            <div className="field-grid">
              <label className="field">
                <span>Full name</span>
                <input
                  required
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  value={form.fullname}
                  onChange={(e) => setForm({ ...form, fullname: e.target.value })}
                />
              </label>

              <label className="field">
                <span>Handle / Username</span>
                <input
                  required
                  autoComplete="username"
                  placeholder="alexrivera"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </label>
            </div>

            <label className="field">
              <span>Email</span>
              <input
                required
                type="email"
                autoComplete="email"
                placeholder="alex@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                required
                type="password"
                minLength={6}
                autoComplete="new-password"
                placeholder="At least 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>

            <div className="optional-box">
              <button
                type="button"
                className="optional-toggle"
                aria-expanded={showBranding}
                onClick={() => setShowBranding((v) => !v)}
              >
                <span>Avatar &amp; channel banner (optional)</span>
                <span className="muted-sm">{showBranding ? "Hide" : "Add now"}</span>
              </button>

              {showBranding && (
                <div className="optional-fields">
                  <div className="avatar-pick-row">
                    <Avatar src={avatarPreview} name={form.fullname || form.username || "S"} size={48} />
                    <label className="field" style={{ flex: 1 }}>
                      <span>Avatar image (optional)</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setAvatar(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <label className="field">
                    <span>Cover banner (optional)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCoverImage(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <label className="field">
              <span>Email or username</span>
              <input
                required
                autoComplete="username"
                placeholder="you@example.com or handle"
                value={form.identifier}
                onChange={(e) => setForm({ ...form, identifier: e.target.value })}
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                required
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
          </>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        <button type="submit" className="pill-btn pill-btn-accent btn-full" disabled={submitting}>
          {submitting
            ? register
              ? "Creating account..."
              : "Signing in..."
            : register
            ? "Create account"
            : "Sign in"}
        </button>

        {!register && (
          <button
            type="button"
            className="pill-btn pill-btn-surface btn-full"
            disabled={submitting}
            onClick={loginAsDemo}
            style={{ marginTop: 10 }}
          >
            Continue with Demo Creator (@vansh)
          </button>
        )}

        <p className="auth-footer">
          {register ? "Already have an account?" : "New to Streamly?"}{" "}
          <Link to={register ? "/login" : "/register"}>
            {register ? "Sign in" : "Create account"}
          </Link>
        </p>
      </form>
    </div>
  );
}
