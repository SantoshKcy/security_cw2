const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        default: null,
    },
    userEmail: {
        type: String,
        default: "Unknown",
        trim: true,
        lowercase: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$|^Unknown$/, "Please provide a valid email or 'Unknown'"],
    },
    action: {
        type: String,
        required: [true, "Action is required"],
        enum: [
            "Registration Attempt",
            "Login Attempt",
            "OTP Verification Attempt",
            "OTP Verification Attempt (Forgot Password)",
            "Resend OTP Attempt",
            "Update Customer Attempt",
            "Update Password Attempt",
            "Password Reset Request",
            "Password Reset Attempt",
            "Password Reset Attempt (Post-OTP)",
            "Delete Customer Attempt",
            "Image Upload Attempt",
            "Get All Customers",
            "Get Customer Attempt",
            "Get Me Attempt",
            "Access Attempt",
            "Email Verification Attempt",
            "Logout Attempt"
        ],
    },
    success: {
        type: Boolean,
        required: [true, "Success status is required"],
    },
    details: {
        type: String,
        required: [true, "Details are required"],
        trim: true,
    },
    ipAddress: {
        type: String,
        required: false,
        match: [
            /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$|^::1$|^$|^Unknown$/,
            "Please provide a valid IPv4 address, ::1, or leave empty",
        ],
        default: "Unknown",
    },
}, {
    timestamps: true,
});

// Index for efficient querying by userId and createdAt
activityLogSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);