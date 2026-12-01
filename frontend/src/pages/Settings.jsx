import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";

export default function Settings() {
  const { user, setUser, loading: authLoading, notify } = useAuth();
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  useEffect(() => {
    if (user) {
      setFullname(user.fullname || "");
      setEmail(user.email || "");
    }
  }, [user]);

  if (!authLoading && !user) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <h3>Sign in to manage settings</h3>
          <Link className="pill-btn pill-btn-accent" to="/login">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const updateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await api("/users/account", {
        method: "PATCH",
        body: JSON.stringify({ fullname: fullname.trim(), email: email.trim() })
      });
      setUser(updated);
      notify("Profile saved", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const updateAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const body = new FormData();
      body.append("avatar", file);
      const updated = await api("/users/avatar", { method: "PATCH", body });
      setUser(updated);
      notify("Avatar updated", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const updateCover = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const body = new FormData();
      body.append("coverImage", file);
      const updated = await api("/users/cover-image", { method: "PATCH", body });
      setUser(updated);
      notify("Cover banner updated", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api("/users/password", {
        method: "PATCH",
        body: JSON.stringify({ oldPassword, newPassword })
      });
      setOldPassword("");
      setNewPassword("");
      notify("Password updated", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="page-container narrow">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="muted">Customize your channel appearance and account details.</p>
        </div>
      </div>

      <div className="narrow-stack">
        <section className="panel-card form-stack">
          <h2>Channel branding (optional)</h2>
          <div
            className="settings-cover-preview"
            style={user?.coverImage ? { backgroundImage: `url(${user.coverImage})` } : undefined}
          >
            <label className="pill-btn pill-btn-surface btn-xs file-trigger">
              {uploadingCover ? "Uploading..." : user?.coverImage ? "Change banner" : "Add banner"}
              <input type="file" accept="image/*" onChange={updateCover} disabled={uploadingCover} />
            </label>
          </div>

          <div className="settings-avatar-row">
            <Avatar src={user?.avatar} name={user?.fullname} size={64} />
            <div>
              <strong>{user?.fullname}</strong>
              <p className="muted-sm" style={{ margin: "2px 0 8px" }}>
                @{user?.username}
              </p>
              <label className="pill-btn pill-btn-surface btn-xs file-trigger">
                {uploadingAvatar ? "Uploading..." : user?.avatar ? "Change avatar" : "Upload avatar"}
                <input type="file" accept="image/*" onChange={updateAvatar} disabled={uploadingAvatar} />
              </label>
            </div>
          </div>
        </section>

        <form className="panel-card form-stack" onSubmit={updateProfile}>
          <h2>Account details</h2>
          <label className="field">
            <span>Full name</span>
            <input required value={fullname} onChange={(e) => setFullname(e.target.value)} />
          </label>
          <label className="field">
            <span>Email</span>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <div className="row-end">
            <button type="submit" className="pill-btn pill-btn-accent btn-sm" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>

        <form className="panel-card form-stack" onSubmit={changePassword}>
          <h2>Password</h2>
          <label className="field">
            <span>Current password</span>
            <input
              required
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />
          </label>
          <label className="field">
            <span>New password</span>
            <input
              required
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <div className="row-end">
            <button type="submit" className="pill-btn pill-btn-accent btn-sm" disabled={savingPassword}>
              {savingPassword ? "Updating..." : "Update password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
