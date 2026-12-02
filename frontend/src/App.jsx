                                                                                                                                                                                                                                                                                                                    import { Link, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Watch from "./pages/Watch";
import Auth from "./pages/Auth";
import Upload from "./pages/Upload";
import Channel from "./pages/Channel";
import Studio from "./pages/Studio";
import Settings from "./pages/Settings";
import {
  CommunityPage,
  HistoryPage,
  LikedPage,
  PlaylistDetailPage,
  PlaylistsPage,
  SubscriptionsPage
} from "./pages/Library";

function NotFound() {
  return (
    <div className="page-container">
      <div className="empty-state">
        <h3>Page not found</h3>
        <p>The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <Link className="pill-btn pill-btn-accent" to="/">
          Return Home
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/register" element={<Auth register />} />
          <Route path="/watch/:id" element={<Watch />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/c/:username" element={<Channel />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/liked" element={<LikedPage />} />
          <Route path="/subscriptions" element={<SubscriptionsPage />} />
          <Route path="/playlists" element={<PlaylistsPage />} />
          <Route path="/playlist/:id" element={<PlaylistDetailPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}
