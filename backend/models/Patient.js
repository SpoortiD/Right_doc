const mongoose = require("mongoose");
const crypto = require("crypto");

const patientSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: [true, "Phone number is required"],
        trim: true
    },
    password: {
        type: String,
        required: [true, "Password is required"]
    },
    passwordHash: {
        type: String
    },
    passwordSalt: {
        type: String
    }
}, { timestamps: true });

// Set password
patientSchema.methods.setPassword = function(password) {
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

// Validate password
patientSchema.methods.verifyPassword = function(password) {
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

module.exports = mongoose.model("Patient", patientSchema);
