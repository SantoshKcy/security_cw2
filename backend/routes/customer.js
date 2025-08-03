const express = require('express');
const router = express.Router();
const {
  validateRegister,
  validateLogin,
  validateOtp,
  register,
  verifyEmail,
  login,
  verifyOtp,
  getMe,
  getCustomers,
  getCustomer,
  updateCustomer,
  updatePassword,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword,
  deleteCustomer,
  uploadImage,
  logout,
  restrictTo,
} = require('../controllers/customer');
const { protect } = require('../middleware/auth');
const { body } = require('express-validator');
const upload = require('../middleware/uploads');

const validatePasswordUpdate = [
  body('oldPassword').notEmpty().withMessage('Old password is required'),
  body('newPassword')
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be 8-128 characters')
    .matches(/[A-Z]/)
    .withMessage('New password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('New password must contain at least one lowercase letter')
    .matches(/[0-9]/)
    .withMessage('New password must contain at least one number')
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage('New password must contain at least one special character'),
  body('confirmNewPassword')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('New passwords do not match'),
];

const validatePasswordReset = [
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8-128 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number')
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage('Password must contain at least one special character'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
];

router.get('/me', protect, getMe);
router.get('/getCustomers', protect, restrictTo('admin'), getCustomers);
router.get('/:id', protect, restrictTo('admin', 'customer'), getCustomer);
router.put('/update/:id', protect, restrictTo('admin', 'customer'), upload.single('profilePicture'), updateCustomer);
router.put('/updatePassword/:id', protect, restrictTo('admin', 'customer'), validatePasswordUpdate, updatePassword);
router.delete('/:id', protect, restrictTo('admin'), deleteCustomer);

router.post('/register', validateRegister, upload.single('profilePicture'), register);
router.get('/verify-email/:token', verifyEmail);
router.post('/login', validateLogin, login);
router.post('/verify-otp', validateOtp, verifyOtp);
router.post('/forgot-password', forgotPassword);
router.post('/verify-forgot-password-otp', validateOtp, verifyForgotPasswordOtp);
router.post('/reset-password/:token', validatePasswordReset, resetPassword);
router.post('/uploadImage', protect, restrictTo('admin', 'customer'), upload.single('profilePicture'), uploadImage);
router.post('/logout', protect, logout);

module.exports = router;