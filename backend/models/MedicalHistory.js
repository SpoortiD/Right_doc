const mongoose = require("mongoose");

const historySchema = new mongoose.Schema({
    patientName: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    condition: {
        type: String,
        required: true
    },
    notes: String,
    recordDate: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("MedicalHistory", historySchema);