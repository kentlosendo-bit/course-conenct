import React from "react";
import { useNavigate } from "react-router-dom";
import "./Topbar.css";

const Topbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <header className="topbar">
      <h2 className="logo">Course-Connect</h2>
      <nav className="nav-links">
        <button className="nav-btn" onClick={() => navigate("/userpage")}>
          Home
        </button>
        <button className="nav-btn" onClick={() => navigate("/studentposts")}>
          Feed
        </button>
        <button className="nav-btn" onClick={() => navigate("/videoposts")}>
          Watch
        </button>
        <button className="nav-btn" onClick={() => navigate("/profilepage")}>
          Profile
        </button>
        <button className="nav-btn logout" onClick={handleLogout}>
          Logout
        </button>
      </nav>
    </header>
  );
};

export default Topbar;
