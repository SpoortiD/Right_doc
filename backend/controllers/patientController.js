const Patient = require("../models/Patient");

// Register a new patient in MongoDB
exports.registerPatient = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingPatient = await Patient.findOne({ email: normalizedEmail });
        if (existingPatient) {
            return res.status(400).json({
                message: "An account with this email already exists"
            });
        }

        const patient = new Patient({
            name: name.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            password: password
        });

        patient.setPassword(password);
        await patient.save();

        res.status(201).json({
            message: "Account created successfully",
            patient: {
                id: patient._id,
                _id: patient._id,
                name: patient.name,
                email: patient.email,
                phone: patient.phone
            }
        });
    } catch (error) {
        console.error("Register error:", error);
        res.status(500).json({ message: error.message || "Failed to register patient" });
    }
};

// Login an existing patient
exports.loginPatient = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const patient = await Patient.findOne({ email: normalizedEmail });

        if (!patient || !patient.verifyPassword(password)) {
            return res.status(400).json({
                message: "Invalid email or password"
            });
        }

        res.json({
            message: "Login successful",
            patient: {
                id: patient._id,
                _id: patient._id,
                name: patient.name,
                email: patient.email,
                phone: patient.phone
            }
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: error.message || "Failed to login" });
    }
};

// Get patient profile
exports.getPatientProfile = async (req, res) => {
    try {
        let patient = null;

        if (req.params.id) {
            patient = await Patient.findById(req.params.id);
        } else if (req.query.email) {
            patient = await Patient.findOne({
                email: req.query.email.trim().toLowerCase()
            });
        }

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.json({
            id: patient._id,
            _id: patient._id,
            name: patient.name,
            email: patient.email,
            phone: patient.phone
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
