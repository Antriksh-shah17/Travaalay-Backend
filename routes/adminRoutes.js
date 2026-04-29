const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  getTranslatorBookings,
  getHostBookings,
} = require("../controllers/adminController");

router.get("/users", getAllUsers);
router.get("/bookings/translators", getTranslatorBookings);
router.get("/bookings/hosts", getHostBookings);

module.exports = router;
