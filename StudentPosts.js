import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Topbar from "../components/Topbar";
import "./StudentPosts.css";
import { CheckCircle } from "lucide-react";

const StudentPosts = () => {
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);

  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("id");
  const navigate = useNavigate();

  const fetchPosts = async () => {
    try {
      const res = await axios.get("http://localhost:5000/posts", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts(res.data.filter((p) => p.isApproved === true));
    } catch (err) {
      console.error("Error fetching posts:", err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get("http://localhost:5000/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data.filter((u) => u.role !== "admin" && u.name));
    } catch (err) {
      console.error("Error fetching users:", err);
    }
  };

  useEffect(() => {
    fetchPosts();
    fetchUsers();
  }, []);

  const handleAddPost = async (e) => {
    e.preventDefault();
    if (!title || !body) return alert("Please enter both title and body");
    try {
      await axios.post(
        "http://localhost:5000/posts",
        { title, body },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("✅ Post submitted for admin approval.");
      setTitle("");
      setBody("");
      setShowForm(false);
      fetchPosts();
    } catch (err) {
      console.error("Error creating post:", err);
    }
  };

  const handleReaction = async (postId, type) => {
    try {
      const res = await axios.post(
        `http://localhost:5000/posts/${postId}/${type}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, ...res.data } : p))
      );
    } catch (err) {
      console.error(`Error ${type} post:`, err);
    }
  };

  const handleImageClick = (image) => {
    setSelectedImage(image);
  };

  const handleClosePopup = () => {
    setSelectedImage(null);
  };

  return (
    <div
      className="student-posts-page"
      style={{
        backgroundImage: `url(${process.env.PUBLIC_URL}/BG.jpg)`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <Topbar />

      <div className="main-layout">
        {/* POSTS - LEFT SIDE */}
        <section className="feed">
          <h2 className="section-title">Posts</h2>
          {posts.length === 0 ? (
            <p className="no-posts">No posts yet.</p>
          ) : (
            posts.map((post) => {
              const hasLiked = post.likedBy?.includes(userId);
              const hasDisliked = post.dislikedBy?.includes(userId);
              return (
                <div key={post._id} className="post-card">
                  <div className="post-header">
                    <div className="author-info">
                      <div className="avatar">
                        {post.createdByName?.charAt(0).toUpperCase()}
                      </div>
                      <span className="author-name">
                        {post.createdByName || "Unknown"}
                        {post.createdByRole === "professor" && (
                          <CheckCircle
                            size={16}
                            color="#2e8b57"
                            style={{ marginLeft: "4px" }}
                          />
                        )}
                      </span>
                    </div>
                    <h3 className="post-title">{post.title}</h3>
                  </div>

                  {post.image && (
                    <img
                      src={`http://localhost:5000/${post.image}`}
                      alt="Post"
                      className="post-image"
                      onClick={() =>
                        handleImageClick(`http://localhost:5000/${post.image}`)
                      }
                    />
                  )}

                  <p className="post-body">{post.body}</p>

                  <div className="reactions">
                    <button
                      className={`like-btn ${hasLiked ? "active" : ""}`}
                      onClick={() => handleReaction(post._id, "like")}
                    >
                      👍 {post.likes}
                    </button>
                    <button
                      className={`dislike-btn ${hasDisliked ? "active" : ""}`}
                      onClick={() => handleReaction(post._id, "dislike")}
                    >
                      👎 {post.dislikes}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* USERS - RIGHT SIDE */}
        <aside className="user-panel">
          <h2 className="section-title">Users</h2>
          <ul className="user-list">
            {users.map((u) => (
              <li key={u._id} className="user-item">
                <div className="avatar">{u.name.charAt(0).toUpperCase()}</div>
                <div className="user-info">
                  <span className="username">{u.name}</span>
                  <small className="role-tag">
                    {u.role === "professor" ? "Professor" : "Student"}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {/* ADD POST BUTTON */}
      <button className="floating-add-btn" onClick={() => setShowForm(true)}>
        ＋
      </button>

      {/* POST FORM MODAL */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>📝 Create New Post</h3>
            <form onSubmit={handleAddPost}>
              <input
                type="text"
                placeholder="Enter post title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <textarea
                placeholder="Write something..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
              ></textarea>
              <div className="modal-buttons">
                <button type="submit" className="submit-btn">
                  Submit
                </button>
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

      {/* POPUP IMAGE */}
      {selectedImage && (
        <div className="popup-overlay" onClick={handleClosePopup}>
          <div className="post-popup" onClick={(e) => e.stopPropagation()}>
            <img src={selectedImage} alt="Popup" className="popup-image" />
            <button className="close-btn" onClick={handleClosePopup}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentPosts;
