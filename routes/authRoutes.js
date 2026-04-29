const express = require("express");
const router = express.Router();

const {
  login,
  sendOtp,
  verifySignup,
} = require("../controllers/authController");

// OTP flow
router.post("/send-otp", sendOtp);
router.post("/verify-signup", verifySignup);

// Login
router.post("/login", login);

module.exports = router;