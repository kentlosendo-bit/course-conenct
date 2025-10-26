import React, { useEffect, useState } from "react";
import {
  FaHome,
  FaUser,
  FaVideo,
  FaFileAlt,
  FaSignOutAlt,
} from "react-icons/fa";
import "./Adminpage.css";

export default function VideoApproval() {
  const [pendingVideos, setPendingVideos] = useState([]);

  // ✅ Fetch pending videos
  const fetchPendingVideos = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/admin/videos/pending", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      setPendingVideos(data);
    } catch (err) {
      console.error("Error fetching pending videos:", err);
    }
  };

  // ✅ Approve video
  const handleApprove = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:5000/admin/videos/${id}/approve`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        alert("✅ Video approved!");
        setPendingVideos((prev) => prev.filter((v) => v._id !== id));
      }
    } catch (err) {
      console.error("Error approving video:", err);
    }
  };

  // ❌ Reject video
  const handleReject = async (id) => {
    if (!window.confirm("Reject this video?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:5000/admin/videos/${id}/reject`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        alert("❌ Video rejected and removed.");
        setPendingVideos((prev) => prev.filter((v) => v._id !== id));
      }
    } catch (err) {
      console.error("Error rejecting video:", err);
    }
  };

  useEffect(() => {
    fetchPendingVideos();
  }, []);

  return (
    <div className="admin-root">
      {/* ✅ Sidebar */}
      <aside className="admin-sidebar">
        <h2 className="admin-logo">Admin Panel</h2>
        <a href="/adminpage" className="admin-sidebar-btn">
          <FaHome /> Home
        </a>
        <a href="/admin/users" className="admin-sidebar-btn">
          <FaUser /> Users
        </a>
        <a href="/admin/posts" className="admin-sidebar-btn">
          <FaFileAlt /> Posts
        </a>
        <a href="/admin/hubs" className="admin-sidebar-btn">
          <FaSignOutAlt /> Approvals
        </a>
         <a href="/admin/video-approvals" className="admin-sidebar-btn active">
          <FaVideo /> Videos
        </a>
      </aside>

      {/* ✅ Main Content */}
      <main className="admin-main">
        <div className="admin-topbar">
          <h3>🎬 Pending Video Approvals</h3>
        </div>

        <div className="admin-content">
          <div className="admin-section">
            {pendingVideos.length === 0 ? (
              <p className="no-data">No pending videos for approval.</p>
            ) : (
              <div className="table-container">
                <table className="pending-posts-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Description</th>
                      <th>Preview</th>
                      <th>Uploader</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingVideos.map((v) => (
                      <tr key={v._id}>
                        <td className="post-title">{v.title}</td>
                        <td>{v.description || "—"}</td>
                        <td>
                          <video
                            controls
                            className="table-video"
                            style={{ width: "120px", borderRadius: "8px" }}
                            src={
                              v.videoUrl.startsWith("http")
                                ? v.videoUrl
                                : `http://localhost:5000${
                                    v.videoUrl.startsWith("/") ? "" : "/"
                                  }${v.videoUrl}`
                            }
                          />
                        </td>
                        <td>{v.createdByName || "Unknown"}</td>
                        <td>{new Date(v.createdAt).toLocaleDateString()}</td>
                        <td className="action-buttons">
                          <button
                            className="approve-btn"
                            onClick={() => handleApprove(v._id)}
                          >
                            ✅ Approve
                          </button>
                          <button
                            className="reject-btn"
                            onClick={() => handleReject(v._id)}
                          >
                            ❌ Reject
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
