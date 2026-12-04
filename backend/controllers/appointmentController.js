const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");

// Book appointment
exports.bookAppointment = async (req, res) => {
    try {
        const {
            patientName,
            patientAge,
            email,
            phone,
            doctorId,
            appointmentDate,
            appointmentTime,
            reason
        } = req.body;

        if (!patientName || !email || !doctorId ||
            !appointmentDate || !appointmentTime) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        let doctor = null;

        if (mongoose.Types.ObjectId.isValid(doctorId)) {
            doctor = await Doctor.findById(doctorId);
        }

        if (!doctor) {
            doctor = await Doctor.findOne({
                name: { $regex: new RegExp("^" + doctorId + "$", "i") }
            });
        }

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        const appointment = await Appointment.create({
            patientName: patientName.trim(),
            patientAge: patientAge !== undefined && patientAge !== "" ? patientAge : "Not specified",
            email: email.trim().toLowerCase(),
            phone: phone ? phone.trim() : "",
            doctorId: doctor._id,
            doctorName: doctor.name,
            specialization: doctor.specialization,
            hospitalName: doctor.hospitalName || doctor.location || "",
            appointmentDate,
            appointmentTime,
            reason: reason ? reason.trim() : `Consultation for ${doctor.specialization}`,
            status: "Pending"
        });

        res.status(201).json({
            message: "Appointment booked successfully",
            appointment
        });
    } catch (error) {
        console.error("Book appointment error:", error);
        res.status(500).json({ message: error.message || "Failed to book appointment" });
    }
};

// Get appointments using patient email
exports.getAppointments = async (req, res) => {
    try {
        if (!req.query.email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const cleanEmail = req.query.email.trim();

        const appointments = await Appointment.find({
            email: { $regex: new RegExp("^" + cleanEmail + "$", "i") }
        }).populate("doctorId").sort({ createdAt: -1 });

        res.json(appointments);
    } catch (error) {
        console.error("Get appointments error:", error);
        res.status(500).json({ message: error.message || "Failed to fetch appointments" });
    }
};
