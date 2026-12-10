import crypto from "crypto";
import jwt from "jsonwebtoken";
import Organization from "../models/organization.model.js";
import Session from "../models/session.model.js";
import { getUploadedFileUrl } from "../middleware/upload.middleware.js";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const formatOrg = (org) => ({
  id: org._id,
  name: org.name,
  email: org.email,
  phone: org.phone,
  logoUrl: org.logoUrl,
  description: org.description,
  createdAt: org.createdAt,
});

const setRefreshCookie = (res, token) => {
  res.cookie("refreshToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: REFRESH_TTL_MS,
  });
};

const createSessionTokens = async (orgId, req) => {
  const refreshToken = jwt.sign({ id: orgId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  const session = await Session.create({
    organization: orgId,
    refreshTokenHash: hashToken(refreshToken),
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });

  const accessToken = jwt.sign(
    { id: orgId, sessionId: session._id },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );

  return { accessToken, refreshToken };
};

export const register = async (req, res) => {
  try {
    const { name, email, phone, password, description, logoUrl } = req.body;

    if (!name?.trim() || !email?.trim() || !phone?.trim() || !password) {
      return res.status(400).json({ message: "Name, email, phone, and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingOrg = await Organization.findOne({ email: normalizedEmail });
    if (existingOrg) {
      return res.status(409).json({ message: "An organization with this email already exists" });
    }

    const resolvedLogoUrl = req.file ? await getUploadedFileUrl(req.file) : (logoUrl?.trim() || "");

    const org = await Organization.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password,
      logoUrl: resolvedLogoUrl,
      description: description?.trim() || "",
    });

    const { accessToken, refreshToken } = await createSessionTokens(org._id, req);
    setRefreshCookie(res, refreshToken);

    res.status(201).json({
      message: "Organization registered successfully",
      organization: formatOrg(org),
      accessToken,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstErr = Object.values(error.errors)[0]?.message || "Invalid input";
      return res.status(400).json({ message: firstErr });
    }
    res.status(500).json({ message: "Failed to register organization" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const org = await Organization.findOne({ email: email.trim().toLowerCase() });
    if (!org) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await org.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (org.isActive === false) {
      return res.status(403).json({ message: "Organization account has been deactivated by platform admin" });
    }

    const { accessToken, refreshToken } = await createSessionTokens(org._id, req);
    setRefreshCookie(res, refreshToken);

    res.status(200).json({
      message: "Logged in successfully",
      organization: formatOrg(org),
      accessToken,
    });
  } catch {
    res.status(500).json({ message: "Login failed" });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      return res.status(401).json({ message: "Refresh token missing" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const session = await Session.findOne({
      refreshTokenHash: hashToken(token),
      revoked: false,
    });

    if (!session) {
      return res.status(401).json({ message: "Session not found or revoked" });
    }

    const org = await Organization.findById(decoded.id).select("-password");
    if (!org) {
      return res.status(401).json({ message: "Organization account not found" });
    }
    if (org.isActive === false) {
      return res.status(403).json({ message: "Organization account has been deactivated" });
    }

    const nextRefreshToken = jwt.sign({ id: decoded.id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });
    session.refreshTokenHash = hashToken(nextRefreshToken);
    await session.save();

    const accessToken = jwt.sign(
      { id: decoded.id, sessionId: session._id },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    setRefreshCookie(res, nextRefreshToken);

    res.status(200).json({
      accessToken,
      organization: formatOrg(org),
    });
  } catch {
    res.status(401).json({ message: "Session expired, please log in again" });
  }
};

export const logout = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      await Session.findOneAndUpdate(
        { refreshTokenHash: hashToken(token), revoked: false },
        { revoked: true }
      );
    }
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });
    res.status(200).json({ message: "Logged out successfully" });
  } catch {
    res.status(500).json({ message: "Logout failed" });
  }
};

export const getMe = async (req, res) => {
  res.status(200).json({ organization: formatOrg(req.org) });
};
