const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const customerSchema = new mongoose.Schema(
    {
        fname: {
            type: String,
            required: [true, "First name is required"],
            trim: true,
        },
        lname: {
            type: String,
            required: [true, "Last name is required"],
            trim: true,
        },
        phone: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true,
            match: [/^\+?\d{10,15}$/, "Phone number must be 10-15 digits"],
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            trim: true,
            lowercase: true,
            unique: true,
            sparse: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
        },
        password: {
            type: String,
            trim: true,
            required: [true, "Password is required"],
            minlength: [8, "Password must be at least 8 characters"],
            maxlength: [128, "Password cannot exceed 128 characters"],
            match: [
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).{8,128}$/,
                "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
            ],
            select: false,
        },
        passwordHistory: [
            {
                hash: { type: String, select: false },
                createdAt: { type: Date, default: Date.now },
            },
        ],
        passwordExpiresAt: {
            type: Date,
            default: () => Date.now() + 90 * 24 * 60 * 60 * 1000,
            select: false,
        },
        image: {
            type: String,
            default: null,
            trim: true,
        },
        role: {
            type: String,
            enum: ["customer", "admin"],
            default: "customer",
        },
        isVerified: {
            type: Boolean,
            default: false,
        },
        verificationToken: {
            type: String,
            default: null,
            select: false,
        },
        verificationTokenExpire: {
            type: Date,
            default: null,
            select: false,
        },
        otp: {
            type: String,
            default: null,
            select: false,
        },
        otpExpire: {
            type: Date,
            default: null,
            select: false,
        },
        termsAccepted: {
            type: Boolean,
            required: [true, "You must accept the Terms and Conditions"],
            default: false,
        },
        resetPasswordToken: {
            type: String,
            default: null,
            select: false,
        },
        resetPasswordExpire: {
            type: Date,
            default: null,
            select: false,
        },
        loginAttempts: {
            type: Number,
            default: 0,
        },
        lockUntil: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

customerSchema.pre("save", async function (next) {
    if (!this.isModified("password")) {
        return next();
    }

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        this.passwordHistory.push({ hash: this.password });
        if (this.passwordHistory.length > 5) {
            this.passwordHistory.shift();
        }
        this.passwordExpiresAt = Date.now() + 90 * 24 * 60 * 60 * 1000;
        next();
    } catch (error) {
        console.error('Password Hashing Error:', error.message);
        next(error);
    }
});

customerSchema.methods.checkPasswordReuse = async function (newPassword) {
    for (const oldPassword of this.passwordHistory || []) {
        if (!oldPassword.hash) continue;
        if (await bcrypt.compare(newPassword, oldPassword.hash)) {
            throw new Error("Password cannot be one of the last 5 used passwords");
        }
    }
};

customerSchema.methods.isPasswordExpired = function () {
    return this.passwordExpiresAt < Date.now();
};

customerSchema.methods.getSignedJwtToken = function () {
    return jwt.sign(
        { id: this._id, role: this.role, email: this.email },
        process.env.JWT_SECRET,
        { expiresIn: "30m" }
    );
};

customerSchema.methods.matchPassword = async function (enteredPassword) {
    if (!this.password) {
        throw new Error("Password not set for this account");
    }
    return await bcrypt.compare(enteredPassword, this.password);
};

customerSchema.methods.getOtp = function () {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    this.otp = crypto.createHash("sha256").update(otp).digest("hex");
    this.otpExpire = Date.now() + 10 * 60 * 1000;
    return { plainOtp: otp, hashedOtp: this.otp };
};

customerSchema.methods.getVerificationToken = function () {
    const token = crypto.randomBytes(20).toString("hex");
    this.verificationToken = crypto.createHash("sha256").update(token).digest("hex");
    this.verificationTokenExpire = Date.now() + 10 * 60 * 1000;
    return token;
};

customerSchema.methods.incrementLoginAttempts = async function () {
    if (this.lockUntil && this.lockUntil > Date.now()) {
        throw new Error(`Account locked until ${this.lockUntil}`);
    }
    this.loginAttempts += 1;
    if (this.loginAttempts >= 5) {
        this.lockUntil = Date.now() + 15 * 60 * 1000;
        this.loginAttempts = 0;
    }
    await this.save();
};

customerSchema.methods.resetLoginAttempts = async function () {
    this.loginAttempts = 0;
    this.lockUntil = null;
    await this.save();
};

module.exports = mongoose.model("Customer", customerSchema);