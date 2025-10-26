import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Homepage.css";

const Homepage = () => {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await fetch("http://localhost:5000/posts");
        if (!res.ok) throw new Error("Failed to fetch posts");
        const data = await res.json();

        let fetchedPosts = Array.isArray(data) ? data : [];
        if (fetchedPosts.length < 12) {
          const placeholders = Array.from(
            { length: 12 - fetchedPosts.length },
            (_, i) => ({
              _id: `placeholder-${i}`,
              title: "Sample Post",
              createdByName: "Course Connect",
              createdAt: new Date(),
              body: "This is a sample placeholder post. More content coming soon!",
              image: null,
            })
          );
          fetchedPosts = [...fetchedPosts, ...placeholders];
        }
        setPosts(fetchedPosts.slice(0, 12));
      } catch (err) {
        console.error("Error fetching posts:", err);
        const placeholders = Array.from({ length: 12 }, (_, i) => ({
          _id: `placeholder-${i}`,
          title: "Sample Post",
          createdByName: "Course Connect",
          createdAt: new Date(),
          body: "This is a sample placeholder post. More content coming soon!",
          image: null,
        }));
        setPosts(placeholders);
      }
    };
    fetchPosts();
  }, []);

  const rightBoxes = [
    {
      img: "uploads/UI.png",
      title: "University of Iloilo",
      text: "Learn effective techniques to improve your focus and memory.",
    },
    {
      img: "uploads/UPANG.png",
      title: "University of Pangasinan",
      text: "Stay updated with the latest seminars and school activities.",
    },
    {
      img: "uploads/URDANETA.png",
      title: "University of Urdaneta",
      text: "Join conversations and share insights with your peers.",
    },
    {
      img: "uploads/resources.jpg",
      title: "Learning Resources",
      text: "Access materials and guides to support your coursework.",
    },
  ];

  // ✅ Apply background from /public/homepage.png
  const backgroundImage = process.env.PUBLIC_URL + "/homepage.png";

  return (
    <div
      className="homepage"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }}
    >
      {/* 🌟 Hero Section */}
      <section className="hero-section">
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <h1>
            Welcome to <span>Course Connect</span>
          </h1>
          <p>
            A Open Academic Forum for collaboration, sharing, and student
            development.
          </p>
          <div className="hero-buttons">
            <Link to="/login" className="btn primary">
              Login
            </Link>
            <Link to="/signup" className="btn secondary">
              Sign Up
            </Link>
          </div>
        </div>
      </section>

      {/* 📰 Posts Section */}
      <section className="posts-section">
        <h2>Community Posts</h2>
        <div className="posts-grid">
          {posts.map((post) => (
            <div key={post._id} className="post-card">
              {post.image ? (
                <img
                  src={`http://localhost:5000/uploads/${post.image}`}
                  alt={post.title}
                  className="post-img"
                />
              ) : (
                <div className="post-placeholder">
                  Sign up to view images and videos
                </div>
              )}
              <div className="post-details">
                <h3>{post.title}</h3>
                <p className="author">
                  By {post.createdByName || "Unknown"} •{" "}
                  {new Date(post.createdAt).toLocaleDateString()}
                </p>
                <p className="excerpt">{post.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 🎓 Universities Section */}
      <section className="universities-section">
        <h2>Partner Universities</h2>
        <div className="uni-grid">
          {rightBoxes.map((box, i) => (
            <div className="uni-card" key={i}>
              <img
                src={`http://localhost:5000/${box.img}`}
                alt={box.title}
                className="uni-img"
              />
              <div className="uni-info">
                <h4>{box.title}</h4>
                <p>{box.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 🦶 Footer */}
      <footer className="footer">
        <p>© 2025 Course Connect | All Rights Reserved</p>
        <div className="footer-links">
          <a href="#privacy">Privacy Policy</a>
          <a href="#terms">Terms of Use</a>
          <a href="#contact">Contact Us</a>
        </div>
      </footer>
    </div>
  );
};

export default Homepage;
