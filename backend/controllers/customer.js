// const asyncHandler = require("../middleware/async");
// const Customer = require("../models/customer");
// const ActivityLog = require("../models/activityLog");
// const { body, validationResult } = require("express-validator");
// const sanitizeHtml = require("sanitize-html");
// const sendEmail = require("../utils/sendEmail");
// const crypto = require("crypto");
// const path = require("path");
// const fs = require("fs");
// const axios = require("axios");
// const rateLimit = require("express-rate-limit");
// const zxcvbn = require("zxcvbn");
// const jwt = require("jsonwebtoken");

// // Rate-limiting
// const registrationLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 10,
//     message: "Too many registration attempts, please try again later",
// });

// const loginLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 10,
//     message: "Too many login attempts, please try again after 15 minutes",
// });

// const otpLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 10,
//     message: "Too many OTP verification attempts, please try again later",
// });

// // Validation middleware
// const validateRegister = [
//     body("fname").trim().notEmpty().withMessage("First name is required"),
//     body("lname").trim().notEmpty().withMessage("Last name is required"),
//     body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email"),
//     body("phone").matches(/^\+?\d{10,15}$/).withMessage("Phone number must be 10-15 digits"),
//     body("password")
//         .isLength({ min: 8, max: 128 })
//         .withMessage("Password must be 8-128 characters")
//         .matches(/[A-Z]/)
//         .withMessage("Password must contain at least one uppercase letter")
//         .matches(/[a-z]/)
//         .withMessage("Password must contain at least one lowercase letter")
//         .matches(/[0-9]/)
//         .withMessage("Password must contain at least one number")
//         .matches(/[!@#$%^&*(),.?":{}|<>]/)
//         .withMessage("Password must contain at least one special character"),
//     body("confirmPassword")
//         .custom((value, { req }) => value === req.body.password)
//         .withMessage("Passwords do not match"),
//     body("termsAccepted")
//         .isBoolean()
//         .equals("true")
//         .withMessage("You must accept the Terms and Conditions"),
//     body("recaptchaToken").notEmpty().withMessage("reCAPTCHA token is required"),
// ];

// const validateLogin = [
//     body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email"),
//     body("password").notEmpty().withMessage("Password is required"),
//     body("recaptchaToken").notEmpty().withMessage("reCAPTCHA token is required"),
// ];

// const validateOtp = [
//     body("userId").isMongoId().withMessage("Invalid user ID"),
//     body("otp")
//         .isLength({ min: 6, max: 6 })
//         .withMessage("OTP must be 6 digits")
//         .matches(/^\d{6}$/)
//         .withMessage("OTP must contain only digits"),
// ];

// // RBAC Middleware
// const restrictTo = (...roles) => {
//     return (req, res, next) => {
//         const token = req.cookies.token;
//         if (!token) {
//             try {
//                 ActivityLog.create({
//                     action: "Access Attempt",
//                     userId: req.user?.id || null,
//                     userEmail: req.user?.email || "Unknown",
//                     success: false,
//                     details: "No token provided",
//                     ipAddress: req.ip || req.connection.remoteAddress,
//                 });
//             } catch (logError) {
//                 console.error('ActivityLog Error:', logError.message);
//             }
//             return res.status(401).json({ success: false, message: "No token provided, authorization denied" });
//         }

//         try {
//             const decoded = jwt.verify(token, process.env.JWT_SECRET);
//             if (!roles.includes(decoded.role)) {
//                 ActivityLog.create({
//                     action: "Access Attempt",
//                     userId: decoded.id,
//                     userEmail: decoded.email || "Unknown",
//                     success: false,
//                     details: `Access denied for role: ${decoded.role}`,
//                     ipAddress: req.ip || req.connection.remoteAddress,
//                 });
//                 return res.status(403).json({ success: false, message: "Access denied" });
//             }
//             req.user = decoded;
//             next();
//         } catch (error) {
//             ActivityLog.create({
//                 action: "Access Attempt",
//                 userId: req.user?.id || null,
//                 userEmail: req.user?.email || "Unknown",
//                 success: false,
//                 details: `Invalid token: ${error.message}`,
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(401).json({ success: false, message: "Invalid token" });
//         }
//     };
// };

// // Controllers
// const getCustomers = asyncHandler(async (req, res, next) => {
//     console.log('Get Customers Request:', { user: req.user.email });
//     const customers = await Customer.find({});
//     await ActivityLog.create({
//         action: "Get All Customers",
//         userId: req.user.id,
//         userEmail: req.user.email,
//         success: true,
//         details: `Retrieved ${customers.length} customers`,
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });
//     res.status(200).json({ success: true, count: customers.length, data: customers });
// });

// const getCustomer = asyncHandler(async (req, res, next) => {
//     console.log('Get Customer Request:', { id: req.params.id, user: req.user.email });
//     const customer = await Customer.findById(req.params.id);
//     if (!customer) {
//         await ActivityLog.create({
//             action: "Get Customer Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: `Customer not found with id ${req.params.id}`,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(404).json({ success: false, message: "Customer not found" });
//     }
//     await ActivityLog.create({
//         action: "Get Customer Attempt",
//         userId: req.user.id,
//         userEmail: req.user.email,
//         success: true,
//         details: `Retrieved customer with id ${req.params.id}`,
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });
//     res.status(200).json({ success: true, data: customer });
// });

// const register = asyncHandler(async (req, res, next) => {
//     console.log('Register Payload:', req.body);
//     await registrationLimiter(req, res, async () => {
//         if (!process.env.RECAPTCHA_SECRET_KEY) {
//             await ActivityLog.create({
//                 action: "Registration Attempt",
//                 userEmail: req.body.email || "Unknown",
//                 success: false,
//                 details: "Server configuration error: reCAPTCHA secret key missing",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(500).json({ success: false, message: "Server configuration error: reCAPTCHA secret key missing" });
//         }

//         const errors = validationResult(req);
//         if (!errors.isEmpty()) {
//             await ActivityLog.create({
//                 action: "Registration Attempt",
//                 userEmail: req.body.email || "Unknown",
//                 success: false,
//                 details: "Validation errors: " + JSON.stringify(errors.array()),
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({ success: false, errors: errors.array() });
//         }

//         const { fname, lname, email, phone, password, termsAccepted, recaptchaToken } = req.body;

//         try {
//             console.log('Verifying reCAPTCHA with token:', recaptchaToken.substring(0, 50) + '...');
//             const recaptchaResponse = await axios.post(
//                 `https://www.google.com/recaptcha/api/siteverify`,
//                 null,
//                 {
//                     params: {
//                         secret: process.env.RECAPTCHA_SECRET_KEY,
//                         response: recaptchaToken,
//                     },
//                     timeout: 5000,
//                 }
//             );
//             console.log('reCAPTCHA Response:', recaptchaResponse.data);
//             if (!recaptchaResponse.data.success) {
//                 await ActivityLog.create({
//                     action: "Registration Attempt",
//                     userEmail: email || "Unknown",
//                     success: false,
//                     details: `reCAPTCHA verification failed: ${JSON.stringify(recaptchaResponse.data)}`,
//                     ipAddress: req.ip || req.connection.remoteAddress,
//                 });
//                 return res.status(400).json({
//                     success: false,
//                     message: `reCAPTCHA verification failed: ${recaptchaResponse.data['error-codes']?.join(', ') || 'Unknown error'}`,
//                 });
//             }
//         } catch (error) {
//             console.error('reCAPTCHA Error:', error.message, error.response?.data);
//             await ActivityLog.create({
//                 action: "Registration Attempt",
//                 userEmail: email || "Unknown",
//                 success: false,
//                 details: `Error verifying reCAPTCHA: ${error.message}`,
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({ success: false, message: `Error verifying reCAPTCHA: ${error.message}` });
//         }

//         const sanitizedData = {
//             fname: sanitizeHtml(fname),
//             lname: sanitizeHtml(lname),
//             email: sanitizeHtml(email.trim().toLowerCase()),
//             phone: sanitizeHtml(phone),
//             password,
//             termsAccepted,
//             isVerified: false,
//             role: "customer",
//         };

//         const passwordStrength = zxcvbn(password);
//         if (passwordStrength.score < 3) {
//             await ActivityLog.create({
//                 action: "Registration Attempt",
//                 userEmail: sanitizedData.email,
//                 success: false,
//                 details: `Weak password: ${passwordStrength.feedback.suggestions.join(", ")}`,
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({
//                 success: false,
//                 message: "Password is too weak",
//                 suggestions: passwordStrength.feedback.suggestions,
//             });
//         }

//         const existingCustomer = await Customer.findOne({ email: sanitizedData.email });
//         if (existingCustomer) {
//             await ActivityLog.create({
//                 action: "Registration Attempt",
//                 userEmail: sanitizedData.email,
//                 success: false,
//                 details: "Email already in use",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({ success: false, message: "Email already exists" });
//         }

//         const customer = await Customer.create(sanitizedData);

//         const verificationToken = customer.getVerificationToken();
//         await customer.save();

//         const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
//         try {
//             console.log('Sending verification email to:', customer.email);
//             await sendEmail({
//                 email: customer.email,
//                 subject: "Verify Your Gadget Mart Account",
//                 message: `Hi ${customer.fname},\n\nThank you for registering with Gadget Mart! Please verify your email by clicking the link below:\n\n${verificationUrl}\n\nThis link is valid for 10 minutes.\n\nBest regards,\nGadget Mart Team`,
//             });
//             await ActivityLog.create({
//                 action: "Registration Attempt",
//                 userId: customer._id,
//                 userEmail: customer.email,
//                 success: true,
//                 details: "User registered, verification email sent",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });

//             res.cookie("verify_token", verificationToken, {
//                 httpOnly: true,
//                 secure: process.env.NODE_ENV === "production",
//                 sameSite: "Strict",
//                 maxAge: 10 * 60 * 1000,
//             });

//             res.status(201).json({
//                 success: true,
//                 message: "Registration successful. Please check your email for the verification link.",
//                 userId: customer._id,
//             });
//         } catch (error) {
//             console.error('Email Sending Error:', error.message);
//             await ActivityLog.create({
//                 action: "Registration Attempt",
//                 userId: customer._id,
//                 userEmail: customer.email,
//                 success: false,
//                 details: `User registered, but failed to send verification email: ${error.message}`,
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             await Customer.findByIdAndDelete(customer._id);
//             return res.status(500).json({
//                 success: false,
//                 message: "Registration failed due to email sending error",
//             });
//         }
//     });
// });

// const verifyEmail = asyncHandler(async (req, res, next) => {
//     console.log('Verify Email Token:', req.params.token);
//     const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

//     const customer = await Customer.findOne({
//         verificationToken: hashedToken,
//         verificationTokenExpire: { $gt: Date.now() },
//     });

//     if (!customer) {
//         await ActivityLog.create({
//             action: "Email Verification Attempt",
//             userId: null,
//             userEmail: "Unknown",
//             success: false,
//             details: "Invalid or expired verification token",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "Invalid or expired verification token" });
//     }

//     customer.isVerified = true;
//     customer.verificationToken = null;
//     customer.verificationTokenExpire = null;
//     await customer.save();

//     await ActivityLog.create({
//         action: "Email Verification Attempt",
//         userId: customer._id,
//         userEmail: customer.email,
//         success: true,
//         details: "Email verified successfully",
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });

//     try {
//         console.log('Sending welcome email to:', customer.email);
//         await sendEmail({
//             email: customer.email,
//             subject: "Welcome to Gadget Mart!",
//             message: `Hi ${customer.fname},\n\nYour account has been successfully verified! You can now log in to explore our services.\n\nBest regards,\nGadget Mart Team`,
//         });
//     } catch (error) {
//         console.error('Welcome Email Error:', error.message);
//         await ActivityLog.create({
//             action: "Email Verification Attempt",
//             userId: customer._id,
//             userEmail: customer.email,
//             success: true,
//             details: `Email verified, but failed to send welcome email: ${error.message}`,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//     }

//     res.clearCookie("verify_token");
//     res.status(200).json({
//         success: true,
//         message: "Email verified successfully. You can now log in.",
//     });
// });

// const login = asyncHandler(async (req, res, next) => {
//     console.log('Login Payload:', req.body);
//     await loginLimiter(req, res, async () => {
//         if (!process.env.RECAPTCHA_SECRET_KEY) {
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userEmail: req.body.email || "Unknown",
//                 success: false,
//                 details: "Server configuration error: reCAPTCHA secret key missing",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(500).json({ success: false, message: "Server configuration error: reCAPTCHA secret key missing" });
//         }

//         const errors = validationResult(req);
//         if (!errors.isEmpty()) {
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userEmail: req.body.email || "Unknown",
//                 success: false,
//                 details: "Validation errors: " + JSON.stringify(errors.array()),
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({ success: false, errors: errors.array() });
//         }

//         const { email, password, recaptchaToken } = req.body;

//         try {
//             console.log('Verifying reCAPTCHA with token:', recaptchaToken.substring(0, 50) + '...');
//             const recaptchaResponse = await axios.post(
//                 `https://www.google.com/recaptcha/api/siteverify`,
//                 null,
//                 {
//                     params: {
//                         secret: process.env.RECAPTCHA_SECRET_KEY,
//                         response: recaptchaToken,
//                     },
//                     timeout: 5000,
//                 }
//             );
//             console.log('reCAPTCHA Response:', recaptchaResponse.data);
//             if (!recaptchaResponse.data.success) {
//                 await ActivityLog.create({
//                     action: "Login Attempt",
//                     userEmail: email || "Unknown",
//                     success: false,
//                     details: `reCAPTCHA verification failed: ${JSON.stringify(recaptchaResponse.data)}`,
//                     ipAddress: req.ip || req.connection.remoteAddress,
//                 });
//                 return res.status(400).json({
//                     success: false,
//                     message: `reCAPTCHA verification failed: ${recaptchaResponse.data['error-codes']?.join(', ') || 'Unknown error'}`,
//                 });
//             }
//         } catch (error) {
//             console.error('reCAPTCHA Error:', error.message, error.response?.data);
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userEmail: email || "Unknown",
//                 success: false,
//                 details: `Error verifying reCAPTCHA: ${error.message}`,
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({ success: false, message: `Error verifying reCAPTCHA: ${error.message}` });
//         }

//         const sanitizedEmail = sanitizeHtml(email.trim().toLowerCase());

//         const customer = await Customer.findOne({ email: sanitizedEmail }).select("+password");
//         if (!customer) {
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userEmail: sanitizedEmail,
//                 success: false,
//                 details: "Invalid email",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(401).json({ success: false, message: "Invalid credentials" });
//         }

//         if (customer.lockUntil && customer.lockUntil > Date.now()) {
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userId: customer._id,
//                 userEmail: sanitizedEmail,
//                 success: false,
//                 details: `Account locked until ${new Date(customer.lockUntil).toISOString()}`,
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(403).json({
//                 success: false,
//                 message: `Account is locked. Try again after ${new Date(customer.lockUntil).toLocaleString()}`,
//             });
//         }

//         let isMatch;
//         try {
//             isMatch = await customer.matchPassword(password);
//         } catch (error) {
//             if (error.message === "Password not set for this account") {
//                 await ActivityLog.create({
//                     action: "Login Attempt",
//                     userId: customer._id,
//                     userEmail: sanitizedEmail,
//                     success: false,
//                     details: "Password not set for this account",
//                     ipAddress: req.ip || req.connection.remoteAddress,
//                 });
//                 return res.status(400).json({
//                     success: false,
//                     message: "Password not set for this account. Please reset your password.",
//                 });
//             }
//             throw error;
//         }
//         if (!isMatch) {
//             await customer.incrementLoginAttempts();
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userId: customer._id,
//                 userEmail: sanitizedEmail,
//                 success: false,
//                 details: `Invalid password. Attempt ${customer.loginAttempts}/5`,
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(401).json({ success: false, message: "Invalid credentials" });
//         }

//         if (!customer.isVerified) {
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userId: customer._id,
//                 userEmail: sanitizedEmail,
//                 success: false,
//                 details: "Email not verified",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(403).json({ success: false, message: "Please verify your email before logging in" });
//         }

//         const { plainOtp } = customer.getOtp();
//         await customer.save();

//         try {
//             console.log('Sending OTP email to:', customer.email);
//             await sendEmail({
//                 email: customer.email,
//                 subject: "Your Gadget Mart Login OTP",
//                 message: `Hi ${customer.fname},\n\nYour 6-digit OTP for login is: ${plainOtp}\n\nThis OTP is valid for 10 minutes.\n\nBest regards,\nGadget Mart Team`,
//             });
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userId: customer._id,
//                 userEmail: customer.email,
//                 success: true,
//                 details: "Credentials validated, OTP sent",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             res.status(200).json({
//                 success: true,
//                 message: "Please check your email for the OTP.",
//                 userId: customer._id,
//             });
//         } catch (error) {
//             console.error('OTP Email Sending Error:', error.message);
//             customer.otp = null;
//             customer.otpExpire = null;
//             await customer.save();
//             await ActivityLog.create({
//                 action: "Login Attempt",
//                 userId: customer._id,
//                 userEmail: customer.email,
//                 success: false,
//                 details: `Failed to send OTP email: ${error.message}`,
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(500).json({ success: false, message: `Error sending OTP email: ${error.message}` });
//         }
//     });
// });

// const verifyOtp = asyncHandler(async (req, res, next) => {
//     console.log('Verify OTP Payload:', req.body);
//     await otpLimiter(req, res, async () => {
//         const errors = validationResult(req);
//         if (!errors.isEmpty()) {
//             const { userId } = req.body;
//             const customer = await Customer.findById(userId);
//             await ActivityLog.create({
//                 action: "OTP Verification Attempt",
//                 userId,
//                 userEmail: customer ? customer.email : "Unknown",
//                 success: false,
//                 details: "Validation errors: " + JSON.stringify(errors.array()),
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({ success: false, errors: errors.array() });
//         }

//         const { userId, otp } = req.body;
//         const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

//         const customer = await Customer.findOne({
//             _id: userId,
//             otp: hashedOtp,
//             otpExpire: { $gt: Date.now() },
//         });

//         if (!customer) {
//             const user = await Customer.findById(userId);
//             await ActivityLog.create({
//                 action: "OTP Verification Attempt",
//                 userId,
//                 userEmail: user ? user.email : "Unknown",
//                 success: false,
//                 details: "Invalid or expired OTP",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
//         }

//         await customer.resetLoginAttempts();
//         customer.otp = null;
//         customer.otpExpire = null;
//         await customer.save();

//         await ActivityLog.create({
//             action: "OTP Verification Attempt",
//             userId: customer._id,
//             userEmail: customer.email,
//             success: true,
//             details: "OTP verified successfully",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });

//         sendTokenResponse(customer, 200, res);
//     });
// });

// const updateCustomer = asyncHandler(async (req, res, next) => {
//     console.log('Update Customer Request:', { id: req.params.id, user: req.user.email, body: req.body });
//     const updates = { ...req.body };
//     if (req.file) {
//         updates.image = req.file.filename;
//     }

//     const customer = await Customer.findByIdAndUpdate(req.params.id, updates, {
//         new: true,
//         runValidators: true,
//     });

//     if (!customer) {
//         await ActivityLog.create({
//             action: "Update Customer Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: `Customer not found with id ${req.params.id}`,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(404).json({ success: false, message: "Customer not found" });
//     }

//     await ActivityLog.create({
//         action: "Update Customer Attempt",
//         userId: customer._id,
//         userEmail: customer.email,
//         success: true,
//         details: "Customer profile updated successfully",
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });

//     res.status(200).json({ success: true, data: customer });
// });

// const updatePassword = asyncHandler(async (req, res, next) => {
//     console.log('Update Password Payload:', req.body, 'ID:', req.params.id);
//     console.log('Raw oldPassword:', JSON.stringify(req.body.oldPassword));
//     console.log('req.user:', req.user);
//     const { oldPassword, newPassword, confirmNewPassword } = req.body;

//     if (!oldPassword || !newPassword || !confirmNewPassword) {
//         await ActivityLog.create({
//             action: "Update Password Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: "Missing password fields",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "Old password, new password, and confirm password are required" });
//     }

//     if (newPassword !== confirmNewPassword) {
//         await ActivityLog.create({
//             action: "Update Password Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: "New passwords do not match",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "New passwords do not match" });
//     }

//     const passwordStrength = zxcvbn(newPassword);
//     if (passwordStrength.score < 3) {
//         await ActivityLog.create({
//             action: "Update Password Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: `Weak password: ${passwordStrength.feedback.suggestions.join(", ")}`,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({
//             success: false,
//             message: "New password is too weak",
//             suggestions: passwordStrength.feedback.suggestions,
//         });
//     }

//     let customer = await Customer.findById(req.params.id).select("+password +passwordHistory");
//     if (!customer) {
//         await ActivityLog.create({
//             action: "Update Password Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: "Customer not found",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(404).json({ success: false, message: "Customer not found" });
//     }

//     let isMatch;
//     try {
//         isMatch = await customer.matchPassword(oldPassword);
//     } catch (error) {
//         if (error.message === "Password not set for this account") {
//             await ActivityLog.create({
//                 action: "Update Password Attempt",
//                 userId: req.user.id,
//                 userEmail: req.user.email,
//                 success: false,
//                 details: "Password not set for this account",
//                 ipAddress: req.ip || req.connection.remoteAddress,
//             });
//             return res.status(400).json({
//                 success: false,
//                 message: "Password not set for this account. Please reset your password.",
//             });
//         }
//         throw error;
//     }
//     if (!isMatch) {
//         await ActivityLog.create({
//             action: "Update Password Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: "Incorrect old password",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "Incorrect old password" });
//     }

//     try {
//         await customer.checkPasswordReuse(newPassword);
//     } catch (error) {
//         await ActivityLog.create({
//             action: "Update Password Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: error.message,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: error.message });
//     }

//     customer.password = newPassword;
//     customer.isPasswordModified = true;
//     await customer.save();

//     await ActivityLog.create({
//         action: "Update Password Attempt",
//         userId: customer._id,
//         userEmail: customer.email,
//         success: true,
//         details: "Password updated successfully",
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });

//     sendTokenResponse(customer, 200, res);
// });

// const forgotPassword = asyncHandler(async (req, res, next) => {
//     console.log('Forgot Password Payload:', req.body);
//     const { email } = req.body;

//     if (!email) {
//         await ActivityLog.create({
//             action: "Password Reset Request",
//             userEmail: email || "Unknown",
//             success: false,
//             details: "Email is required",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "Email is required" });
//     }

//     const customer = await Customer.findOne({ email: sanitizeHtml(email.trim().toLowerCase()) });
//     if (!customer) {
//         await ActivityLog.create({
//             action: "Password Reset Request",
//             userEmail: email,
//             success: false,
//             details: "No account found with that email",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(404).json({ success: false, message: "No account found with that email" });
//     }

//     const resetToken = crypto.randomBytes(20).toString("hex");
//     const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

//     customer.resetPasswordToken = hashedToken;
//     customer.resetPasswordExpire = Date.now() + 60 * 60 * 1000;
//     await customer.save();

//     const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

//     try {
//         console.log('Sending password reset email to:', customer.email);
//         await sendEmail({
//             email: customer.email,
//             subject: "Reset Your Gadget Mart Password",
//             message: `Hi ${customer.fname},\n\nYou requested to reset your password. Please click the link below:\n\n${resetUrl}\n\nThis link will expire in 1 hour.\n\nIf you didn’t request this, please ignore this email.\n\nBest regards,\nGadget Mart Team`,
//         });
//         await ActivityLog.create({
//             action: "Password Reset Request",
//             userId: customer._id,
//             userEmail: customer.email,
//             success: true,
//             details: "Password reset email sent",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         res.status(200).json({
//             success: true,
//             message: "Reset password email sent. Please check your inbox.",
//         });
//     } catch (error) {
//         console.error('Password Reset Email Error:', error.message);
//         customer.resetPasswordToken = null;
//         customer.resetPasswordExpire = null;
//         await customer.save();
//         await ActivityLog.create({
//             action: "Password Reset Request",
//             userId: customer._id,
//             userEmail: customer.email,
//             success: false,
//             details: `Error sending reset email: ${error.message}`,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         res.status(500).json({ success: false, message: `Error sending reset email: ${error.message}` });
//     }
// });

// const resetPassword = asyncHandler(async (req, res, next) => {
//     console.log('Reset Password Payload:', req.body, 'Token:', req.params.token);
//     const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

//     const customer = await Customer.findOne({
//         resetPasswordToken: hashedToken,
//         resetPasswordExpire: { $gt: Date.now() },
//     }).select("+passwordHistory");

//     if (!customer) {
//         await ActivityLog.create({
//             action: "Password Reset Attempt",
//             userEmail: "Unknown",
//             success: false,
//             details: "Invalid or expired reset token",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "Invalid or expired reset token" });
//     }

//     const { password, confirmPassword } = req.body;
//     if (!password || !confirmPassword) {
//         await ActivityLog.create({
//             action: "Password Reset Attempt",
//             userId: customer._id,
//             userEmail: customer.email,
//             success: false,
//             details: "Password and confirm password are required",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "Password and confirm password are required" });
//     }

//     if (password !== confirmPassword) {
//         await ActivityLog.create({
//             action: "Password Reset Attempt",
//             userId: customer._id,
//             userEmail: customer.email,
//             success: false,
//             details: "Passwords do not match",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "Passwords do not match" });
//     }

//     const passwordStrength = zxcvbn(password);
//     if (passwordStrength.score < 3) {
//         await ActivityLog.create({
//             action: "Password Reset Attempt",
//             userId: customer._id,
//             userEmail: customer.email,
//             success: false,
//             details: `Weak password: ${passwordStrength.feedback.suggestions.join(", ")}`,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({
//             success: false,
//             message: "Password is too weak",
//             suggestions: passwordStrength.feedback.suggestions,
//         });
//     }

//     try {
//         await customer.checkPasswordReuse(password);
//     } catch (error) {
//         await ActivityLog.create({
//             action: "Password Reset Attempt",
//             userId: customer._id,
//             userEmail: customer.email,
//             success: false,
//             details: error.message,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: error.message });
//     }

//     customer.password = password;
//     customer.resetPasswordToken = null;
//     customer.resetPasswordExpire = null;
//     customer.isPasswordModified = true;
//     await customer.save();

//     await ActivityLog.create({
//         action: "Password Reset Attempt",
//         userId: customer._id,
//         userEmail: customer.email,
//         success: true,
//         details: "Password reset successfully",
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });

//     res.status(200).json({ success: true, message: "Password reset successful. You can now log in." });
// });

// const deleteCustomer = asyncHandler(async (req, res, next) => {
//     console.log('Delete Customer Request:', { id: req.params.id, user: req.user.email });
//     const customer = await Customer.findByIdAndDelete(req.params.id);

//     if (!customer) {
//         await ActivityLog.create({
//             action: "Delete Customer Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: "Customer not found",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(404).json({ success: false, message: "Customer not found" });
//     }

//     await ActivityLog.create({
//         action: "Delete Customer Attempt",
//         userId: customer._id,
//         userEmail: customer.email,
//         success: true,
//         details: "Customer deleted successfully",
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });

//     res.status(200).json({ success: true, message: "Customer deleted successfully" });
// });

// const uploadImage = asyncHandler(async (req, res, next) => {
//     console.log('Image Upload Request:', { user: req.user.email, file: req.file });
//     if (!req.file) {
//         await ActivityLog.create({
//             action: "Image Upload Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: "No file uploaded",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(400).json({ success: false, message: "Please upload a file" });
//     }

//     // Update the customer's image field in the database
//     const customer = await Customer.findByIdAndUpdate(
//         req.user.id,
//         { image: req.file.filename },
//         { new: true, runValidators: true }
//     );

//     if (!customer) {
//         // Clean up the uploaded file if the customer is not found
//         const filePath = path.join('public', 'uploads', req.file.filename);
//         fs.unlink(filePath, (err) => {
//             if (err) console.error('Failed to delete file:', err.message);
//         });
//         await ActivityLog.create({
//             action: "Image Upload Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: `Customer not found with id ${req.user.id}`,
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(404).json({ success: false, message: "Customer not found" });
//     }

//     await ActivityLog.create({
//         action: "Image Upload Attempt",
//         userId: req.user.id,
//         userEmail: req.user.email,
//         success: true,
//         details: `Image uploaded and saved to database: ${req.file.filename}`,
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });

//     res.status(200).json({
//         success: true,
//         message: "Image uploaded successfully",
//         data: req.file.filename,
//     });
// });

// const logout = asyncHandler(async (req, res, next) => {
//     try {
//         if (!req.user) {
//             return res.status(401).json({ success: false, message: "User not authenticated" });
//         }

//         await ActivityLog.create({
//             action: "Logout Attempt",
//             userId: req.user.id || null,
//             userEmail: req.user.email || "Unknown",
//             success: true,
//             details: "User logged out successfully",
//             ipAddress: req.ip || req.connection?.remoteAddress || "Unknown",
//         });

//         res.clearCookie("token", {
//             httpOnly: true,
//             secure: process.env.NODE_ENV === "production",
//             sameSite: "Strict",
//         });

//         return res.status(200).json({ success: true, message: "Logged out successfully" });
//     } catch (error) {
//         console.error("Logout error:", error);
//         return res.status(500).json({ success: false, message: "Logout failed due to server error" });
//     }
// });

// const getMe = asyncHandler(async (req, res, next) => {
//     console.log('GetMe Request:', { userId: req.user.id, userEmail: req.user.email });
//     const customer = await Customer.findById(req.user.id);
//     if (!customer) {
//         await ActivityLog.create({
//             action: "Get Me Attempt",
//             userId: req.user.id,
//             userEmail: req.user.email,
//             success: false,
//             details: "Customer not found",
//             ipAddress: req.ip || req.connection.remoteAddress,
//         });
//         return res.status(404).json({ success: false, message: "Customer not found" });
//     }
//     await ActivityLog.create({
//         action: "Get Me Attempt",
//         userId: req.user.id,
//         userEmail: req.user.email,
//         success: true,
//         details: "Retrieved current customer",
//         ipAddress: req.ip || req.connection.remoteAddress,
//     });
//     res.status(200).json({ success: true, data: customer });
// });

// const sendTokenResponse = (customer, statusCode, res) => {
//     const token = customer.getSignedJwtToken();
//     const options = {
//         expires: new Date(Date.now() + 30 * 60 * 1000),
//         httpOnly: true,
//         secure: process.env.NODE_ENV === "production",
//         sameSite: "Strict",
//     };

//     res.status(statusCode)
//         .cookie("token", token, options)
//         .json({
//             success: true,
//             userId: customer._id,
//             role: customer.role,
//             token,
//         });
// };

// module.exports = {
//     validateRegister,
//     validateLogin,
//     validateOtp,
//     restrictTo,
//     getCustomers,
//     getCustomer,
//     register,
//     verifyEmail,
//     login,
//     verifyOtp,
//     updateCustomer,
//     updatePassword,
//     forgotPassword,
//     resetPassword,
//     deleteCustomer,
//     uploadImage,
//     getMe,
//     logout,
// };

const asyncHandler = require("../middleware/async");
const Customer = require("../models/customer");
const ActivityLog = require("../models/activityLog");
const { body, validationResult } = require("express-validator");
const sanitizeHtml = require("sanitize-html");
const sendEmail = require("../utils/sendEmail");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const axios = require("axios");
const rateLimit = require("express-rate-limit");
const zxcvbn = require("zxcvbn");
const jwt = require("jsonwebtoken");

// Rate-limiting
const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many registration attempts, please try again later",
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many login attempts, please try again after 15 minutes",
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many OTP verification attempts, please try again later",
});

// Validation middleware
const validateRegister = [
  body("fname").trim().notEmpty().withMessage("First name is required"),
  body("lname").trim().notEmpty().withMessage("Last name is required"),
  body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email"),
  body("phone").matches(/^\+?\d{10,15}$/).withMessage("Phone number must be 10-15 digits"),
  body("password")
    .isLength({ min: 8, max: 128 })
    .withMessage("Password must be 8-128 characters")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number")
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage("Password must contain at least one special character"),
  body("confirmPassword")
    .custom((value, { req }) => value === req.body.password)
    .withMessage("Passwords do not match"),
  body("termsAccepted")
    .isBoolean()
    .equals("true")
    .withMessage("You must accept the Terms and Conditions"),
  body("recaptchaToken").notEmpty().withMessage("reCAPTCHA token is required"),
];

const validateLogin = [
  body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email"),
  body("password").notEmpty().withMessage("Password is required"),
  body("recaptchaToken").notEmpty().withMessage("reCAPTCHA token is required"),
];

const validateOtp = [
  body("userId").isMongoId().withMessage("Invalid user ID"),
  body("otp")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits")
    .matches(/^\d{6}$/)
    .withMessage("OTP must contain only digits"),
];

// RBAC Middleware
const restrictTo = (...roles) => {
  return (req, res, next) => {
    const token = req.cookies.token;
    if (!token) {
      try {
        ActivityLog.create({
          action: "Access Attempt",
          userId: req.user?.id || null,
          userEmail: req.user?.email || "Unknown",
          success: false,
          details: "No token provided",
          ipAddress: req.ip || req.connection.remoteAddress,
        });
      } catch (logError) {
        console.error('ActivityLog Error:', logError.message);
      }
      return res.status(401).json({ success: false, message: "No token provided, authorization denied" });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!roles.includes(decoded.role)) {
        ActivityLog.create({
          action: "Access Attempt",
          userId: decoded.id,
          userEmail: decoded.email || "Unknown",
          success: false,
          details: `Access denied for role: ${decoded.role}`,
          ipAddress: req.ip || req.connection.remoteAddress,
        });
        return res.status(403).json({ success: false, message: "Access denied" });
      }
      req.user = decoded;
      next();
    } catch (error) {
      ActivityLog.create({
        action: "Access Attempt",
        userId: req.user?.id || null,
        userEmail: req.user?.email || "Unknown",
        success: false,
        details: `Invalid token: ${error.message}`,
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(401).json({ success: false, message: "Invalid token" });
    }
  };
};

// Controllers
const getCustomers = asyncHandler(async (req, res, next) => {
  console.log('Get Customers Request:', { user: req.user.email });
  const customers = await Customer.find({});
  await ActivityLog.create({
    action: "Get All Customers",
    userId: req.user.id,
    userEmail: req.user.email,
    success: true,
    details: `Retrieved ${customers.length} customers`,
    ipAddress: req.ip || req.connection.remoteAddress,
  });
  res.status(200).json({ success: true, count: customers.length, data: customers });
});

const getCustomer = asyncHandler(async (req, res, next) => {
  console.log('Get Customer Request:', { id: req.params.id, user: req.user.email });
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    await ActivityLog.create({
      action: "Get Customer Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: `Customer not found with id ${req.params.id}`,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(404).json({ success: false, message: "Customer not found" });
  }
  await ActivityLog.create({
    action: "Get Customer Attempt",
    userId: req.user.id,
    userEmail: req.user.email,
    success: true,
    details: `Retrieved customer with id ${req.params.id}`,
    ipAddress: req.ip || req.connection.remoteAddress,
  });
  res.status(200).json({ success: true, data: customer });
});

const register = asyncHandler(async (req, res, next) => {
  console.log('Register Payload:', req.body);
  await registrationLimiter(req, res, async () => {
    if (!process.env.RECAPTCHA_SECRET_KEY) {
      await ActivityLog.create({
        action: "Registration Attempt",
        userEmail: req.body.email || "Unknown",
        success: false,
        details: "Server configuration error: reCAPTCHA secret key missing",
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(500).json({ success: false, message: "Server configuration error: reCAPTCHA secret key missing" });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await ActivityLog.create({
        action: "Registration Attempt",
        userEmail: req.body.email || "Unknown",
        success: false,
        details: "Validation errors: " + JSON.stringify(errors.array()),
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { fname, lname, email, phone, password, termsAccepted, recaptchaToken } = req.body;

    try {
      console.log('Verifying reCAPTCHA with token:', recaptchaToken.substring(0, 50) + '...');
      const recaptchaResponse = await axios.post(
        `https://www.google.com/recaptcha/api/siteverify`,
        null,
        {
          params: {
            secret: process.env.RECAPTCHA_SECRET_KEY,
            response: recaptchaToken,
          },
          timeout: 5000,
        }
      );
      console.log('reCAPTCHA Response:', recaptchaResponse.data);
      if (!recaptchaResponse.data.success) {
        await ActivityLog.create({
          action: "Registration Attempt",
          userEmail: email || "Unknown",
          success: false,
          details: `reCAPTCHA verification failed: ${JSON.stringify(recaptchaResponse.data)}`,
          ipAddress: req.ip || req.connection.remoteAddress,
        });
        return res.status(400).json({
          success: false,
          message: `reCAPTCHA verification failed: ${recaptchaResponse.data['error-codes']?.join(', ') || 'Unknown error'}`,
        });
      }
    } catch (error) {
      console.error('reCAPTCHA Error:', error.message, error.response?.data);
      await ActivityLog.create({
        action: "Registration Attempt",
        userEmail: email || "Unknown",
        success: false,
        details: `Error verifying reCAPTCHA: ${error.message}`,
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, message: `Error verifying reCAPTCHA: ${error.message}` });
    }

    const sanitizedData = {
      fname: sanitizeHtml(fname),
      lname: sanitizeHtml(lname),
      email: sanitizeHtml(email.trim().toLowerCase()),
      phone: sanitizeHtml(phone),
      password,
      termsAccepted,
      isVerified: false,
      role: "customer",
    };

    const passwordStrength = zxcvbn(password);
    if (passwordStrength.score < 3) {
      await ActivityLog.create({
        action: "Registration Attempt",
        userEmail: sanitizedData.email,
        success: false,
        details: `Weak password: ${passwordStrength.feedback.suggestions.join(", ")}`,
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({
        success: false,
        message: "Password is too weak",
        suggestions: passwordStrength.feedback.suggestions,
      });
    }

    const existingCustomer = await Customer.findOne({ email: sanitizedData.email });
    if (existingCustomer) {
      await ActivityLog.create({
        action: "Registration Attempt",
        userEmail: sanitizedData.email,
        success: false,
        details: "Email already in use",
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, message: "Email already exists" });
    }

    const customer = await Customer.create(sanitizedData);

    const verificationToken = customer.getVerificationToken();
    await customer.save();

    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
    try {
      console.log('Sending verification email to:', customer.email);
      await sendEmail({
        email: customer.email,
        subject: "Verify Your Gadget Mart Account",
        message: `Hi ${customer.fname},\n\nThank you for registering with Gadget Mart! Please verify your email by clicking the link below:\n\n${verificationUrl}\n\nThis link is valid for 10 minutes.\n\nBest regards,\nGadget Mart Team`,
      });
      await ActivityLog.create({
        action: "Registration Attempt",
        userId: customer._id,
        userEmail: customer.email,
        success: true,
        details: "User registered, verification email sent",
        ipAddress: req.ip || req.connection.remoteAddress,
      });

      res.cookie("verify_token", verificationToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "Strict",
        maxAge: 10 * 60 * 1000,
      });

      res.status(201).json({
        success: true,
        message: "Registration successful. Please check your email for the verification link.",
        userId: customer._id,
      });
    } catch (error) {
      console.error('Email Sending Error:', error.message);
      await ActivityLog.create({
        action: "Registration Attempt",
        userId: customer._id,
        userEmail: customer.email,
        success: false,
        details: `User registered, but failed to send verification email: ${error.message}`,
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      await Customer.findByIdAndDelete(customer._id);
      return res.status(500).json({
        success: false,
        message: "Registration failed due to email sending error",
      });
    }
  });
});

const verifyEmail = asyncHandler(async (req, res, next) => {
  console.log('Verify Email Token:', req.params.token);
  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const customer = await Customer.findOne({
    verificationToken: hashedToken,
    verificationTokenExpire: { $gt: Date.now() },
  });

  if (!customer) {
    await ActivityLog.create({
      action: "Email Verification Attempt",
      userId: null,
      userEmail: "Unknown",
      success: false,
      details: "Invalid or expired verification token",
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: "Invalid or expired verification token" });
  }

  customer.isVerified = true;
  customer.verificationToken = null;
  customer.verificationTokenExpire = null;
  await customer.save();

  await ActivityLog.create({
    action: "Email Verification Attempt",
    userId: customer._id,
    userEmail: customer.email,
    success: true,
    details: "Email verified successfully",
    ipAddress: req.ip || req.connection.remoteAddress,
  });

  try {
    console.log('Sending welcome email to:', customer.email);
    await sendEmail({
      email: customer.email,
      subject: "Welcome to Gadget Mart!",
      message: `Hi ${customer.fname},\n\nYour account has been successfully verified! You can now log in to explore our services.\n\nBest regards,\nGadget Mart Team`,
    });
  } catch (error) {
    console.error('Welcome Email Error:', error.message);
    await ActivityLog.create({
      action: "Email Verification Attempt",
      userId: customer._id,
      userEmail: customer.email,
      success: true,
      details: `Email verified, but failed to send welcome email: ${error.message}`,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
  }

  res.clearCookie("verify_token");
  res.status(200).json({
    success: true,
    message: "Email verified successfully. You can now log in.",
  });
});

const login = asyncHandler(async (req, res, next) => {
  console.log('Login Payload:', req.body);
  await loginLimiter(req, res, async () => {
    if (!process.env.RECAPTCHA_SECRET_KEY) {
      await ActivityLog.create({
        action: "Login Attempt",
        userEmail: req.body.email || "Unknown",
        success: false,
        details: "Server configuration error: reCAPTCHA secret key missing",
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(500).json({ success: false, message: "Server configuration error: reCAPTCHA secret key missing" });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await ActivityLog.create({
        action: "Login Attempt",
        userEmail: req.body.email || "Unknown",
        success: false,
        details: "Validation errors: " + JSON.stringify(errors.array()),
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password, recaptchaToken } = req.body;

    try {
      console.log('Verifying reCAPTCHA with token:', recaptchaToken.substring(0, 50) + '...');
      const recaptchaResponse = await axios.post(
        `https://www.google.com/recaptcha/api/siteverify`,
        null,
        {
          params: {
            secret: process.env.RECAPTCHA_SECRET_KEY,
            response: recaptchaToken,
          },
          timeout: 5000,
        }
      );
      console.log('reCAPTCHA Response:', recaptchaResponse.data);
      if (!recaptchaResponse.data.success) {
        await ActivityLog.create({
          action: "Login Attempt",
          userEmail: email || "Unknown",
          success: false,
          details: `reCAPTCHA verification failed: ${JSON.stringify(recaptchaResponse.data)}`,
          ipAddress: req.ip || req.connection.remoteAddress,
        });
        return res.status(400).json({
          success: false,
          message: `reCAPTCHA verification failed: ${recaptchaResponse.data['error-codes']?.join(', ') || 'Unknown error'}`,
        });
      }
    } catch (error) {
      console.error('reCAPTCHA Error:', error.message, error.response?.data);
      await ActivityLog.create({
        action: "Login Attempt",
        userEmail: email || "Unknown",
        success: false,
        details: `Error verifying reCAPTCHA: ${error.message}`,
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, message: `Error verifying reCAPTCHA: ${error.message}` });
    }

    const sanitizedEmail = sanitizeHtml(email.trim().toLowerCase());

    const customer = await Customer.findOne({ email: sanitizedEmail }).select("+password");
    if (!customer) {
      await ActivityLog.create({
        action: "Login Attempt",
        userEmail: sanitizedEmail,
        success: false,
        details: "Invalid email",
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    if (customer.lockUntil && customer.lockUntil > Date.now()) {
      await ActivityLog.create({
        action: "Login Attempt",
        userId: customer._id,
        userEmail: sanitizedEmail,
        success: false,
        details: `Account locked until ${new Date(customer.lockUntil).toISOString()}`,
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(403).json({
        success: false,
        message: `Account is locked. Try again after ${new Date(customer.lockUntil).toLocaleString()}`,
      });
    }

    let isMatch;
    try {
      isMatch = await customer.matchPassword(password);
    } catch (error) {
      if (error.message === "Password not set for this account") {
        await ActivityLog.create({
          action: "Login Attempt",
          userId: customer._id,
          userEmail: sanitizedEmail,
          success: false,
          details: "Password not set for this account",
          ipAddress: req.ip || req.connection.remoteAddress,
        });
        return res.status(400).json({
          success: false,
          message: "Password not set for this account. Please reset your password.",
        });
      }
      throw error;
    }
    if (!isMatch) {
      await customer.incrementLoginAttempts();
      await ActivityLog.create({
        action: "Login Attempt",
        userId: customer._id,
        userEmail: sanitizedEmail,
        success: false,
        details: `Invalid password. Attempt ${customer.loginAttempts}/5`,
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    if (!customer.isVerified) {
      await ActivityLog.create({
        action: "Login Attempt",
        userId: customer._id,
        userEmail: sanitizedEmail,
        success: false,
        details: "Email not verified",
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(403).json({ success: false, message: "Please verify your email before logging in" });
    }

    const { plainOtp } = customer.getOtp();
    await customer.save();

    try {
      console.log('Sending OTP email to:', customer.email);
      await sendEmail({
        email: customer.email,
        subject: "Your Gadget Mart Login OTP",
        message: `Hi ${customer.fname},\n\nYour 6-digit OTP for login is: ${plainOtp}\n\nThis OTP is valid for 10 minutes.\n\nBest regards,\nGadget Mart Team`,
      });
      await ActivityLog.create({
        action: "Login Attempt",
        userId: customer._id,
        userEmail: customer.email,
        success: true,
        details: "Credentials validated, OTP sent",
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      res.status(200).json({
        success: true,
        message: "Please check your email for the OTP.",
        userId: customer._id,
      });
    } catch (error) {
      console.error('OTP Email Sending Error:', error.message);
      customer.otp = null;
      customer.otpExpire = null;
      await customer.save();
      await ActivityLog.create({
        action: "Login Attempt",
        userId: customer._id,
        userEmail: customer.email,
        success: false,
        details: `Failed to send OTP email: ${error.message}`,
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(500).json({ success: false, message: `Error sending OTP email: ${error.message}` });
    }
  });
});

const verifyOtp = asyncHandler(async (req, res, next) => {
  console.log('Verify OTP Payload:', req.body);
  await otpLimiter(req, res, async () => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const { userId } = req.body;
      const customer = await Customer.findById(userId);
      await ActivityLog.create({
        action: "OTP Verification Attempt",
        userId,
        userEmail: customer ? customer.email : "Unknown",
        success: false,
        details: "Validation errors: " + JSON.stringify(errors.array()),
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { userId, otp } = req.body;
    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    const customer = await Customer.findOne({
      _id: userId,
      otp: hashedOtp,
      otpExpire: { $gt: Date.now() },
    });

    if (!customer) {
      const user = await Customer.findById(userId);
      await ActivityLog.create({
        action: "OTP Verification Attempt",
        userId,
        userEmail: user ? user.email : "Unknown",
        success: false,
        details: "Invalid or expired OTP",
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    await customer.resetLoginAttempts();
    customer.otp = null;
    customer.otpExpire = null;
    await customer.save();

    await ActivityLog.create({
      action: "OTP Verification Attempt",
      userId: customer._id,
      userEmail: customer.email,
      success: true,
      details: "OTP verified successfully",
      ipAddress: req.ip || req.connection.remoteAddress,
    });

    sendTokenResponse(customer, 200, res);
  });
});

const updateCustomer = asyncHandler(async (req, res, next) => {
  console.log('Update Customer Request:', { id: req.params.id, user: req.user.email, body: req.body });
  const updates = { ...req.body };
  if (req.file) {
    updates.image = req.file.filename;
  }

  const customer = await Customer.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!customer) {
    await ActivityLog.create({
      action: "Update Customer Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: `Customer not found with id ${req.params.id}`,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(404).json({ success: false, message: "Customer not found" });
  }

  await ActivityLog.create({
    action: "Update Customer Attempt",
    userId: customer._id,
    userEmail: customer.email,
    success: true,
    details: "Customer profile updated successfully",
    ipAddress: req.ip || req.connection.remoteAddress,
  });

  res.status(200).json({ success: true, data: customer });
});

const updatePassword = asyncHandler(async (req, res, next) => {
  console.log('Update Password Payload:', req.body, 'ID:', req.params.id);
  console.log('Raw oldPassword:', JSON.stringify(req.body.oldPassword));
  console.log('req.user:', req.user);
  const { oldPassword, newPassword, confirmNewPassword } = req.body;

  if (!oldPassword || !newPassword || !confirmNewPassword) {
    await ActivityLog.create({
      action: "Update Password Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: "Missing password fields",
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: "Old password, new password, and confirm password are required" });
  }

  if (newPassword !== confirmNewPassword) {
    await ActivityLog.create({
      action: "Update Password Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: "New passwords do not match",
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: "New passwords do not match" });
  }

  const passwordStrength = zxcvbn(newPassword);
  if (passwordStrength.score < 3) {
    await ActivityLog.create({
      action: "Update Password Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: `Weak password: ${passwordStrength.feedback.suggestions.join(", ")}`,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({
      success: false,
      message: "New password is too weak",
      suggestions: passwordStrength.feedback.suggestions,
    });
  }

  let customer = await Customer.findById(req.params.id).select("+password +passwordHistory");
  if (!customer) {
    await ActivityLog.create({
      action: "Update Password Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: "Customer not found",
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(404).json({ success: false, message: "Customer not found" });
  }

  let isMatch;
  try {
    isMatch = await customer.matchPassword(oldPassword);
  } catch (error) {
    if (error.message === "Password not set for this account") {
      await ActivityLog.create({
        action: "Update Password Attempt",
        userId: req.user.id,
        userEmail: req.user.email,
        success: false,
        details: "Password not set for this account",
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({
        success: false,
        message: "Password not set for this account. Please reset your password.",
      });
    }
    throw error;
  }
  if (!isMatch) {
    await ActivityLog.create({
      action: "Update Password Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: "Incorrect old password",
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: "Incorrect old password" });
  }

  try {
    await customer.checkPasswordReuse(newPassword);
  } catch (error) {
    await ActivityLog.create({
      action: "Update Password Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: error.message,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: error.message });
  }

  customer.password = newPassword;
  customer.isPasswordModified = true;
  await customer.save();

  await ActivityLog.create({
    action: "Update Password Attempt",
    userId: customer._id,
    userEmail: customer.email,
    success: true,
    details: "Password updated successfully",
    ipAddress: req.ip || req.connection.remoteAddress,
  });

  sendTokenResponse(customer, 200, res);
});

const forgotPassword = asyncHandler(async (req, res, next) => {
  console.log('Forgot Password Payload:', req.body);
  const { email } = req.body;

  if (!email) {
    await ActivityLog.create({
      action: 'Password Reset Request',
      userEmail: email || 'Unknown',
      success: false,
      details: 'Email is required',
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  const customer = await Customer.findOne({ email: sanitizeHtml(email.trim().toLowerCase()) });
  if (!customer) {
    await ActivityLog.create({
      action: 'Password Reset Request',
      userEmail: email,
      success: false,
      details: 'No account found with that email',
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(404).json({ success: false, message: 'No account found with that email' });
  }

  const { plainOtp } = customer.getOtp();
  await customer.save();

  try {
    console.log('Sending OTP email to:', customer.email);
    await sendEmail({
      email: customer.email,
      subject: 'Your Gadget Mart Password Reset OTP',
      message: `Hi ${customer.fname},\n\nYou requested to reset your password. Your 6-digit OTP is: ${plainOtp}\n\nThis OTP is valid for 10 minutes. Enter it on the reset password page to proceed.\n\nIf you didn’t request this, please ignore this email.\n\nBest regards,\nGadget Mart Team`,
    });
    await ActivityLog.create({
      action: 'Password Reset Request',
      userId: customer._id,
      userEmail: customer.email,
      success: true,
      details: 'Password reset OTP sent',
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please check your inbox.',
      userId: customer._id,
    });
  } catch (error) {
    console.error('Password Reset OTP Email Error:', error.message);
    customer.otp = null;
    customer.otpExpire = null;
    await customer.save();
    await ActivityLog.create({
      action: 'Password Reset Request',
      userId: customer._id,
      userEmail: customer.email,
      success: false,
      details: `Error sending OTP email: ${error.message}`,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    res.status(500).json({ success: false, message: `Error sending OTP email: ${error.message}` });
  }
});

const verifyForgotPasswordOtp = asyncHandler(async (req, res, next) => {
  console.log('Verify Forgot Password OTP Payload:', req.body);
  await otpLimiter(req, res, async () => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const { userId } = req.body;
      const customer = await Customer.findById(userId);
      await ActivityLog.create({
        action: 'OTP Verification Attempt (Forgot Password)',
        userId,
        userEmail: customer ? customer.email : 'Unknown',
        success: false,
        details: 'Validation errors: ' + JSON.stringify(errors.array()),
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { userId, otp } = req.body;
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    const customer = await Customer.findOne({
      _id: userId,
      otp: hashedOtp,
      otpExpire: { $gt: Date.now() },
    });

    if (!customer) {
      const user = await Customer.findById(userId);
      await ActivityLog.create({
        action: 'OTP Verification Attempt (Forgot Password)',
        userId,
        userEmail: user ? user.email : 'Unknown',
        success: false,
        details: 'Invalid or expired OTP',
        ipAddress: req.ip || req.connection.remoteAddress,
      });
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    const resetToken = crypto.randomBytes(20).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    customer.resetPasswordToken = hashedToken;
    customer.resetPasswordExpire = Date.now() + 60 * 60 * 1000; // 1 hour
    customer.otp = null;
    customer.otpExpire = null;
    await customer.save();

    await ActivityLog.create({
      action: 'OTP Verification Attempt (Forgot Password)',
      userId: customer._id,
      userEmail: customer.email,
      success: true,
      details: 'OTP verified successfully, reset token issued',
      ipAddress: req.ip || req.connection.remoteAddress,
    });

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      resetToken,
    });
  });
});

const resetPassword = asyncHandler(async (req, res, next) => {
  console.log('Reset Password Payload:', req.body, 'Token:', req.params.token);
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

  const customer = await Customer.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+passwordHistory');

  if (!customer) {
    await ActivityLog.create({
      action: 'Password Reset Attempt (Post-OTP)',
      userEmail: 'Unknown',
      success: false,
      details: 'Invalid or expired reset token',
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
  }

  const { password, confirmPassword } = req.body;
  if (!password || !confirmPassword) {
    await ActivityLog.create({
      action: 'Password Reset Attempt (Post-OTP)',
      userId: customer._id,
      userEmail: customer.email,
      success: false,
      details: 'Password and confirm password are required',
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: 'Password and confirm password are required' });
  }

  if (password !== confirmPassword) {
    await ActivityLog.create({
      action: 'Password Reset Attempt (Post-OTP)',
      userId: customer._id,
      userEmail: customer.email,
      success: false,
      details: 'Passwords do not match',
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: 'Passwords do not match' });
  }

  const passwordStrength = zxcvbn(password);
  if (passwordStrength.score < 3) {
    await ActivityLog.create({
      action: 'Password Reset Attempt (Post-OTP)',
      userId: customer._id,
      userEmail: customer.email,
      success: false,
      details: `Weak password: ${passwordStrength.feedback.suggestions.join(', ')}`,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({
      success: false,
      message: 'Password is too weak',
      suggestions: passwordStrength.feedback.suggestions,
    });
  }

  try {
    await customer.checkPasswordReuse(password);
  } catch (error) {
    await ActivityLog.create({
      action: 'Password Reset Attempt (Post-OTP)',
      userId: customer._id,
      userEmail: customer.email,
      success: false,
      details: error.message,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: error.message });
  }

  customer.password = password;
  customer.resetPasswordToken = null;
  customer.resetPasswordExpire = null;
  customer.isPasswordModified = true;
  await customer.save();

  await ActivityLog.create({
    action: 'Password Reset Attempt (Post-OTP)',
    userId: customer._id,
    userEmail: customer.email,
    success: true,
    details: 'Password reset successfully',
    ipAddress: req.ip || req.connection.remoteAddress,
  });

  res.status(200).json({ success: true, message: 'Password reset successful. You can now log in.' });
});

const deleteCustomer = asyncHandler(async (req, res, next) => {
  console.log('Delete Customer Request:', { id: req.params.id, user: req.user.email });
  const customer = await Customer.findByIdAndDelete(req.params.id);

  if (!customer) {
    await ActivityLog.create({
      action: "Delete Customer Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: "Customer not found",
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(404).json({ success: false, message: "Customer not found" });
  }

  await ActivityLog.create({
    action: "Delete Customer Attempt",
    userId: customer._id,
    userEmail: customer.email,
    success: true,
    details: "Customer deleted successfully",
    ipAddress: req.ip || req.connection.remoteAddress,
  });

  res.status(200).json({ success: true, message: "Customer deleted successfully" });
});

const uploadImage = asyncHandler(async (req, res, next) => {
  console.log('Image Upload Request:', { user: req.user.email, file: req.file });
  if (!req.file) {
    await ActivityLog.create({
      action: "Image Upload Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: "No file uploaded",
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(400).json({ success: false, message: "Please upload a file" });
  }

  const customer = await Customer.findByIdAndUpdate(
    req.user.id,
    { image: req.file.filename },
    { new: true, runValidators: true }
  );

  if (!customer) {
    const filePath = path.join('public', 'Uploads', req.file.filename);
    fs.unlink(filePath, (err) => {
      if (err) console.error('Failed to delete file:', err.message);
    });
    await ActivityLog.create({
      action: "Image Upload Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: `Customer not found with id ${req.user.id}`,
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(404).json({ success: false, message: "Customer not found" });
  }

  await ActivityLog.create({
    action: "Image Upload Attempt",
    userId: req.user.id,
    userEmail: req.user.email,
    success: true,
    details: `Image uploaded and saved to database: ${req.file.filename}`,
    ipAddress: req.ip || req.connection.remoteAddress,
  });

  res.status(200).json({
    success: true,
    message: "Image uploaded successfully",
    data: req.file.filename,
  });
});

const logout = asyncHandler(async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    await ActivityLog.create({
      action: "Logout Attempt",
      userId: req.user.id || null,
      userEmail: req.user.email || "Unknown",
      success: true,
      details: "User logged out successfully",
      ipAddress: req.ip || req.connection?.remoteAddress || "Unknown",
    });

    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
    });

    return res.status(200).json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({ success: false, message: "Logout failed due to server error" });
  }
});

const getMe = asyncHandler(async (req, res, next) => {
  console.log('GetMe Request:', { userId: req.user.id, userEmail: req.user.email });
  const customer = await Customer.findById(req.user.id);
  if (!customer) {
    await ActivityLog.create({
      action: "Get Me Attempt",
      userId: req.user.id,
      userEmail: req.user.email,
      success: false,
      details: "Customer not found",
      ipAddress: req.ip || req.connection.remoteAddress,
    });
    return res.status(404).json({ success: false, message: "Customer not found" });
  }
  await ActivityLog.create({
    action: "Get Me Attempt",
    userId: req.user.id,
    userEmail: req.user.email,
    success: true,
    details: "Retrieved current customer",
    ipAddress: req.ip || req.connection.remoteAddress,
  });
  res.status(200).json({ success: true, data: customer });
});

const sendTokenResponse = (customer, statusCode, res) => {
  const token = customer.getSignedJwtToken();
  const options = {
    expires: new Date(Date.now() + 30 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "Strict",
  };

  res.status(statusCode)
    .cookie("token", token, options)
    .json({
      success: true,
      userId: customer._id,
      role: customer.role,
      token,
    });
};

module.exports = {
  validateRegister,
  validateLogin,
  validateOtp,
  restrictTo,
  getCustomers,
  getCustomer,
  register,
  verifyEmail,
  login,
  verifyOtp,
  updateCustomer,
  updatePassword,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword,
  deleteCustomer,
  uploadImage,
  getMe,
  logout,
};