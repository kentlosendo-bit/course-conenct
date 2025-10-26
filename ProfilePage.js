import React, { useEffect, useState } from "react";
import axios from "axios";
import "./ProfilePage.css";
import { CheckCircle, Edit, Trash2, Save, X, User, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [pendingPosts, setPendingPosts] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [editPostId, setEditPostId] = useState(null);
  const [updatedDescription, setUpdatedDescription] = useState("");

  const navigate = useNavigate();
  const userId = localStorage.getItem("userId");
  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!userId || !token) return;

    const fetchProfile = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/profile/${userId}`, {
          headers,
        });
        setProfile(res.data);
        setNewName(res.data.name);
      } catch (err) {
        console.error("Error fetching profile:", err);
      }
    };

    const fetchPosts = async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/profile/${userId}/posts`,
          { headers }
        );
        const allPosts = res.data.posts || [];
        setPosts(allPosts.filter((p) => p.isApproved));
        setPendingPosts(allPosts.filter((p) => !p.isApproved));
        setVideos(res.data.videos || []);
      } catch (err) {
        console.error("Error fetching posts:", err);
      }
    };

    Promise.all([fetchProfile(), fetchPosts()]).finally(() =>
      setLoading(false)
    );
  }, [userId, token]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    navigate("/login");
  };

  const handleProfileUpdate = async () => {
    try {
      await axios.put(
        `http://localhost:5000/profile/${userId}`,
        { name: newName, password: newPassword },
        { headers }
      );
      alert("Profile updated successfully!");
      setEditMode(false);
      setNewPassword("");
      // Refresh profile data
      const res = await axios.get(`http://localhost:5000/profile/${userId}`, {
        headers,
      });
      setProfile(res.data);
    } catch (error) {
      alert("Error updating profile");
      console.error(error);
    }
  };

  const handleDeletePost = async (id) => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;
    try {
      await axios.delete(
        `http://localhost:5000/profile/${userId}/delete/post/${id}`,
        { headers }
      );
      setPosts(posts.filter((p) => p._id !== id));
      setPendingPosts(pendingPosts.filter((p) => p._id !== id));
      alert("Post deleted successfully!");
    } catch (error) {
      alert("Error deleting post");
      console.error(error);
    }
  };

  const handleUpdatePost = async (id) => {
    try {
      await axios.put(
        `http://localhost:5000/profile/${userId}/update/post/${id}`,
        { description: updatedDescription },
        { headers }
      );
      setPosts(
        posts.map((p) =>
          p._id === id ? { ...p, description: updatedDescription } : p
        )
      );
      setEditPostId(null);
      alert("Post updated successfully!");
    } catch (error) {
      alert("Error updating post");
      console.error(error);
    }
  };

  if (loading) return <div className="loader">Loading profile...</div>;
  if (!profile) return <p>No profile found.</p>;

  return (
    <div className="modern-profile">
      {/* Top Bar */}
      <header className="topbar">
        <h2 className="logo">Course-Connect</h2>
        <nav className="nav-links">
          <button className="nav-btn" onClick={() => navigate("/userpage")}>Home</button>
          <button className="nav-btn" onClick={() => navigate("/studentposts")}>Feed</button>
          <button className="nav-btn" onClick={() => navigate("/videoposts")}>Watch</button>
          <button className="nav-btn active" onClick={() => navigate("/profilepage")}>Profile</button>
          <button className="nav-btn logout" onClick={handleLogout}>Logout</button>
        </nav>
      </header>

      {/* Edit Profile Modal */}
      {editMode && (
        <div className="modal-overlay" onClick={() => setEditMode(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Profile</h2>
              <button className="modal-close" onClick={() => setEditMode(false)}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="input-group">
                <label>
                  <User size={18} />
                  <span>Full Name</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label>
                  <Lock size={18} />
                  <span>New Password</span>
                </label>
                <input
                  type="password"
                  placeholder="Enter new password (optional)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <small>Leave blank to keep current password</small>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setEditMode(false)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleProfileUpdate}>
                <Save size={16} /> Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Card */}
      <div className="profile-banner">
        <div className="profile-info">
          <img
            src={profile.profile_image || "/default-user.png"}
            alt="Profile"
            className="profile-avatar"
          />
          <div>
            <h2>
              {profile.name}{" "}
              {profile.role === "professor" && (
                <CheckCircle className="verified-icon" size={18} />
              )}
            </h2>
            <p className="profile-role">{profile.role}</p>
          </div>
        </div>
        <div className="profile-controls">
          <button className="edit-btn" onClick={() => setEditMode(true)}>
            <Edit size={16} /> Edit Profile
          </button>
        </div>
      </div>

      {/* Posts Section */}
      <div className="content-section">
        <h3>Pending Posts</h3>
        <div className="card-container">
          {pendingPosts.length ? (
            pendingPosts.map((post) => (
              <div key={post._id} className="content-card pending">
                <h4>{post.title}</h4>
                <p>{post.description}</p>
                <div className="card-actions">
                  <span className="badge yellow">Pending</span>
                  <button
                    className="delete-btn"
                    onClick={() => handleDeletePost(post._id)}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-text">No pending posts.</p>
          )}
        </div>

        <h3>Approved Posts</h3>
        <div className="card-container">
          {posts.length ? (
            posts.map((post) => (
              <div key={post._id} className="content-card approved">
                <h4>{post.title}</h4>
                {editPostId === post._id ? (
                  <textarea
                    value={updatedDescription}
                    onChange={(e) => setUpdatedDescription(e.target.value)}
                  />
                ) : (
                  <p>{post.description}</p>
                )}
                <div className="card-actions">
                  {editPostId === post._id ? (
                    <>
                      <button
                        className="save-btn"
                        onClick={() => handleUpdatePost(post._id)}
                      >
                        <Save size={14} /> Save
                      </button>
                      <button
                        className="cancel-btn"
                        onClick={() => setEditPostId(null)}
                      >
                        <X size={14} /> Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="edit-btn"
                        onClick={() => {
                          setEditPostId(post._id);
                          setUpdatedDescription(post.description);
                        }}
                      >
                        <Edit size={14} /> Edit
                      </button>
                      <button
                        className="delete-btn"
                        onClick={() => handleDeletePost(post._id)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="empty-text">No approved posts.</p>
          )}
        </div>

        <h3>Your Videos</h3>
        <div className="card-container">
          {videos.length ? (
            videos.map((video) => (
              <div key={video._id} className="content-card video">
                <video controls src={`http://localhost:5000${video.videoUrl}`} />
                <h4>{video.title}</h4>
                <p>{video.description}</p>
              </div>
            ))
          ) : (
            <p className="empty-text">No uploaded videos.</p>
          )}
        </div>
      </div>
    </div>
  );
}