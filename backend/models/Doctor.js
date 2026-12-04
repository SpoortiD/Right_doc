const mongoose = require("mongoose");
const crypto = require("crypto");

const doctorSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Doctor name is required"],
        trim: true
    },
    email: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        trim: true
    },
    password: {
        type: String
    },
    passwordHash: {
        type: String
    },
    passwordSalt: {
        type: String
    },
    degree: {
        type: String,
        default: "MBBS"
    },
    specialization: {
        type: String,
        required: [true, "Specialization is required"],
        trim: true
    },
    experience: {
        type: mongoose.Schema.Types.Mixed,
        default: "5 Years"
    },
    hospitalName: {
        type: String,
        default: "City Healthcare Hospital"
    },
    hospitalLocation: {
        type: String,
        default: "Belagavi"
    },
    hospitalPhone: {
        type: String,
        default: ""
    },
    location: {
        type: String,
        default: "Belagavi"
    },
    rating: {
        type: mongoose.Schema.Types.Mixed,
        default: 4.8
    },
    about: {
        type: String,
        default: "Experienced specialist providing expert consultation and patient care."
    },
    available: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

// Hash password
doctorSchema.methods.setPassword = function(password) {
    this.password = password;
    this.passwordSalt = crypto.randomBytes(16).toString("hex");
    this.passwordHash = crypto.pbkdf2Sync(
        password,
        this.passwordSalt,
        1000,
        64,
        "sha512"
    ).toString("hex");
};

// Verify password
doctorSchema.methods.verifyPassword = function(password) {
    if (this.password && this.password === password) {
        return true;
    }
    if (this.passwordHash && this.passwordSalt) {
        const hash = crypto.pbkdf2Sync(
            password,
            this.passwordSalt,
            1000,
            64,
            "sha512"
        ).toString("hex");
        return this.passwordHash === hash;
    }
    return false;
};

module.exports = mongoose.model("Doctor", doctorSchema);
