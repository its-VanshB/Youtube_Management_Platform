import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import ToastContainer from "./Toast";
import {
  ChevronRightIcon,
  CloseIcon,
  CommunityIcon,
  HistoryIcon,
  HomeIcon,
  LogoutIcon,
  MenuIcon,
  MoonIcon,
  PlayIcon,
  PlaylistIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  StudioIcon,
  SubscriptionsIcon,
  SunIcon,
  ThumbsUpIcon,
  UploadIcon,
  UserIcon
} from "./Icons";

export default function Layout({ children }) {
  const { user, subscriptions, logout, theme, toggleTheme } = useAuth();
  const location = useLocation();
  const isWatchPage = location.pathname.startsWith("/watch/");

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const [searchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get("q") || "");

  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const createMenuRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    setSearchValue(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    setDrawerOpen(false);
    setCreateMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    const onOutsideClick = (e) => {
      if (createMenuRef.current && !createMenuRef.current.contains(e.target)) {
        setCreateMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onOutsideClick);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onOutsideClick);
    };
  }, []);

  const handleMenuToggle = () => {
    if (window.innerWidth <= 1040 || isWatchPage) {
      setDrawerOpen((v) => !v);
    } else {
      setRailCollapsed((v) => !v);
    }
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
  };

  const clearSearch = () => {
    setSearchValue("");
    if (searchParams.get("q")) navigate("/");
    searchInputRef.current?.focus();
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate("/");
  };

  const mainNav = [
    { to: "/", label: "Home", icon: HomeIcon, end: true },
    { to: "/community", label: "Community", icon: CommunityIcon },
    ...(user ? [{ to: "/subscriptions", label: "Subscriptions", icon: SubscriptionsIcon }] : [])
  ];

  const youNav = user
    ? [
        { to: `/c/${user.username}`, label: "Your channel", icon: UserIcon },
        { to: "/history", label: "History", icon: HistoryIcon },
        { to: "/playlists", label: "Playlists", icon: PlaylistIcon },
        { to: "/studio", label: "Creator Studio", icon: StudioIcon },
        { to: "/liked", label: "Liked videos", icon: ThumbsUpIcon },
        { to: "/settings", label: "Settings", icon: SettingsIcon }
      ]
    : [];

  const miniRailNav = [
    { to: "/", label: "Home", icon: HomeIcon, end: true },
    { to: "/community", label: "Community", icon: CommunityIcon },
    ...(user
      ? [
          { to: "/subscriptions", label: "Subs", icon: SubscriptionsIcon },
          { to: "/playlists", label: "Library", icon: PlaylistIcon },
          { to: "/studio", label: "Studio", icon: StudioIcon }
        ]
      : [])
  ];

  const showExpandedDesktopSidebar = !isWatchPage && !railCollapsed;
  const showMiniRail = !isWatchPage && railCollapsed;

  return (
    <div className={`yt-shell ${showMiniRail ? "is-mini" : ""} ${isWatchPage ? "is-watch" : ""}`}>
      <header className="yt-header">
        <div className="yt-header-left">
          <button
            type="button"
            className="icon-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={drawerOpen || showExpandedDesktopSidebar}
            onClick={handleMenuToggle}
          >
            <MenuIcon width={21} height={21} />
          </button>

          <Link className="yt-brand" to="/">
            <span className="yt-brand-badge" aria-hidden="true">
              <PlayIcon width={13} height={13} />
            </span>
            <span className="yt-brand-name">Streamly</span>
          </Link>
        </div>

        <form className="yt-search" role="search" onSubmit={submitSearch}>
          <div className="yt-search-field">
            <input
              ref={searchInputRef}
              type="text"
              aria-label="Search videos"
              placeholder="Search videos, topics, creators..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
            {searchValue ? (
              <button
                type="button"
                className="yt-search-clear"
                aria-label="Clear search"
                onClick={clearSearch}
              >
                <CloseIcon width={16} height={16} />
              </button>
            ) : (
              <kbd className="yt-search-kbd" aria-hidden="true">/</kbd>
            )}
          </div>
          <button type="submit" className="yt-search-submit" aria-label="Search">
            <SearchIcon width={18} height={18} />
          </button>
        </form>

        <div className="yt-header-right">
          {user && (
            <div className="menu-anchor" ref={createMenuRef}>
              <button
                type="button"
                className="pill-btn pill-btn-surface create-trigger"
                aria-expanded={createMenuOpen}
                onClick={() => setCreateMenuOpen((v) => !v)}
              >
                <PlusIcon width={18} height={18} />
                <span>Create</span>
              </button>

              {createMenuOpen && (
                <div className="popover-menu" role="menu">
                  <Link to="/upload" role="menuitem">
                    <UploadIcon width={17} height={17} /> Upload video
                  </Link>
                  <Link to="/community" role="menuitem">
                    <CommunityIcon width={17} height={17} /> Create post
                  </Link>
                  <Link to="/studio" role="menuitem">
                    <StudioIcon width={17} height={17} /> Creator Studio
                  </Link>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            className="icon-btn"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            onClick={toggleTheme}
          >
            {theme === "dark" ? <SunIcon width={19} height={19} /> : <MoonIcon width={19} height={19} />}
          </button>

          {user ? (
            <div className="menu-anchor" ref={userMenuRef}>
              <button
                type="button"
                className="avatar-trigger"
                aria-label="Account menu"
                aria-expanded={userMenuOpen}
                onClick={() => setUserMenuOpen((v) => !v)}
              >
                <Avatar src={user.avatar} name={user.fullname || user.username} size={34} />
              </button>

              {userMenuOpen && (
                <div className="popover-menu popover-menu-lg" role="menu">
                  <div className="popover-account">
                    <Avatar src={user.avatar} name={user.fullname || user.username} size={40} />
                    <div className="popover-account-meta">
                      <strong>{user.fullname}</strong>
                      <span>@{user.username}</span>
                      <Link to={`/c/${user.username}`} className="popover-channel-link">
                        View your channel
                      </Link>
                    </div>
                  </div>
                  <div className="menu-sep" />
                  <Link to="/studio" role="menuitem">
                    <StudioIcon width={17} height={17} /> Creator Studio
                  </Link>
                  <Link to="/settings" role="menuitem">
                    <SettingsIcon width={17} height={17} /> Account settings
                  </Link>
                  <button type="button" onClick={toggleTheme} role="menuitem">
                    {theme === "dark" ? <SunIcon width={17} height={17} /> : <MoonIcon width={17} height={17} />}
                    Appearance: {theme === "dark" ? "Dark" : "Light"}
                  </button>
                  <div className="menu-sep" />
                  <button type="button" className="menu-danger" onClick={handleLogout} role="menuitem">
                    <LogoutIcon width={17} height={17} /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link className="pill-btn pill-btn-outline signin-pill" to="/login">
              <UserIcon width={17} height={17} />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </header>

      <div className="yt-body">
        {drawerOpen && (
          <div className="yt-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
        )}

        {showMiniRail && (
          <aside className="yt-mini-rail" aria-label="Compact navigation">
            {miniRailNav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `mini-link ${isActive ? "active" : ""}`}
              >
                <Icon width={21} height={21} />
                <span>{label}</span>
              </NavLink>
            ))}
          </aside>
        )}

        <aside
          className={`yt-sidebar ${showExpandedDesktopSidebar ? "desktop-visible" : ""} ${
            drawerOpen ? "drawer-open" : ""
          }`}
          aria-label="Primary navigation"
        >
          {drawerOpen && (
            <div className="yt-drawer-top">
              <button
                type="button"
                className="icon-btn"
                aria-label="Close navigation"
                onClick={() => setDrawerOpen(false)}
              >
                <MenuIcon width={21} height={21} />
              </button>
              <Link className="yt-brand" to="/">
                <span className="yt-brand-badge" aria-hidden="true">
                  <PlayIcon width={13} height={13} />
                </span>
                <span className="yt-brand-name">Streamly</span>
              </Link>
            </div>
          )}

          <nav className="side-section">
            {mainNav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `side-item ${isActive ? "active" : ""}`}
              >
                <Icon width={20} height={20} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {user ? (
            <>
              <div className="side-sep" />
              <div className="side-section">
                <Link to={`/c/${user.username}`} className="side-heading-link">
                  <span>You</span>
                  <ChevronRightIcon width={15} height={15} />
                </Link>
                {youNav.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) => `side-item ${isActive ? "active" : ""}`}
                  >
                    <Icon width={20} height={20} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>

              {subscriptions.length > 0 && (
                <>
                  <div className="side-sep" />
                  <div className="side-section">
                    <div className="side-heading">Subscriptions</div>
                    {subscriptions.slice(0, 8).map((ch) => (
                      <NavLink
                        key={ch._id}
                        to={`/c/${ch.username}`}
                        className={({ isActive }) => `side-item ${isActive ? "active" : ""}`}
                      >
                        <Avatar src={ch.avatar} name={ch.fullname || ch.username} size={24} />
                        <span className="truncate">{ch.fullname || ch.username}</span>
                      </NavLink>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="side-sep" />
              <div className="side-signin-box">
                <p>Sign in to like videos, comment, subscribe, and organize playlists.</p>
                <Link className="pill-btn pill-btn-outline btn-sm" to="/login">
                  <UserIcon width={16} height={16} /> Sign in
                </Link>
              </div>
            </>
          )}
        </aside>

        <main className="yt-main">{children}</main>
      </div>

      <ToastContainer />
    </div>
  );
}
