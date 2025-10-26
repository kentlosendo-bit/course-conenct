import React, { useState, useEffect } from "react";
import "./Userpage.css";
import { useNavigate } from "react-router-dom";
import { FaCheckCircle } from "react-icons/fa";

export default function Userpage() {
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [posts, setPosts] = useState([]);
  const [postContent, setPostContent] = useState("");
  const [postImage, setPostImage] = useState(null);
  const [title, setTitle] = useState("");
  const [selectedPost, setSelectedPost] = useState(null);

  const handleLogout = () => {
    window.location.href = "/";
  };

  useEffect(() => {
    const fetchApprovedPosts = async () => {
      try {
        const res = await fetch("http://localhost:5000/posts");
        const data = await res.json();

        const filtered = data.filter(
          (post) =>
            post.isApproved === true &&
            (post.createdByRole === "admin" || post.createdByRole === "professor")
        );

        setPosts(filtered);
      } catch (err) {
        console.error("Error fetching posts:", err);
      }
    };

    fetchApprovedPosts();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("title", title);
    formData.append("body", postContent);
    if (postImage) formData.append("image", postImage);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/posts", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        alert("✅ Post submitted for admin approval!");
        setShowForm(false);
        setTitle("");
        setPostContent("");
        setPostImage(null);
      } else {
        alert(data.message || "Error submitting post");
      }
    } catch (err) {
      console.error("Error submitting post:", err);
    }
  };

  return (
    <div
      className="userpage"
      style={{
        backgroundImage: `url(${process.env.PUBLIC_URL}/user.png)`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
        minHeight: "100vh",
      }}
    >
      {/* ✅ Top Bar */}
      <header className="topbar">
        <h2 className="logo">Course-Connect</h2>
        <nav className="nav-links">
          <button className="nav-btn" onClick={() => navigate("/homepage")}>Home</button>
          <button className="nav-btn" onClick={() => navigate("/studentposts")}>Feed</button>
          <button className="nav-btn" onClick={() => navigate("/videoposts")}>Watch</button>
          <button className="nav-btn" onClick={() => navigate("/profilepage")}>Profile</button>
          <button className="nav-btn logout" onClick={handleLogout}>Logout</button>
        </nav>
      </header>

      {/* 📰 Main Layout */}
      <main className="main-content">
        <div className="posts-section">
          <h3 className="section-title">📢 Announcements</h3>

          <div className="posts-container">
            {posts.length > 0 ? (
              posts.map((post) => (
                <div
                  key={post._id}
                  className="post-card"
                  onClick={() => setSelectedPost(post)}
                >
                  <h4 className="post-title">{post.title}</h4>

                  {post.imageUrl && (
                    <div className="post-image-wrapper">
                      <img
                        src={`http://localhost:5000${post.imageUrl}`}
                        alt="Post"
                        className="post-image"
                      />
                    </div>
                  )}

                  <p className="post-content">
                    {post.body.length > 100
                      ? post.body.substring(0, 100) + "..."
                      : post.body}
                  </p>

                  <div className="post-meta">
                    <span className="poster-info">
                      {post.createdByRole === "admin" ? (
                        <>
                          👑 <span className="prof-name">Admin</span>
                        </>
                      ) : (
                        <>
                          👨‍🏫{" "}
                          <span className="prof-name">
                            {post.createdBy?.name || post.createdByName || "Professor"}
                          </span>{" "}
                          <FaCheckCircle className="check-icon" />
                        </>
                      )}
                    </span>
                    <span className="post-date">
                      📅 {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="posts-placeholder">
                <p>📢 No posts yet. Stay tuned for updates!</p>
              </div>
            )}
          </div>
        </div>

        {/* 🧩 Right Side Boxes */}
        <aside className="right-boxes">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="info-box">
              <img
                src={`https://via.placeholder.com/120?text=Image+${i + 1}`}
                alt={`Box ${i + 1}`}
                className="info-img"
              />
              <p className="info-text">Description for box {i + 1}.</p>
            </div>
          ))}
        </aside>
      </main>

      {/* ➕ Floating Add Button */}
      <button
        className="floating-add-btn"
        onClick={() => setShowForm(true)}
      >
        ＋
      </button>

      {/* 📝 Popup Form */}
      {showForm && (
        <div className="overlay form-overlay">
          <div className="popup-form">
            <h3>Create a Post</h3>
            <form onSubmit={handleSubmit}>
              <input
                type="text"
                placeholder="Post title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <textarea
                placeholder="Write something here..."
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                required
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPostImage(e.target.files[0])}
              />
              <div className="form-actions">
                <button type="submit" className="submit-btn">Submit</button>
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🖼️ Post Preview Modal */}
      {selectedPost && (
        <div
          className="overlay post-popup"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="post-popup-content"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>{selectedPost.title}</h2>
            {selectedPost.imageUrl && (
              <img
                src={`http://localhost:5000${selectedPost.imageUrl}`}
                alt="Full Post"
                className="popup-image"
              />
            )}
            <p>{selectedPost.body}</p>
            <div className="post-meta popup-meta">
              <span>
                {selectedPost.createdByRole === "professor" ? (
                  <>
                    👨‍🏫{" "}
                    {selectedPost.createdBy?.name || selectedPost.createdByName || "Professor"}{" "}
                    <FaCheckCircle className="check-icon" />
                  </>
                ) : (
                  "👑 Admin"
                )}
              </span>
              <span>
                📅 {new Date(selectedPost.createdAt).toLocaleDateString()}
              </span>
            </div>
            <button className="close-btn" onClick={() => setSelectedPost(null)}>
              ✖ Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
