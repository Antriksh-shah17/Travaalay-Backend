const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const otpGenerator = require("otp-generator");
const nodemailer = require("nodemailer");
const logger = require("../utils/logger");

const otpStore = new Map();

const ensureTranslatorProfile = (user, callback) => {
  if (!user || (user.role || "").toString().toLowerCase() != "translator") {
    callback(null);
    return;
  }

  db.query(
    "SELECT id FROM translators WHERE user_id = ? LIMIT 1",
    [user.id],
    (lookupErr, rows) => {
      if (lookupErr) {
        logger.error("Translator Profile Lookup Failed", {
          userId: user.id,
          error: lookupErr.message,
        });
        callback(lookupErr);
        return;
      }

      if (rows.length) {
        callback(null);
        return;
      }

      const fallbackBio = `${user.name || "Translator"} is available for travel language support.`;
      db.query(
        `INSERT INTO translators (user_id, phone, bio, profileImage, charges)
         VALUES (?, ?, ?, ?, ?)`,
        [user.id, "", fallbackBio, "", "300"],
        (insertErr) => {
          if (insertErr) {
            logger.error("Translator Profile Auto-Create Failed", {
              userId: user.id,
              error: insertErr.message,
            });
            callback(insertErr);
            return;
          }

          logger.info("Translator Profile Auto-Created", {
            userId: user.id,
            email: user.email,
          });
          callback(null);
        },
      );
    },
  );
};

// 📩 Mail transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});


// ========================
// 🔥 SEND OTP
// ========================
exports.sendOtp = async (req, res) => {
  const { email } = req.body;

  logger.info("OTP Request", { email });

  if (!email) {
    logger.warn("OTP Request Failed - Missing Email", { email });
    return res.status(400).json({ message: "Email is required" });
  }

  // check if already registered
  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, result) => {
    if (err) {
      logger.error("Database Error - OTP Lookup", { email, error: err.message });
      return res.status(500).json(err);
    }

    if (result.length > 0) {
      logger.warn("OTP Request Failed - Email Already Registered", { email });
      return res.status(400).json({ message: "Email already registered" });
    }

    const otp = otpGenerator.generate(6, {
      digits: true,
      alphabets: false,
      upperCase: false,
      specialChars: false,
    });
    logger.debug("OTP Generated", { email, otp });

    otpStore.set(email, otp);

    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: "OTP for Travaalay Signup",
        text: `Your OTP is: ${otp}`,
      });

      logger.info("OTP Sent Successfully", { email });
      res.json({ message: "OTP sent successfully" });
    } catch (err) {
      logger.error("Failed to Send OTP", { email, error: err.message });
      res.status(500).json({ error: "Failed to send OTP" });
    }
  });
};


// ========================
// 🔥 VERIFY OTP + SIGNUP
// ========================
exports.verifySignup = async (req, res) => {
  const { name, email, password, role, city, phone, otp } = req.body;

  logger.info("Signup Attempt", { email, name, role });

  if (!name || !email || !password || !otp) {
    logger.warn("Signup Failed - Missing Fields", { email, name });
    return res.status(400).json({ message: "All fields required" });
  }

  const storedOtp = otpStore.get(email);

  if (!storedOtp || storedOtp !== otp) {
    logger.warn("Signup Failed - Invalid OTP", { email, providedOtp: otp });
    return res.status(400).json({ message: "Invalid OTP" });
  }
  

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    db.query(
      "INSERT INTO users (name, email, password, role, city, phone, verified) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [name, email, hashedPassword, role || "user", city || null, phone || null, true],
      (err, result) => {
        if (err) {
          logger.error("Database Error - User Registration", { email, error: err.message });
          return res.status(500).json(err);
        }

        otpStore.delete(email);

        logger.info("User Registered Successfully", {
          userId: result.insertId,
          email,
          name,
          role,
          city,
          phone,
        });

        res.status(201).json({ message: "User registered successfully" });
      }
    );
  } catch (error) {
    logger.error("Signup Error", { email, error: error.message });
    res.status(500).json(error);
  }
};


// ========================
// 🔐 LOGIN
// ========================
exports.login = (req, res) => {
  const { email, password } = req.body;

  logger.info("Login Attempt", { email });

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, result) => {
    if (err) {
      logger.error("Database Error - Login", { email, error: err.message });
      return res.status(500).json(err);
    }

    if (result.length === 0) {
      logger.warn("Login Failed - User Not Found", { email });
      return res.status(400).json({ message: "User not found" });
    }

    const user = result[0];

    try {
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        logger.warn("Login Failed - Invalid Password", { email, userId: user.id });
        return res.status(400).json({ message: "Invalid credentials" });
      }

      ensureTranslatorProfile(user, (profileErr) => {
        if (profileErr) {
          return res.status(500).json({
            message: "Failed to prepare translator profile",
          });
        }

        const token = jwt.sign(
          { id: user.id, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: "1d" }
        );

        logger.info("Login Successful", {
          userId: user.id,
          email,
          name: user.name,
          role: user.role,
        });

        res.json({
          message: "Login successful",
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            city: user.city,
            phone: user.phone,
            role: user.role,
            verified: user.verified,
          },
        });
      });
    } catch (error) {
      logger.error("Login Error", { email, error: error.message });
      res.status(500).json({ message: "Internal server error" });
    }
  });
};
