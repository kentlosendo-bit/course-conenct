// server/server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Serve uploads folder publicly
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ JWT secret
const JWT_SECRET = "dev_secret_change_me";

// ✅ Connect to MongoDB
mongoose
  .connect("mongodb://127.0.0.1:27017/courseDB")
  .then(() => console.log("✅ MongoDB Connected to courseDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ✅ Ensure uploads folder exists
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// ✅ Multer setup for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});
const upload = multer({ storage });

// ✅ Multer setup for video uploads
const videoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const videoDir = path.join(__dirname, "uploads/videos");
    if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true });
    cb(null, videoDir);
  },
  filename: function (req, file, cb) {
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

const uploadVideo = multer({
  storage: videoStorage,
  fileFilter: (req, file, cb) => {
    const allowed = [".mp4", ".mov", ".avi", ".mkv"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error("Only video files are allowed"));
    }
    cb(null, true);
  },
});


// ✅ Schemas
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ["student", "professor", "admin"], default: "student" },
  image: { type: String },
  isApproved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const resetTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  token: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 3600 }, // expires after 1 hour
});

const ResetToken = mongoose.model("ResetToken", resetTokenSchema);

// ✅ Email Configuration (using Gmail - you'll need to set up app password)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "kela.losendo.up@phinmaed.com", // Replace with your email
    pass: "ikjf zafk gvpq masn", // Replace with your Gmail app password
  },
});
// Add this verification
transporter.verify(function (error, success) {
  if (error) {
    console.log("❌ Email transporter error:", error);
  } else {
    console.log("✅ Email server is ready to send messages");
  }
});
const postSchema = new mongoose.Schema({
  title: String,
  body: String,
  imageUrl: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdByName: String,
  createdByRole: { type: String, enum: ["student", "professor", "admin"], default: "student" }, // ✅ NEW
  createdAt: { type: Date, default: Date.now },
  isAdminPost: { type: Boolean, default: false },
  likes: { type: Number, default: 0 },
  dislikes: { type: Number, default: 0 },
  likedBy: { type: [String], default: [] },
  dislikedBy: { type: [String], default: [] },
  isApproved: { type: Boolean, default: false },
});

const videoSchema = new mongoose.Schema({
  title: String,
  description: String,
  videoUrl: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdByName: String,
  createdByRole: { type: String, enum: ["student", "professor", "admin"], default: "student" },
  createdAt: { type: Date, default: Date.now },
  isApproved: { type: Boolean, default: false },
  isAdminVideo: { type: Boolean, default: false },

  // ✅ Add these new ones:
  likes: { type: Number, default: 0 },
  dislikes: { type: Number, default: 0 },
  likedBy: { type: [String], default: [] },
  dislikedBy: { type: [String], default: [] },
});

const Video = mongoose.model("Video", videoSchema);
const User = mongoose.model("User", userSchema);
const Post = mongoose.model("Post", postSchema);

// ✅ Auth Middleware
const authMiddleware = async (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }
  const token = auth.split(" ")[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Not authenticated" });
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin access required" });
  next();
};

// ====================== ROUTES ======================

// ✅ Signup (handles FormData for student/professor)
app.post("/signup", upload.single("image"), async (req, res) => {
  try {
    // ✅ Multer parses multipart/form-data correctly now
    const { name, email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // ✅ Professors must upload proof image
    if (role === "professor" && !req.file) {
      return res
        .status(400)
        .json({ message: "Proof image is required for professors" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({
      name: name || "Unnamed User",
      email,
      password: hashed,
      role,
      image: req.file ? `/uploads/${req.file.filename}` : null,
      isApproved: role === "professor" ? false : true,
    });

    await user.save();
    res.json({ message: "Signup successful", user });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Signup error", error: err.message });
  }
});

// ✅ Login
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(400).json({ message: "User not found" });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword)
      return res.status(400).json({ message: "Invalid credentials" });

    // ✅ Block login if professor is not yet approved
    if (user.role === "professor" && !user.isApproved) {
      return res.status(403).json({
        message:
          "Your account is pending approval by the admin. Please wait for verification.",
      });
    }

    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login successful",
      token,
      role: user.role,
      name: user.name,
      id: user._id.toString(),
      isApproved: user.isApproved,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Login error" });
  }
});

// ✅ Request password reset (sends email with reset link)
app.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "No account found with this email address" });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    
    // Save token to database
    await ResetToken.create({
      userId: user._id,
      token: resetToken,
    });

    // Create reset URL
    const resetUrl = `http://localhost:3000/reset-password?token=${resetToken}`;

    // Email content
    const mailOptions = {
      from: "your-email@gmail.com",
      to: user.email,
      subject: "Password Reset Request - Course-Connect",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2e8b57;">Password Reset Request</h2>
          <p>Hello ${user.name},</p>
          <p>We received a request to reset your password for your Course-Connect account.</p>
          <p>Click the button below to reset your password:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background: linear-gradient(90deg, #2e8b57, #3cb371); 
                      color: white; 
                      padding: 14px 30px; 
                      text-decoration: none; 
                      border-radius: 8px;
                      display: inline-block;
                      font-weight: bold;">
              Reset Password
            </a>
          </div>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${resetUrl}</p>
          <p><strong>This link will expire in 1 hour.</strong></p>
          <p>If you didn't request a password reset, please ignore this email or contact support if you have concerns.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
          <p style="color: #999; font-size: 12px;">
            This is an automated message from Course-Connect. Please do not reply to this email.
          </p>
        </div>
      `,
    };

    // Send email
    await transporter.sendMail(mailOptions);

    res.json({ 
      message: "Password reset link has been sent to your email address. Please check your inbox." 
    });
  } catch (err) {
    console.error("Error in forgot password:", err);
    res.status(500).json({ message: "Error sending reset email. Please try again later." });
  }
});

// ✅ Verify reset token
app.get("/verify-reset-token/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const resetToken = await ResetToken.findOne({ token }).populate("userId", "email name");
    
    if (!resetToken) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    res.json({ 
      valid: true, 
      email: resetToken.userId.email,
      name: resetToken.userId.name
    });
  } catch (err) {
    console.error("Error verifying token:", err);
    res.status(500).json({ message: "Error verifying reset token" });
  }
});

// ✅ Reset password with token
app.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "Token and new password are required" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }

    // Find reset token
    const resetToken = await ResetToken.findOne({ token });
    
    if (!resetToken) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    // Find user and update password
    const user = await User.findById(resetToken.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    // Delete used token
    await ResetToken.deleteOne({ _id: resetToken._id });

    // Send confirmation email
    const mailOptions = {
      from: "your-email@gmail.com",
      to: user.email,
      subject: "Password Successfully Reset - Course-Connect",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2e8b57;">Password Reset Successful</h2>
          <p>Hello ${user.name},</p>
          <p>Your password has been successfully reset.</p>
          <p>You can now log in to your Course-Connect account using your new password.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="http://localhost:3000/login" 
               style="background: linear-gradient(90deg, #2e8b57, #3cb371); 
                      color: white; 
                      padding: 14px 30px; 
                      text-decoration: none; 
                      border-radius: 8px;
                      display: inline-block;
                      font-weight: bold;">
              Go to Login
            </a>
          </div>
          <p>If you did not make this change, please contact support immediately.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
          <p style="color: #999; font-size: 12px;">
            This is an automated message from Course-Connect. Please do not reply to this email.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.json({ message: "Password reset successful. You can now log in with your new password." });
  } catch (err) {
    console.error("Error resetting password:", err);
    res.status(500).json({ message: "Error resetting password. Please try again." });
  }
});

// ✅ Get all users grouped by role
app.get("/admin/users/all", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const students = await User.find({ role: "student" }).select("-password");
    const professors = await User.find({ role: "professor" }).select("-password");
    res.json({ students, professors });
  } catch (err) {
    res.status(500).json({ message: "Error fetching users", error: err.message });
  }
});

// ✅ Approve professor account
app.patch("/admin/users/:id/approve", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== "professor") {
      return res.status(404).json({ message: "Professor not found" });
    }

    user.isApproved = true;
    await user.save();
    res.json({ message: "Professor approved successfully", user });
  } catch (err) {
    res.status(500).json({ message: "Error approving professor", error: err.message });
  }
});

// ✅ Get all pending posts
app.get("/admin/posts/pending", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const pendingPosts = await Post.find({ isApproved: false })
      .sort({ createdAt: -1 })
      .populate("createdBy", "name email role");
    res.json(pendingPosts);
  } catch (err) {
    console.error("Error fetching pending posts:", err);
    res.status(500).json({ message: "Error fetching pending posts" });
  }
});

// ✅ Approve a post
app.patch("/admin/posts/:id/approve", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate("createdBy", "name role");
    if (!post) return res.status(404).json({ message: "Post not found" });

    post.isApproved = true;

    // ✅ Ensure createdBy info is synced (in case it wasn’t stored)
    if (post.createdBy) {
      post.createdByName = post.createdBy.name;
      post.createdByRole = post.createdBy.role;
    }

    await post.save();

    const updatedPost = await Post.findById(post._id).populate("createdBy", "name role");

    res.json({ message: "Post approved successfully", post: updatedPost });
  } catch (err) {
    console.error("Error approving post:", err);
    res.status(500).json({ message: "Error approving post" });
  }
});


// ✅ Reject/Delete pending post
app.delete("/admin/posts/:id/reject", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    await post.deleteOne();
    res.json({ message: "Post rejected and deleted" });
  } catch (err) {
    console.error("Error rejecting post:", err);
    res.status(500).json({ message: "Error rejecting post" });
  }
});

// ✅ Fetch all posts (with creator details)
app.get("/posts", async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });

    // ✅ Ensure each post has correct creator info even if not populated
    const updatedPosts = posts.map((p) => ({
      ...p._doc,
      createdByName: p.createdBy?.name || p.createdByName || "Unknown",
      createdByRole: p.createdBy?.role || p.createdByRole || "student",
    }));

    res.json(updatedPosts);
  } catch (err) {
    console.error("Error fetching posts:", err);
    res.status(500).json({ message: "Error fetching posts" });
  }
});


// ✅ Get only admin posts
app.get("/adminposts", async (req, res) => {
  try {
    const posts = await Post.find({ isAdminPost: true })
      .sort({ createdAt: -1 })
      .populate("createdBy", "name email");
    res.json(posts);
  } catch (err) {
    console.error("Error fetching admin posts:", err);
    res.status(500).json({ message: "Error fetching admin posts" });
  }
});

// ✅ Create post (image optional)
app.post("/posts", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const { title, body } = req.body;
    if (!title || !body)
      return res.status(400).json({ message: "Title and body required" });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const isAdmin = user.role === "admin";
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const post = new Post({
      title,
      body,
      imageUrl,
      createdBy: user._id,
      createdByName: user.name || "Unknown",
      createdByRole: user.role,
      isAdminPost: isAdmin,
      isApproved: isAdmin ? true : false, // ✅ only admins auto-approve
    });

    await post.save();
    const populated = await Post.findById(post._id).populate("createdBy", "name email");

    if (!isAdmin) {
      return res.status(201).json({
        message:
          "Post submitted for approval. It will appear after admin approval.",
        post: populated,
      });
    }

    res.status(201).json({ message: "Post created", post: populated });
  } catch (err) {
    console.error("Error creating post:", err);
    res.status(500).json({ message: "Error creating post" });
  }
});

// ✅ Update a post (Admin or creator) - with image support
app.put("/posts/:id", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, body } = req.body;

    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    // ✅ Only admin or creator can edit
    if (req.user.role !== "admin" && post.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to edit this post" });
    }

    // Update fields
    if (title) post.title = title;
    if (body) post.body = body;
    
    // ✅ Update image if new one is uploaded
    if (req.file) {
      // Optional: Delete old image file
      if (post.imageUrl) {
        const oldImagePath = path.join(__dirname, post.imageUrl);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      post.imageUrl = `/uploads/${req.file.filename}`;
    }

    await post.save();
    res.json({ message: "Post updated successfully", post });
  } catch (err) {
    console.error("Error updating post:", err);
    res.status(500).json({ message: "Error updating post" });
  }
});

// ✅ Like a post
app.post("/posts/:id/like", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const userId = req.user.id;

    if (post.likedBy.includes(userId)) {
      // Unlike
      post.likedBy.pull(userId);
      post.likes--;
    } else {
      // Like
      post.likedBy.push(userId);
      post.likes++;
      // Remove dislike if switching
      if (post.dislikedBy.includes(userId)) {
        post.dislikedBy.pull(userId);
        post.dislikes--;
      }
    }

    await post.save();
    res.json({ likes: post.likes, dislikes: post.dislikes, likedBy: post.likedBy });
  } catch (err) {
    console.error("Error liking post:", err);
    res.status(500).json({ message: "Error liking post" });
  }
});

// ✅ Dislike a post
app.post("/posts/:id/dislike", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const userId = req.user.id;

    if (post.dislikedBy.includes(userId)) {
      // Remove dislike
      post.dislikedBy.pull(userId);
      post.dislikes--;
    } else {
      post.dislikedBy.push(userId);
      post.dislikes++;
      // Remove like if switching
      if (post.likedBy.includes(userId)) {
        post.likedBy.pull(userId);
        post.likes--;
      }
    }

    await post.save();
    res.json({ likes: post.likes, dislikes: post.dislikes, dislikedBy: post.dislikedBy });
  } catch (err) {
    console.error("Error disliking post:", err);
    res.status(500).json({ message: "Error disliking post" });
  }
});


// ====================== VIDEO ROUTES ======================

// ✅ Create video post
app.post("/videos", authMiddleware, uploadVideo.single("video"), async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title || !req.file)
      return res.status(400).json({ message: "Title and video file are required" });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const isAdmin = user.role === "admin";
    const videoUrl = `/uploads/videos/${req.file.filename}`;

    const video = new Video({
      title,
      description,
      videoUrl,
      createdBy: user._id,
      createdByName: user.name || "Unknown",
      createdByRole: user.role,
      isAdminVideo: isAdmin,
      isApproved: isAdmin ? true : false,
    });

    await video.save();
    const populated = await Video.findById(video._id).populate("createdBy", "name role");

    if (!isAdmin) {
      return res.status(201).json({
        message: "Video submitted for approval. It will appear after admin approval.",
        video: populated,
      });
    }

    res.status(201).json({ message: "Video created", video: populated });
  } catch (err) {
    console.error("Error creating video:", err);
    res.status(500).json({ message: "Error creating video" });
  }
});

// ✅ Get all approved videos
app.get("/videos", async (req, res) => {
  try {
    const videos = await Video.find({ isApproved: true })
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });

    const updatedVideos = videos.map((v) => ({
      ...v._doc,
      createdByName: v.createdBy?.name || v.createdByName || "Unknown",
      createdByRole: v.createdBy?.role || v.createdByRole || "student",
    }));

    res.json(updatedVideos);
  } catch (err) {
    console.error("Error fetching videos:", err);
    res.status(500).json({ message: "Error fetching videos" });
  }
});

// ✅ Get pending videos (for admin approval)
app.get("/admin/videos/pending", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const pending = await Video.find({ isApproved: false })
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });
    res.json(pending);
  } catch (err) {
    console.error("Error fetching pending videos:", err);
    res.status(500).json({ message: "Error fetching pending videos" });
  }
});

// ✅ Like a video
app.post("/videos/:id/like", authMiddleware, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found" });

    const userId = req.user.id;

    // If already liked, unlike it
    if (video.likedBy.includes(userId)) {
      video.likedBy.pull(userId);
      video.likes--;
    } else {
      video.likedBy.push(userId);
      video.likes++;
      // remove from dislikes if switching
      if (video.dislikedBy.includes(userId)) {
        video.dislikedBy.pull(userId);
        video.dislikes--;
      }
    }

    await video.save();
    res.json({ likes: video.likes, dislikes: video.dislikes });
  } catch (err) {
    console.error("Error liking video:", err);
    res.status(500).json({ message: "Error liking video" });
  }
});

// ✅ Dislike a video
app.post("/videos/:id/dislike", authMiddleware, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found" });

    const userId = req.user.id;

    // If already disliked, undo it
    if (video.dislikedBy.includes(userId)) {
      video.dislikedBy.pull(userId);
      video.dislikes--;
    } else {
      video.dislikedBy.push(userId);
      video.dislikes++;
      // remove from likes if switching
      if (video.likedBy.includes(userId)) {
        video.likedBy.pull(userId);
        video.likes--;
      }
    }

    await video.save();
    res.json({ likes: video.likes, dislikes: video.dislikes });
  } catch (err) {
    console.error("Error disliking video:", err);
    res.status(500).json({ message: "Error disliking video" });
  }
});

// ✅ Approve a video
app.patch("/admin/videos/:id/approve", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id).populate("createdBy", "name role");
    if (!video) return res.status(404).json({ message: "Video not found" });

    video.isApproved = true;
    await video.save();
    res.json({ message: "Video approved successfully", video });
  } catch (err) {
    console.error("Error approving video:", err);
    res.status(500).json({ message: "Error approving video" });
  }
});

// ✅ Reject/Delete pending video
app.delete("/admin/videos/:id/reject", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found" });

    await video.deleteOne();
    res.json({ message: "Video rejected and deleted" });
  } catch (err) {
    console.error("Error rejecting video:", err);
    res.status(500).json({ message: "Error rejecting video" });
  }
});


// ✅ DELETE post (admin only)
app.delete("/posts/:id", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    await Post.findByIdAndDelete(req.params.id);
    res.json({ message: "Post deleted successfully" });
  } catch (err) {
    console.error("Error deleting post:", err);
    res.status(500).json({ message: "Error deleting post" });
  }
});

// ✅ Admin list users
app.get("/admin/users", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Error fetching users" });
  }
});
// ✅ Delete a user (Admin only)
app.delete("/admin/users/:id", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Prevent deleting other admins
    if (user.role === "admin") {
      return res.status(403).json({ message: "Cannot delete admin accounts" });
    }

    await User.findByIdAndDelete(id);
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.error("Error deleting user:", err);
    res.status(500).json({ message: "Error deleting user" });
  }
});


// ✅ Public (or authenticated) route to get all non-admin users
app.get("/users", authMiddleware, async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: "admin" }, isApproved: true })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ message: "Error fetching users" });
  }
});

// ✅ Default Admin Creator
const createDefaultAdmin = async () => {
  try {
    const existingAdmin = await User.findOne({ email: "admin123@gmail.com" });
    if (!existingAdmin) {
      const hashed = await bcrypt.hash("12345", 10);
      await User.create({
        name: "Admin",
        email: "admin123@gmail.com",
        password: hashed,
        role: "admin",
      });
      console.log("✅ Default admin created: admin123@gmail.com / 12345");
    } else {
      console.log("ℹ️ Default admin already exists");
    }
  } catch (err) {
    console.error("❌ Error creating default admin:", err);
  }
};

// ====================== PROFILE ROUTES ======================

// ✅ Get user profile by ID
app.get("/profile/:userId", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).select("-password");

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);
  } catch (err) {
    console.error("Error fetching profile:", err);
    res.status(500).json({ message: "Error fetching profile" });
  }
});

// ✅ Update user profile (name + password)
app.put("/profile/:userId", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, password } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (name) user.name = name;
    if (password && password.trim() !== "") {
      const hashed = await bcrypt.hash(password, 10);
      user.password = hashed;
    }

    await user.save();
    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    console.error("Error updating profile:", err);
    res.status(500).json({ message: "Error updating profile" });
  }
});

// ✅ Get all posts & videos created by a user
app.get("/profile/:userId/posts", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;

    const [posts, videos] = await Promise.all([
      Post.find({ createdBy: userId }).sort({ createdAt: -1 }),
      Video.find({ createdBy: userId }).sort({ createdAt: -1 }),
    ]);

    res.json({ posts, videos });
  } catch (err) {
    console.error("Error fetching user posts:", err);
    res.status(500).json({ message: "Error fetching user posts" });
  }
});

// ✅ Delete post or video
app.delete("/profile/:userId/delete/:type/:id", authMiddleware, async (req, res) => {
  try {
    const { userId, type, id } = req.params;

    if (type === "post") {
      const post = await Post.findOneAndDelete({ _id: id, createdBy: userId });
      if (!post) return res.status(404).json({ message: "Post not found" });
      return res.json({ message: "Post deleted successfully" });
    }

    if (type === "video") {
      const video = await Video.findOneAndDelete({ _id: id, createdBy: userId });
      if (!video) return res.status(404).json({ message: "Video not found" });
      return res.json({ message: "Video deleted successfully" });
    }

    res.status(400).json({ message: "Invalid type" });
  } catch (err) {
    console.error("Error deleting post/video:", err);
    res.status(500).json({ message: "Error deleting post/video" });
  }
});

// ✅ Update post or video description
app.put("/profile/:userId/update/:type/:id", authMiddleware, async (req, res) => {
  try {
    const { userId, type, id } = req.params;
    const { description } = req.body;

    if (type === "post") {
      const post = await Post.findOneAndUpdate(
        { _id: id, createdBy: userId },
        { body: description },
        { new: true }
      );
      if (!post) return res.status(404).json({ message: "Post not found" });
      return res.json({ message: "Post updated", post });
    }

    if (type === "video") {
      const video = await Video.findOneAndUpdate(
        { _id: id, createdBy: userId },
        { description },
        { new: true }
      );
      if (!video) return res.status(404).json({ message: "Video not found" });
      return res.json({ message: "Video updated", video });
    }

    res.status(400).json({ message: "Invalid type" });
  } catch (err) {
    console.error("Error updating description:", err);
    res.status(500).json({ message: "Error updating description" });
  }
});


// ✅ Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  await createDefaultAdmin();
});
