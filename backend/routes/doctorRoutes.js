const express = require("express");
const router = express.Router();
const authDoctor = require("../middleware/authDoctor");

const {
    registerDoctor,
    loginDoctor,
    getDoctorProfile,
    updateDoctorProfile,
    getDoctorAppointments,
    getDoctorStats,
    saveConsultation,
    getDoctorPatientHistory,
    getPatientDetailsForDoctor,
    getDoctors,
    getDoctorById
} = require("../controllers/doctorController");

// Public doctor endpoints
router.post("/register", registerDoctor);
router.post("/login", loginDoctor);
router.get("/", getDoctors);

// Doctor protected endpoints
router.get("/profile", authDoctor, getDoctorProfile);
router.put("/profile", authDoctor, updateDoctorProfile);
router.get("/appointments", authDoctor, getDoctorAppointments);
router.get("/stats", authDoctor, getDoctorStats);
router.post("/appointments/:id/consultation", authDoctor, saveConsultation);
router.get("/patient-history", authDoctor, getDoctorPatientHistory);
router.get("/patients/:email/full-history", authDoctor, getPatientDetailsForDoctor);

// Public single doctor details (place at bottom to avoid param conflicts)
router.get("/:id", getDoctorById);

module.exports = router;
