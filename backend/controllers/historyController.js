const MedicalHistory = require("../models/MedicalHistory");

// Add medical history
exports.addHistory = async (req, res) => {
    try {
        const { patientName, email, condition, notes } = req.body;

        if (!patientName || !email || !condition) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const history = await MedicalHistory.create({
            patientName: patientName.trim(),
            email: email.trim().toLowerCase(),
            condition: condition.trim(),
            notes: notes ? notes.trim() : ""
        });

        res.status(201).json({
            message: "Medical history added successfully",
            history
        });
    } catch (error) {
        console.error("Add history error:", error);
        res.status(500).json({ message: error.message || "Failed to add medical history" });
    }
};

// Get medical history
exports.getHistory = async (req, res) => {
    try {
        if (!req.query.email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const cleanEmail = req.query.email.trim();

        const history = await MedicalHistory.find({
            email: { $regex: new RegExp("^" + cleanEmail + "$", "i") }
        }).sort({ recordDate: -1, createdAt: -1 });

        res.json(history);
    } catch (error) {
        console.error("Get history error:", error);
        res.status(500).json({ message: error.message || "Failed to fetch medical history" });
    }
};
