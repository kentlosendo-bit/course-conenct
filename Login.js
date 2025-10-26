import React, { useState } from "react";
import "./Login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleLogin = async (e) => {
  e.preventDefault();

  try {
    const res = await fetch("http://localhost:5000/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setMessage(data.message || "Login failed");
      return;
    }

    // block unapproved professors
    if (data.role === "professor" && !data.isApproved) {
      setMessage("Your account is still pending admin approval.");
      return;
    }

    // ✅ Save important info
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("name", data.name);
    localStorage.setItem("userId", data.id); // 🧩 critical line

    // redirect
    if (data.role === "admin") {
      window.location.href = "/Adminpage";
    } else {
      window.location.href = "/Userpage";
    }

  } catch (error) {
    setMessage("Server error while logging in");
  }
};

  return (
    <div className="login-container">
      {/* ✅ Top Bar */}
      <div className="top-bar enhanced-bar">
        <h1 className="logo-text">Course-Connect</h1>
        <div className="nav-links">
          <a href="/" className="nav-link">Home</a>
          <a href="/login" className="nav-link active">Login</a>
          <a href="/signup" className="nav-link">Signup</a>
        </div>
      </div>

      {/* ✅ Main Content */}
      <div className="login-content fade-in">
        {/* Left side (Form) */}
        <div className="login-form-section slide-up">
          <h2 className="form-title">LOGIN</h2>
          <p className="subtext">Sign in to continue learning and sharing</p>

          <form onSubmit={handleLogin} className="login-form">
            <div className="input-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="input email here!"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="login-btn">
              Login
            </button>

            {message && <p className="error">{message}</p>}
          </form>

          <div className="bottom-links fade-in">
            <a href="/forgotpassoword" className="link">Forgot password?</a>
            <span>•</span>
            <a href="/signup" className="link">Create account</a>
          </div>
        </div>

        {/* Divider */}
        <div className="divider"></div>

        {/* Right side (Image) */}
        <div className="login-bg fade-in">
          <img src="/BG.jpg" alt="background" className="bg-image zoom-in" />
        </div>
      </div>
    </div>
  );
}
