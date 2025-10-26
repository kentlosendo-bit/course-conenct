import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaClipboardList,
  FaUsers,
  FaFileAlt,
  FaGlobe,
  FaBell,
  FaCog,
  FaVideo,
} from "react-icons/fa";
import "./Adminpage.css";
import "./PostApproval.css";

export default function PostApproval() {
  const [pendingPosts, setPendingPosts] = useState([]);
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [role, setRole] = useState(localStorage.getItem("role") || "");
  const navigate = useNavigate();

  useEffect(() => {
    if (token && role === "admin") {
      fetchPendingPosts();
    }
  }, [token, role]);

  const fetchPendingPosts = async () => {
    try {
      const res = await fetch("http://localhost:5000/admin/posts/pending", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setPendingPosts(data);
    } catch (err) {
      console.error("Error fetching pending posts:", err);
    }
  };

  const handleApprove = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/admin/posts/${id}/approve`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        alert("✅ Post approved!");
        fetchPendingPosts();
      } else {
        alert("Failed to approve post");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm("Are you sure you want to reject this post?")) return;
    try {
      const res = await fetch(`http://localhost:5000/admin/posts/${id}/reject`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        alert("❌ Post rejected and removed.");
        fetchPendingPosts();
      } else {
        alert("Failed to reject post");
      }
    } catch (err) {
      console.error(err);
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

  if (!token || role !== "admin") {
    return (
      <div className="admin-login-message">
        Please log in as an administrator.
      </div>
    );
  }

  return (
    <div className="admin-root">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <h2 className="admin-logo">ADMIN PANEL</h2>
        <NavLink
          to="/adminpage"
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
          <h3>PENDING POST APPROVALS</h3>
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

        {/* Page Content */}
        <main className="admin-content">
          <h2>📝 Pending Post Approvals</h2>
          {pendingPosts.length === 0 ? (
            <p className="no-pending">No pending posts for approval.</p>
          ) : (
            <div className="post-list">
              {pendingPosts.map((post) => (
                <div key={post._id} className="post-card">
                  <h3>{post.title}</h3>
                  {post.imageUrl && (
                    <img
                      src={`http://localhost:5000${post.imageUrl}`}
                      alt="Post"
                      className="post-image"
                    />
                  )}
                  <p>{post.body}</p>
                  <div className="post-meta">
                    <span>👤 {post.createdByName || "Unknown User"}</span>
                    <span>📅 {new Date(post.createdAt).toLocaleDateString()}</span>
                  </div>

                  <div className="action-buttons">
                    <button
                      className="approve-btn"
                      onClick={() => handleApprove(post._id)}
                    >
                      ✅ Approve
                    </button>
                    <button
                      className="reject-btn"
                      onClick={() => handleReject(post._id)}
                    >
                      ❌ Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
