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
  FaTrashAlt,
} from "react-icons/fa";
import "./Account.css";
import "./Adminpage.css";

export default function Account() {
  const [students, setStudents] = useState([]);
  const [professors, setProfessors] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  useEffect(() => {
    fetch("http://localhost:5000/admin/users/all", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        const text = await res.text();
        console.log("📥 Raw Response:", text);
        try {
          const data = JSON.parse(text);
          setStudents(data.students || []);
          setProfessors(data.professors || []);
        } catch (e) {
          console.error("❌ JSON Parse Error:", e);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("❌ Fetch Error:", err);
        setLoading(false);
      });
  }, [token]);

  const handleApprove = async (id) => {
    await fetch(`http://localhost:5000/admin/users/${id}/approve`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    setProfessors((prev) =>
      prev.map((p) => (p._id === id ? { ...p, isApproved: true } : p))
    );
  };

  // 🗑️ DELETE USER FUNCTION
  const handleDelete = async (id, role) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      const res = await fetch(`http://localhost:5000/admin/users/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        alert("User deleted successfully!");

        // Update local state after deletion
        if (role === "student") {
          setStudents((prev) => prev.filter((s) => s._id !== id));
        } else if (role === "professor") {
          setProfessors((prev) => prev.filter((p) => p._id !== id));
        }
      } else {
        alert("Failed to delete user.");
      }
    } catch (err) {
      console.error("❌ Error deleting user:", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");
    navigate("/admin");
  };

  if (loading) {
    return <div className="loading-spinner">Loading users...</div>;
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
          <h3>ACCOUNT MANAGEMENT</h3>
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

        {/* Content */}
        <main className="admin-content">
          {/* Students Table */}
          <section className="admin-section">
            <h3>🎓 Students</h3>
            <div className="table-container">
              {students.length === 0 ? (
                <p className="no-data">No student accounts found.</p>
              ) : (
                <table className="pending-posts-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Joined</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s._id}>
                        <td>{s.name}</td>
                        <td>{s.email}</td>
                        <td>{new Date(s.createdAt).toLocaleDateString()}</td>
                        <td>
                          <button
                            className="reject-btn"
                            onClick={() => handleDelete(s._id, "student")}
                          >
                            <FaTrashAlt style={{ marginRight: "5px" }} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* Professors Table */}
          <section className="admin-section" style={{ marginTop: "30px" }}>
            <h3>👩‍🏫 Professors</h3>
            <div className="table-container">
              {professors.length === 0 ? (
                <p className="no-data">No professor accounts found.</p>
              ) : (
                <table className="pending-posts-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {professors.map((p) => (
                      <tr key={p._id}>
                        <td>{p.name}</td>
                        <td>{p.email}</td>
                        <td>
                          {p.isApproved ? (
                            <span className="role-badge professor">
                              Approved
                            </span>
                          ) : (
                            <span className="role-badge student">Pending</span>
                          )}
                        </td>
                        <td className="action-buttons">
                          {!p.isApproved && (
                            <button
                              onClick={() => handleApprove(p._id)}
                              className="approve-btn"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            className="reject-btn"
                            onClick={() => handleDelete(p._id, "professor")}
                          >
                            <FaTrashAlt style={{ marginRight: "5px" }} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
