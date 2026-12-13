
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = (roles = []) => {
  return async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "No authorization token provided"
      });
    }

    const token = authHeader.split(" ")[1];

    let decoded;

    try {
      decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
      );
    } catch (error) {
      return res.status(401).json({
        message: "Invalid or expired token"
      });
    }

    try {
      const user = await User.findById(decoded.id)
        .select("role isActive studentId tokenVersion accessExpiresAt");

      if (!user) {
        return res.status(401).json({
          message: "User not found"
        });
      }

      // Never depend on the timing of MongoDB's TTL cleanup for authorization.
      if (user.accessExpiresAt && user.accessExpiresAt.getTime() <= Date.now()) {
        return res.status(401).json({ message: "Temporary access expired" });
      }

      if (user.isActive === false) {
        return res.status(403).json({
          code: "ACCOUNT_DISABLED",
          message: "Account is deactivated"
        });
      }

      if (
        (decoded.tokenVersion ?? 0) !==
        (user.tokenVersion ?? 0)
      ) {
        return res.status(401).json({
          message: "Session expired. Please login again."
        });
      }

      if (
        roles.length > 0 &&
        !roles.includes(user.role)
      ) {
        return res.status(403).json({
          message: "Access denied"
        });
      }

      req.user = {
        ...decoded,
        id: user._id.toString(),
        role: user.role,
        studentId: user.studentId
      };

      next();

    } catch (error) {
      console.error("Auth error:", error.message);

      return res.status(500).json({
        message: "Authentication service error"
      });
    }
  };
};

module.exports = authMiddleware;
