const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const MedicalHistory = require("../models/MedicalHistory");

// Register a new Doctor
exports.registerDoctor = async (req, res) => {
    try {
        const {
            name,
            phone,
            email,
            password,
            degree,
            specialization,
            experience,
            hospitalName,
            hospitalLocation,
            hospitalPhone
        } = req.body;

        if (!name || !phone || !email || !password || !degree || !specialization || !experience || !hospitalName || !hospitalLocation) {
            return res.status(400).json({
                message: "Please fill all required fields."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingDoctor = await Doctor.findOne({ email: normalizedEmail });
        if (existingDoctor) {
            return res.status(400).json({
                message: "A doctor with this email address already exists."
            });
        }

        const doctor = new Doctor({
            name: name.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            degree: degree.trim(),
            specialization: specialization.trim(),
            experience: experience,
            hospitalName: hospitalName.trim(),
            hospitalLocation: hospitalLocation.trim(),
            hospitalPhone: hospitalPhone ? hospitalPhone.trim() : "",
            location: hospitalLocation.trim(),
            about: `Experienced ${specialization.trim()} specializing in clinical consultation and patient healthcare at ${hospitalName.trim()}.`
        });

        doctor.setPassword(password);
        await doctor.save();

        res.status(201).json({
            message: "Doctor registered successfully! You can now log in.",
            doctor: {
                id: doctor._id,
                _id: doctor._id,
                name: doctor.name,
                email: doctor.email,
                degree: doctor.degree,
                specialization: doctor.specialization,
                experience: doctor.experience,
                hospitalName: doctor.hospitalName,
                hospitalLocation: doctor.hospitalLocation,
                hospitalPhone: doctor.hospitalPhone
            },
            token: doctor._id
        });
    } catch (error) {
        console.error("Doctor registration error:", error);
        res.status(500).json({ message: error.message || "Failed to register doctor." });
    }
};

// Doctor Login
exports.loginDoctor = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please provide both email and password."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const doctor = await Doctor.findOne({ email: normalizedEmail });

        if (!doctor || !doctor.verifyPassword(password)) {
            return res.status(400).json({
                message: "Invalid email or password."
            });
        }

        res.json({
            message: "Login successful.",
            doctor: {
                id: doctor._id,
                _id: doctor._id,
                name: doctor.name,
                email: doctor.email,
                phone: doctor.phone,
                degree: doctor.degree,
                specialization: doctor.specialization,
                experience: doctor.experience,
                hospitalName: doctor.hospitalName,
                hospitalLocation: doctor.hospitalLocation,
                hospitalPhone: doctor.hospitalPhone,
                location: doctor.location,
                about: doctor.about
            },
            token: doctor._id
        });
    } catch (error) {
        console.error("Doctor login error:", error);
        res.status(500).json({ message: error.message || "Failed to log in doctor." });
    }
};

// Get Doctor Profile
exports.getDoctorProfile = async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.doctor._id).select("-password -passwordHash -passwordSalt");
        if (!doctor) {
            return res.status(404).json({ message: "Doctor profile not found." });
        }
        res.json(doctor);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update Doctor Profile
exports.updateDoctorProfile = async (req, res) => {
    try {
        const {
            name,
            phone,
            degree,
            specialization,
            experience,
            hospitalName,
            hospitalLocation,
            hospitalPhone,
            about
        } = req.body;

        const doctor = await Doctor.findById(req.doctor._id);
        if (!doctor) {
            return res.status(404).json({ message: "Doctor not found." });
        }

        if (name) doctor.name = name.trim();
        if (phone) doctor.phone = phone.trim();
        if (degree) doctor.degree = degree.trim();
        if (specialization) doctor.specialization = specialization.trim();
        if (experience) doctor.experience = experience;
        if (hospitalName) doctor.hospitalName = hospitalName.trim();
        if (hospitalLocation) {
            doctor.hospitalLocation = hospitalLocation.trim();
            doctor.location = hospitalLocation.trim();
        }
        if (hospitalPhone !== undefined) doctor.hospitalPhone = hospitalPhone.trim();
        if (about) doctor.about = about.trim();

        await doctor.save();

        res.json({
            message: "Doctor profile updated successfully.",
            doctor: {
                id: doctor._id,
                _id: doctor._id,
                name: doctor.name,
                email: doctor.email,
                phone: doctor.phone,
                degree: doctor.degree,
                specialization: doctor.specialization,
                experience: doctor.experience,
                hospitalName: doctor.hospitalName,
                hospitalLocation: doctor.hospitalLocation,
                hospitalPhone: doctor.hospitalPhone,
                about: doctor.about
            }
        });
    } catch (error) {
        console.error("Update doctor profile error:", error);
        res.status(500).json({ message: error.message || "Failed to update profile." });
    }
};

// Get Appointments for Doctor (date-wise / status filter)
exports.getDoctorAppointments = async (req, res) => {
    try {
        const filter = { doctorId: req.doctor._id };

        if (req.query.date) {
            filter.appointmentDate = req.query.date.trim();
        }

        if (req.query.status) {
            filter.status = req.query.status.trim();
        }

        const appointments = await Appointment.find(filter).sort({
            appointmentDate: 1,
            appointmentTime: 1,
            createdAt: -1
        });

        res.json(appointments);
    } catch (error) {
        console.error("Get doctor appointments error:", error);
        res.status(500).json({ message: error.message });
    }
};

// Get Dashboard Overview Statistics
exports.getDoctorStats = async (req, res) => {
    try {
        const doctorId = req.doctor._id;
        const total = await Appointment.countDocuments({ doctorId });

        // Get local YYYY-MM-DD
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        const todayDateStr = `${yyyy}-${mm}-${dd}`;

        const today = await Appointment.countDocuments({
            doctorId,
            appointmentDate: todayDateStr
        });

        const pending = await Appointment.countDocuments({
            doctorId,
            status: "Pending"
        });

        const completed = await Appointment.countDocuments({
            doctorId,
            status: "Completed"
        });

        res.json({
            total,
            today,
            pending,
            completed
        });
    } catch (error) {
        console.error("Doctor stats error:", error);
        res.status(500).json({ message: error.message });
    }
};

// Save Consultation, Diagnosis, Prescription and Mark Appointment Completed
exports.saveConsultation = async (req, res) => {
    try {
        const { id } = req.params;
        const { diagnosis, notes, prescriptions } = req.body;

        const appointment = await Appointment.findOne({
            _id: id,
            doctorId: req.doctor._id
        });

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found or unauthorized."
            });
        }

        // Clean prescriptions list
        const cleanPrescriptions = Array.isArray(prescriptions) ? prescriptions.map(p => ({
            medicineName: (p.medicineName || "").trim(),
            dosage: (p.dosage || "").trim(),
            frequency: (p.frequency || "").trim(),
            duration: (p.duration || "").trim(),
            instructions: (p.instructions || "").trim()
        })).filter(p => p.medicineName.length > 0) : [];

        appointment.status = "Completed";
        appointment.consultation = {
            diagnosis: (diagnosis || "").trim(),
            notes: (notes || "").trim(),
            consultationDate: new Date(),
            prescriptions: cleanPrescriptions
        };

        await appointment.save();

        res.json({
            message: "Consultation and prescription saved successfully. Appointment marked as Completed.",
            appointment
        });
    } catch (error) {
        console.error("Save consultation error:", error);
        res.status(500).json({ message: error.message || "Failed to save consultation." });
    }
};

// Get Distinct Patient History for Doctor (with repeat-appointment timeline)
exports.getDoctorPatientHistory = async (req, res) => {
    try {
        const doctorId = req.doctor._id;
        const search = (req.query.search || "").trim().toLowerCase();

        // Find all appointments for this doctor
        const allAppointments = await Appointment.find({ doctorId }).sort({
            appointmentDate: -1,
            createdAt: -1
        });

        // Group appointments by patient email (or name)
        const patientMap = new Map();

        allAppointments.forEach(appt => {
            const emailKey = appt.email ? appt.email.toLowerCase() : appt.patientName.toLowerCase();
            if (!patientMap.has(emailKey)) {
                patientMap.set(emailKey, {
                    patientName: appt.patientName,
                    email: appt.email,
                    phone: appt.phone || "",
                    patientAge: appt.patientAge || "",
                    appointments: []
                });
            }
            const patientData = patientMap.get(emailKey);
            // Keep latest contact info if available
            if (appt.phone && !patientData.phone) patientData.phone = appt.phone;
            if (appt.patientAge && !patientData.patientAge) patientData.patientAge = appt.patientAge;

            patientData.appointments.push(appt);
        });

        let patients = Array.from(patientMap.values());

        // Apply search filter if provided
        if (search) {
            patients = patients.filter(p =>
                (p.patientName && p.patientName.toLowerCase().includes(search)) ||
                (p.email && p.email.toLowerCase().includes(search)) ||
                (p.phone && p.phone.includes(search))
            );
        }

        // Add summary counts
        const enrichedPatients = patients.map(p => ({
            ...p,
            totalVisits: p.appointments.length,
            completedVisits: p.appointments.filter(a => a.status === "Completed").length,
            pendingVisits: p.appointments.filter(a => a.status === "Pending").length,
            lastVisitDate: p.appointments[0] ? p.appointments[0].appointmentDate : "N/A"
        }));

        res.json(enrichedPatients);
    } catch (error) {
        console.error("Get patient history error:", error);
        res.status(500).json({ message: error.message });
    }
};

// Get Full Patient Medical History + Past Consultations for Doctor View
exports.getPatientDetailsForDoctor = async (req, res) => {
    try {
        const { email } = req.params;
        const normalizedEmail = (email || "").trim().toLowerCase();

        // 1. Fetch MedicalHistory collection records for this patient
        const medicalHistory = await MedicalHistory.find({
            email: { $regex: new RegExp("^" + normalizedEmail + "$", "i") }
        }).sort({ recordDate: -1, createdAt: -1 });

        // 2. Fetch all appointments with this doctor
        const doctorAppointments = await Appointment.find({
            doctorId: req.doctor._id,
            email: { $regex: new RegExp("^" + normalizedEmail + "$", "i") }
        }).sort({ appointmentDate: -1, createdAt: -1 });

        // 3. Extract completed consultations and prescriptions
        const previousConsultations = doctorAppointments
            .filter(a => a.status === "Completed" && a.consultation)
            .map(a => ({
                appointmentId: a._id,
                date: a.appointmentDate,
                time: a.appointmentTime,
                symptoms: a.reason,
                diagnosis: a.consultation.diagnosis,
                notes: a.consultation.notes,
                consultationDate: a.consultation.consultationDate,
                prescriptions: a.consultation.prescriptions || []
            }));

        res.json({
            email: normalizedEmail,
            medicalHistory,
            previousConsultations,
            totalAppointmentsWithDoctor: doctorAppointments.length,
            allDoctorAppointments: doctorAppointments
        });
    } catch (error) {
        console.error("Get patient details for doctor error:", error);
        res.status(500).json({ message: error.message });
    }
};

// Get all doctors (Public - used by patient symptom recommendation and browsing)
exports.getDoctors = async (req, res) => {
    try {
        const filter = {};

        if (req.query.specialization) {
            // Support both Orthopedic and Orthopedist variations
            let specQuery = req.query.specialization.trim();
            if (specQuery.toLowerCase().startsWith("orthop")) {
                filter.specialization = new RegExp("orthop", "i");
            } else {
                filter.specialization = new RegExp(`^${specQuery}$`, "i");
            }
        }

        const doctors = await Doctor.find(filter).select("-password -passwordHash -passwordSalt");
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get one doctor by ID (Public)
exports.getDoctorById = async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.params.id).select("-password -passwordHash -passwordSalt");

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found."
            });
        }

        res.json(doctor);
    } catch (error) {
        res.status(400).json({ message: "Invalid doctor ID." });
    }
};
