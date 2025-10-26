import React, { useState, useEffect } from "react";
import axios from "axios";
import "./VideoPosts.css";
import Topbar from "./Topbar"; // ✅ Import your topbar component
import { CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

const VideoPosts = () => {
  const [videos, setVideos] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  useEffect(() => {
    fetchVideos();
    fetchUsers();
  }, []);

  const fetchVideos = async () => {
    try {
      const res = await axios.get("http://localhost:5000/videos");
      setVideos(res.data);
    } catch (err) {
      console.error("Error fetching videos:", err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get("http://localhost:5000/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const nonAdminUsers = res.data.filter(
        (u) => u.role !== "admin" && u.name
      );
      setUsers(nonAdminUsers);
    } catch (err) {
      console.error("Error fetching users:", err);
    }
  };

  const handleAddVideo = async (e) => {
    e.preventDefault();
    if (!title || !videoFile)
      return alert("Please enter a title and choose a video");

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("video", videoFile);

    try {
      await axios.post("http://localhost:5000/videos", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });
      alert("✅ Video submitted for admin approval.");
      setShowForm(false);
      setTitle("");
      setDescription("");
      setVideoFile(null);
      fetchVideos();
    } catch (err) {
      console.error("Error uploading video:", err);
      alert("Failed to upload video");
    }
  };

  const handleLike = async (id) => {
    try {
      const res = await axios.post(
        `http://localhost:5000/videos/${id}/like`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVideos((prev) =>
        prev.map((v) =>
          v._id === id
            ? { ...v, likes: res.data.likes, dislikes: res.data.dislikes }
            : v
        )
      );
    } catch (err) {
      console.error("Error liking video:", err);
    }
  };

  const handleDislike = async (id) => {
    try {
      const res = await axios.post(
        `http://localhost:5000/videos/${id}/dislike`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVideos((prev) =>
        prev.map((v) =>
          v._id === id
            ? { ...v, likes: res.data.likes, dislikes: res.data.dislikes }
            : v
        )
      );
    } catch (err) {
      console.error("Error disliking video:", err);
    }
  };

  const handleVideoPlay = (e) => {
    document.querySelectorAll("video").forEach((vid) => {
      if (vid !== e.target) vid.pause();
    });
  };

  return (
    <div className="video-page">
      {/* ✅ Imported Topbar */}
      <Topbar />

      {/* ✅ Main Layout */}
      <main className="main-layout">
        {/* Left — Video Posts */}
        <section className="post-section">
          <h3 className="section-title">🎥 Video Feed</h3>

          {videos.length === 0 ? (
            <p className="empty">No approved videos yet.</p>
          ) : (
            videos.map((v) => {
              const videoSrc = v.videoUrl?.startsWith("http")
                ? v.videoUrl
                : `http://localhost:5000${v.videoUrl}`;
              return (
                <div key={v._id} className="post-card">
                  <div className="post-header">
                    <h4>{v.title}</h4>
                    <span className="date">
                      {new Date(v.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {videoSrc ? (
                    <video
                      src={videoSrc}
                      controls
                      className="video-player"
                      onPlay={handleVideoPlay}
                    />
                  ) : (
                    <p className="missing">⚠️ Video missing or invalid path.</p>
                  )}

                  {v.description && (
                    <p className="description">{v.description}</p>
                  )}

                  <div className="post-footer">
                    <div className="author">
                      {v.createdByRole === "professor" ? (
                        <>
                          👨‍🏫 {v.createdByName}{" "}
                          <CheckCircle className="verified-icon" size={16} />
                        </>
                      ) : (
                        <>🧑‍🎓 {v.createdByName}</>
                      )}
                    </div>
                    <div className="actions">
                      <button onClick={() => handleLike(v._id)}>
                        👍 {v.likes || 0}
                      </button>
                      <button onClick={() => handleDislike(v._id)}>
                        👎 {v.dislikes || 0}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* Right — Users */}
        <aside className="user-section">
          <h3>👥 Classmates</h3>
          {users.length === 0 ? (
            <p>No classmates yet.</p>
          ) : (
            <ul>
              {users.map((u) => (
                <li key={u._id}>
                  <strong>{u.name}</strong>{" "}
                  {u.role === "professor" && (
                    <CheckCircle className="verified-icon" size={14} />
                  )}
                  <br />
                  <small>
                    {u.role === "professor" ? "Professor" : "Student"}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>

      {/* ✅ Floating Upload Button */}
      <button className="upload-btn" onClick={() => setShowForm(true)}>
        ＋
      </button>

      {/* ✅ Upload Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Upload a New Video</h3>
            <form onSubmit={handleAddVideo}>
              <input
                type="text"
                placeholder="Video title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <textarea
                placeholder="Add a description (optional)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              ></textarea>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setVideoFile(e.target.files[0])}
              />
              <button type="submit" className="submit-btn">
                Upload
              </button>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoPosts;
