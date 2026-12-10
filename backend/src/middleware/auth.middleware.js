import jwt from "jsonwebtoken";
import Organization from "../models/organization.model.js";
import Session from "../models/session.model.js";

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.sessionId) {
      const session = await Session.findById(decoded.sessionId);
      if (!session || session.revoked) {
        return res.status(401).json({ message: "Session expired or revoked" });
      }
    }

    const org = await Organization.findById(decoded.id).select("-password");
    if (!org) {
      return res.status(401).json({ message: "Organization account not found" });
    }
    if (org.isActive === false) {
      return res.status(403).json({ message: "Organization account has been deactivated" });
    }

    req.org = org;
    next();
  } catch {
    return res.status(401).json({ message: "Not authorized, invalid token" });
  }
};
