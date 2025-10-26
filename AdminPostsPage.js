import React, { useEffect, useState } from "react";
import axios from "axios";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaClipboardList,
  FaUsers,
  FaFileAlt,
  FaGlobe,
  FaBell,
  FaCog,
  FaPlus,
  FaEdit,
  FaTrashAlt,
} from "react-icons/fa";
import "./Adminpage.css";
import "./AdminPostsPage.css";

const AdminPostsPage = () => {
  const [posts, setPosts] = useState([]);
  const [formData, setFormData] = useState({ title: "", body: "" });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [error, setError] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [role, setRole] = useState(localStorage.getItem("role") || "");
  const [showModal, setShowModal] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPosts();
    setToken(localStorage.getItem("token"));
    setRole(localStorage.getItem("role"));
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get("http://localhost:5000/posts");
      setPosts(response.data);
      setError("");
    } catch (err) {
      console.error("Error fetching posts:", err);
      setError("⚠️ Failed to fetch posts. Please try again later.");
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/admin");
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setImage(file);
    setImagePreview(file ? URL.createObjectURL(file) : null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const currentToken = localStorage.getItem("token");

    if (!currentToken) {
      setError("❌ You must be logged in as admin.");
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("title", formData.title);
      formDataToSend.append("body", formData.body);
      if (image) formDataToSend.append("image", image);

      if (editingPost) {
        // Update existing post
        await axios.put(
          `http://localhost:5000/posts/${editingPost._id}`,
          formDataToSend,
          {
            headers: {
              "Content-Type": "multipart/form-data",
              Authorization: `Bearer ${currentToken}`,
            },
          }
        );
        alert("✅ Post updated successfully!");
      } else {
        // Create new post
        await axios.post("http://localhost:5000/posts", formDataToSend, {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${currentToken}`,
          },
        });
        alert("✅ Post created successfully!");
      }

      await fetchPosts();
      resetForm();
      setShowModal(false);
    } catch (err) {
      console.error("Error saving post:", err.response || err);
      setError(
        err.response?.data?.message ||
          "⚠️ Failed to save post. Please check your server."
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;
    try {
      await axios.delete(`http://localhost:5000/posts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("✅ Post deleted successfully!");
      fetchPosts();
    } catch (err) {
      console.error("Error deleting post:", err);
      setError("❌ Failed to delete post.");
    }
  };

  const handleEdit = (post) => {
    setEditingPost(post);
    setFormData({ title: post.title, body: post.body });
    setImagePreview(post.imageUrl ? `http://localhost:5000${post.imageUrl}` : null);
    setImage(null); // Reset file input
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({ title: "", body: "" });
    setImage(null);
    setImagePreview(null);
    setEditingPost(null);
    setError("");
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
        <NavLink to="/adminpage" className="admin-sidebar-btn">
          <FaFileAlt /> Home
        </NavLink>
        <NavLink to="/admin/users" className="admin-sidebar-btn">
          <FaUsers /> Users
        </NavLink>
        <NavLink to="/admin/posts" className="admin-sidebar-btn active">
          <FaClipboardList /> Posts
        </NavLink>
        <NavLink to="/admin/hubs" className="admin-sidebar-btn">
          <FaGlobe /> Approvals
        </NavLink>
        <NavLink to="/admin/video-approvals" className="admin-sidebar-btn">
          <FaGlobe /> Videos
        </NavLink>
      </aside>

      {/* Main Content */}
      <div className="admin-main">
        <header className="admin-topbar">
          <h3>POST MANAGEMENT</h3>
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

        <main className="admin-content">
          <div className="posts-header">
            <h1>Admin Post Management</h1>
            <button
              className="add-post-btn"
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
            >
              <FaPlus /> Add Post
            </button>
          </div>

          {error && <p className="error-message">{error}</p>}

          <div className="posts-table-container">
            {posts.length > 0 ? (
              <table className="posts-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Image</th>
                    <th>Title</th>
                    <th>Body</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((post) => (
                    <tr key={post._id}>
                      <td>{post._id.slice(-6)}</td>
                      <td>
                        {post.imageUrl ? (
                          <img
                            src={`http://localhost:5000${post.imageUrl}`}
                            alt="Post"
                            className="post-img-thumb"
                            style={{
                              width: "80px",
                              height: "80px",
                              objectFit: "cover",
                              borderRadius: "8px",
                            }}
                          />
                        ) : (
                          "No Image"
                        )}
                      </td>
                      <td>{post.title}</td>
                      <td className="body-cell">{post.body}</td>
                      <td>
                        {post.isApproved ? (
                          <span className="status-badge approved">Approved</span>
                        ) : (
                          <span className="status-badge pending">Pending</span>
                        )}
                      </td>
                      <td className="action-buttons">
                        <button
                          className="action-edit-btn"
                          onClick={() => handleEdit(post)}
                          title="Edit Post"
                        >
                          <FaEdit /> Edit
                        </button>
                        <button
                          className="action-delete-btn"
                          onClick={() => handleDelete(post._id)}
                          title="Delete Post"
                        >
                          <FaTrashAlt /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-posts">No posts available.</p>
            )}
          </div>
        </main>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="post-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="post-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="post-modal-header">
              <h2>{editingPost ? "Update Post" : "Add New Post"}</h2>
              <button 
                className="post-modal-close"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="post-modal-form">
              <div className="form-group">
                <label>Post Title</label>
                <input
                  type="text"
                  name="title"
                  placeholder="Enter post title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Post Content</label>
                <textarea
                  name="body"
                  placeholder="Write your content here..."
                  value={formData.body}
                  onChange={handleChange}
                  required
                ></textarea>
              </div>

              <div className="form-group">
                <label>Upload Image (optional):</label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleImageChange}
                  className="file-input"
                />
              </div>
              
              {imagePreview && (
                <div className="image-preview-container">
                  <img src={imagePreview} alt="Preview" />
                  <p className="image-note">
                    {editingPost && !image ? "Current image (upload new to replace)" : "New image to upload"}
                  </p>
                </div>
              )}

              <div className="post-modal-actions">
                <button
                  type="button"
                  className="post-cancel-btn"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="post-submit-btn"
                >
                  {editingPost ? "Update Post" : "Create Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPostsPage;