const mongoose = require("mongoose");

const prescriptionItemSchema = new mongoose.Schema({
    medicineName: {
        type: String,
        required: true,
        trim: true
    },
    dosage: {
        type: String,
        default: ""
    },
    frequency: {
        type: String,
        default: ""
    },
    duration: {
        type: String,
        default: ""
    },
    instructions: {
        type: String,
        default: ""
    }
}, { _id: false });

const consultationSchema = new mongoose.Schema({
    diagnosis: {
        type: String,
        default: ""
    },
    notes: {
        type: String,
        default: ""
    },
    consultationDate: {
        type: Date,
        default: Date.now
    },
    prescriptions: [prescriptionItemSchema]
}, { _id: false });

const appointmentSchema = new mongoose.Schema({
    patientName: {
        type: String,
        required: true,
        trim: true
    },
    patientAge: {
        type: mongoose.Schema.Types.Mixed,
        default: ""
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        trim: true,
        default: ""
    },
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor",
        required: true
    },
    doctorName: {
        type: String
    },
    specialization: {
        type: String
    },
    hospitalName: {
        type: String,
        default: ""
    },
    appointmentDate: {
        type: String,
        required: true
    },
    appointmentTime: {
        type: String,
        required: true
    },
    reason: {
        type: String,
        default: "Consultation"
    },
    status: {
        type: String,
        default: "Pending",
        enum: ["Pending", "Completed", "Confirmed", "Cancelled"]
    },
    consultation: {
        type: consultationSchema,
        default: null
    }
}, { timestamps: true });

module.exports = mongoose.model("Appointment", appointmentSchema);
