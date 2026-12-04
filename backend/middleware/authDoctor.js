const Doctor = require("../models/Doctor");

module.exports = async function authDoctor(req, res, next) {
    try {
        let token = null;

        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
            token = req.headers.authorization.split(" ")[1];
        } else if (req.headers["x-doctor-id"]) {
            token = req.headers["x-doctor-id"];
        } else if (req.query.doctorToken) {
            token = req.query.doctorToken;
        }

        if (!token) {
            return res.status(401).json({
                message: "Access denied. Doctor authentication required."
            });
        }

        const doctor = await Doctor.findById(token);
        if (!doctor) {
            return res.status(401).json({
                message: "Invalid or expired doctor session."
            });
        }

        req.doctor = doctor;
        next();
    } catch (error) {
        console.error("Doctor auth error:", error);
        res.status(401).json({
            message: "Authentication failed. Please log in again."
        });
    }
};

