const jwt = require("jsonwebtoken");

const protectCustomer = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. No token provided.",
    });
  }

  try {
    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Ensure this token belongs to a customer
    if (decoded.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Customer access only.",
      });
    }

    req.customer = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};

module.exports = protectCustomer;