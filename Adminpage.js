// src/components/Adminpage.js
import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { FaClipboardList, FaUsers, FaFileAlt, FaGlobe, FaBell, FaCog, FaCheckCircle, FaClock, FaVideo } from "react-icons/fa";
import "./Adminpage.css";

export default function Adminpage() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [role, setRole] = useState(localStorage.getItem("role") || "");
  const [loginState, setLoginState] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  
  // Dashboard stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    approvedPosts: 0,
    pendingPosts: 0,
    totalVideos: 0
  });
  const [recentPendingPosts, setRecentPendingPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    setToken(localStorage.getItem("token"));
    setRole(localStorage.getItem("role"));
  }, []);

  useEffect(() => {
    if (token && role === "admin") {
      fetchDashboardData();
    }
  }, [token, role]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const headers = {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      };

      // Fetch all users count
      const usersRes = await fetch("http://localhost:5000/admin/users", { headers });
      const users = await usersRes.json();

      // Fetch all posts (to count approved)
      const postsRes = await fetch("http://localhost:5000/posts");
      const allPosts = await postsRes.json();
      const approvedPosts = allPosts.filter(p => p.isApproved).length;

      // Fetch pending posts
      const pendingRes = await fetch("http://localhost:5000/admin/posts/pending", { headers });
      const pending = await pendingRes.json();

      // Fetch all videos
      const videosRes = await fetch("http://localhost:5000/videos");
      const videos = await videosRes.json();

      setStats({
        totalUsers: users.length || 0,
        approvedPosts: approvedPosts || 0,
        pendingPosts: pending.length || 0,
        totalVideos: videos.length || 0
      });

      // Show only the 5 most recent pending posts
      setRecentPendingPosts(pending.slice(0, 5));
      setLoading(false);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      const res = await fetch("http://localhost:5000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginState),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role);
        localStorage.setItem("name", data.name);
        setToken(data.token);
        setRole(data.role);
        setMessage("Logged in");
        navigate("/admin");
      } else {
        setMessage(data.message || "Login failed");
      }
    } catch (err) {
      setMessage("Error connecting to server");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");
    setToken("");
    setRole("");
    navigate("/admin");
  };

  const handleApprove = async (postId) => {
    try {
      const res = await fetch(`http://localhost:5000/admin/posts/${postId}/approve`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      if (res.ok) {
        fetchDashboardData(); // Refresh data
      }
    } catch (err) {
      console.error("Error approving post:", err);
    }
  };

  const handleReject = async (postId) => {
    try {
      const res = await fetch(`http://localhost:5000/admin/posts/${postId}/reject`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      if (res.ok) {
        fetchDashboardData(); // Refresh data
      }
    } catch (err) {
      console.error("Error rejecting post:", err);
    }
  };

  if (!token || role !== "admin") {
    return (
      <div className="admin-login-root">
        <div className="admin-login-card">
          <h2>Admin Sign In</h2>
          <form onSubmit={handleLogin} className="admin-login-form">
            <input
              name="email"
              placeholder="admin email"
              value={loginState.email}
              onChange={(e) => setLoginState({ ...loginState, email: e.target.value })}
              required
            />
            <input
              name="password"
              type="password"
              placeholder="password"
              value={loginState.password}
              onChange={(e) => setLoginState({ ...loginState, password: e.target.value })}
              required
            />
            <button type="submit" className="admin-btn">Sign In</button>
          </form>
          {message && <p className="msg">{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-root">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <h2 className="admin-logo">ADMIN PANEL</h2>
        <NavLink
          to="/admin/statem"
          className={({ isActive }) =>
            isActive ? "admin-sidebar-btn active" : "admin-sidebar-btn"
          }
        >
          <FaFileAlt /> Home
        </NavLink>
        <NavLink
          to="/admin/users"
          className={({ isActive }) =>
            isActive ? "admin-sidebar-btn active" : "admin-sidebar-btn"
          }
        >
          <FaUsers /> Users
        </NavLink>
        <NavLink
          to="/admin/posts"
          className={({ isActive }) =>
            isActive ? "admin-sidebar-btn active" : "admin-sidebar-btn"
          }
        >
          <FaClipboardList /> Posts
        </NavLink>
        <NavLink
          to="/admin/hubs"
          className={({ isActive }) =>
            isActive ? "admin-sidebar-btn active" : "admin-sidebar-btn"
          }
        >
          <FaGlobe /> Approvals
        </NavLink>
        <NavLink
          to="/admin/video-approvals"
          className={({ isActive }) =>
            isActive ? "admin-sidebar-btn active" : "admin-sidebar-btn"
          }
        >
          <FaVideo /> Videos
        </NavLink>
      </aside>

      {/* Main */}
      <div className="admin-main">
        {/* Topbar */}
        <header className="admin-topbar">
          <h3>ADMIN DASHBOARD</h3>
          <div className="admin-top-actions">
            <FaBell className="icon" />
            <div className="dropdown">
              <FaCog className="icon" />
              <div className="dropdown-menu">
                <button>Profile</button>
                <button onClick={handleLogout}>Logout</button>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="admin-content">
          {loading ? (
            <div className="loading-spinner">Loading...</div>
          ) : (
            <>
              {/* Stats Cards */}
              <div className="stats-grid">
                <div className="stat-card users">
                  <div className="stat-icon">
                    <FaUsers />
                  </div>
                  <div className="stat-info">
                    <h4>Total Users</h4>
                    <p className="stat-number">{stats.totalUsers}</p>
                  </div>
                </div>

                <div className="stat-card approved">
                  <div className="stat-icon">
                    <FaCheckCircle />
                  </div>
                  <div className="stat-info">
                    <h4>Approved Posts</h4>
                    <p className="stat-number">{stats.approvedPosts}</p>
                  </div>
                </div>

                <div className="stat-card pending">
                  <div className="stat-icon">
                    <FaClock />
                  </div>
                  <div className="stat-info">
                    <h4>Pending Posts</h4>
                    <p className="stat-number">{stats.pendingPosts}</p>
                  </div>
                </div>

                <div className="stat-card videos">
                  <div className="stat-icon">
                    <FaVideo />
                  </div>
                  <div className="stat-info">
                    <h4>Total Videos</h4>
                    <p className="stat-number">{stats.totalVideos}</p>
                  </div>
                </div>
              </div>

              {/* Recent Pending Posts Table */}
              <section className="admin-section">
                <h3>Recent Pending Posts</h3>
                {recentPendingPosts.length === 0 ? (
                  <p className="no-data">No pending posts at the moment.</p>
                ) : (
                  <div className="table-container">
                    <table className="pending-posts-table">
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Author</th>
                          <th>Role</th>
                          <th>Created At</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentPendingPosts.map((post) => (
                          <tr key={post._id}>
                            <td className="post-title">{post.title}</td>
                            <td>{post.createdByName || "Unknown"}</td>
                            <td>
                              <span className={`role-badge ${post.createdByRole}`}>
                                {post.createdByRole}
                              </span>
                            </td>
                            <td>{new Date(post.createdAt).toLocaleDateString()}</td>
                            <td className="action-buttons">
                              <button 
                                className="approve-btn"
                                onClick={() => handleApprove(post._id)}
                              >
                                Approve
                              </button>
                              <button 
                                className="reject-btn"
                                onClick={() => handleReject(post._id)}
                              >
                                Reject
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {recentPendingPosts.length > 0 && (
                  <div className="view-all">
                    <NavLink to="/admin/hubs" className="view-all-link">
                      View All Pending Posts →
                    </NavLink>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}