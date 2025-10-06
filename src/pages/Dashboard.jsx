import React, { useState, useEffect } from "react";
import {
  FaHome,
  FaComments,
  FaUserPlus,
  FaBookmark,
  FaBook,
  FaSignOutAlt,
  FaFolderOpen,
} from "react-icons/fa";
import { useNavigate, useLocation, Routes, Route } from "react-router-dom";
import ThemeSwitcher from "../components/ui/ThemeSwitcher";
import authService from "../api/authService";
import Home from "./dashboard/Home";
import Files from "./dashboard/Files";
import FileChat from "./dashboard/FileChat";
import Chat from "./dashboard/Chat";
import Invite from "./dashboard/Invite";
import Bookmarks from "./dashboard/Bookmarks";
import Notes from "./dashboard/Notes";
import "../styles/Dashboard.css";
import "../styles/Navbar.css";

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("home");
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const [user, setUser] = useState(null);
  const [welcomeMessage, setWelcomeMessage] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Get user from localStorage
    const currentUser = authService.getCurrentUser();

    if (!currentUser) {
      // No user logged in, redirect to login
      navigate("/");
      return;
    }

    setUser(currentUser);

    // Get welcome message from navigation state or localStorage
    const navWelcome = location.state?.welcomeMessage;
    if (navWelcome) {
      setWelcomeMessage(navWelcome);
      localStorage.setItem('welcomeMessage', navWelcome);
    } else {
      const storedWelcome = localStorage.getItem('welcomeMessage');
      if (storedWelcome) {
        setWelcomeMessage(storedWelcome);
      }
    }
  }, [navigate, location.state]);

  // Sync activeTab with current route
  useEffect(() => {
    const path = location.pathname.split('/')[2] || 'home';
    if (path === 'file') {
      setActiveTab('files'); // Set to files tab when viewing a file chat
    } else {
      setActiveTab(path);
    }
  }, [location.pathname]);

  const username = user?.name || "Guest";

  const handleLogout = () => {
    authService.logout();
    localStorage.removeItem('welcomeMessage');
    navigate("/");
  };

  // Consistent pet avatar for each user (uses username as seed for consistency)
  const avatarUrl = `https://api.dicebear.com/9.x/fun-emoji/svg?seed=${username}&backgroundColor=b6e3f4,c0aede,d1d4f9`;

  // Menu Items
  const menuItems = [
    { id: "home", label: "Home", icon: <FaHome /> },
    { id: "files", label: "Files", icon: <FaFolderOpen /> },
    { id: "chat", label: "Chatbot", icon: <FaComments /> },
    { id: "invite", label: "Invite Friends", icon: <FaUserPlus /> },
    { id: "bookmarks", label: "Bookmarks", icon: <FaBookmark /> },
    { id: "notes", label: "Notepad", icon: <FaBook /> },
  ];

  const getTabTitle = () => {
    const path = location.pathname.split('/')[2];
    if (path === 'file') {
      return "💬 File Chat";
    }
    const tabTitles = {
      home: "🏠 Welcome to Study Smart AI",
      files: "📂 File Management",
      chat: "💬 Chatbot",
      invite: "🤝 Invite Friends",
      bookmarks: "🔖 Bookmarks",
      notes: "📝 Notepad",
    };
    return tabTitles[path] || tabTitles.home;
  };

  const renderContent = () => {
    return (
      <Routes>
        <Route path="/" element={<Home username={username} welcomeMessage={welcomeMessage} />} />
        <Route path="/home" element={<Home username={username} welcomeMessage={welcomeMessage} />} />
        <Route path="/files" element={<Files />} />
        <Route path="/file/:fileId" element={<FileChat />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/invite" element={<Invite />} />
        <Route path="/bookmarks" element={<Bookmarks />} />
        <Route path="/notes" element={<Notes />} />
      </Routes>
    );
  };

  return (
    <div className="dashboard">
      <header className="navbar">
        {/* Logo/Brand */}
        <div className="navbar-brand">
          <h2>Study Smart AI</h2>
        </div>

        {/* Menu Items */}
        <nav className="navbar-menu">
          {menuItems.map((item, index) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                navigate(`/dashboard/${item.id}`);
              }}
              className={`nav-item ${activeTab === item.id ? "active" : ""}`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Right side - Theme switcher & Avatar */}
        <div className="navbar-actions">
          <div className="theme-switcher-container">
            <ThemeSwitcher />
          </div>

          <div className="avatar-wrapper">
            <button
              className="avatar-button"
              onClick={() => setShowAvatarMenu(!showAvatarMenu)}
            >
              <img src={avatarUrl} alt={username} className="avatar-image" />
              <span className="avatar-name">{username}</span>
            </button>

            {showAvatarMenu && (
              <div className="avatar-dropdown">
                <div className="dropdown-header">
                  <img src={avatarUrl} alt={username} className="dropdown-avatar" />
                  <div className="dropdown-info">
                    <p className="dropdown-name">{username}</p>
                    <p className="dropdown-email">{user?.email || 'user@studysmart.ai'}</p>
                  </div>
                </div>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item" onClick={handleLogout}>
                  <FaSignOutAlt />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Overlay for closing dropdown */}
      {showAvatarMenu && (
        <div
          className="dropdown-overlay"
          onClick={() => setShowAvatarMenu(false)}
        ></div>
      )}

      {/* Animated Background Bubbles */}
      <div className="bubbles">
        {[...Array(30)].map((_, i) => {
          const size = Math.random() * 25 + 10;
          const left = Math.random() * 100;
          const duration = Math.random() * 15 + 15;
          return (
            <span
              key={i}
              className="bubble"
              style={{
                width: `${size}px`,
                height: `${size}px`,
                left: `${left}%`,
                animationDuration: `${duration}s`,
              }}
            ></span>
          );
        })}
      </div>

      <main className="main-content">
        <div className="tab-content">{renderContent()}</div>
      </main>
    </div>
  );
};

export default Dashboard;
