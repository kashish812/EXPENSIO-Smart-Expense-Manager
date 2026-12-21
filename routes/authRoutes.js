const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const safeUser = user => ({
    id: user._id,
    name: user.name,
    email: user.email
});

const createToken = user => jwt.sign(
    { sub: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
);

const validateCredentials = ({ name, email, password }, includeName) => {
    if (includeName && (typeof name !== 'string' || !name.trim() || name.trim().length > 80)) {
        return 'name is required and must be 80 characters or fewer.';
    }
    if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
        return 'A valid email is required.';
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        return 'password must be between 8 and 128 characters.';
    }
    return null;
};

router.post('/register', async (req, res) => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};
    const validationError = validateCredentials(body, true);
    if (validationError) {
        return res.status(400).json({ success: false, message: validationError });
    }

    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET is not configured.');
        return res.status(500).json({ success: false, message: 'Authentication is not configured.' });
    }

    try {
        const email = body.email.trim().toLowerCase();
        const existingUser = await User.findOne({ email }).select('_id');
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
        }

        const passwordHash = await bcrypt.hash(body.password, 12);
        const user = await User.create({
            name: body.name.trim(),
            email,
            password: passwordHash
        });

        return res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            token: createToken(user),
            user: safeUser(user)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: 'Registration details are invalid.' });
        }
        console.error('Could not register user:', error.name, error.code || '');
        return res.status(500).json({ success: false, message: 'Could not register user.' });
    }
});

router.post('/login', async (req, res) => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};
    const validationError = validateCredentials(body, false);
    if (validationError) {
        return res.status(400).json({ success: false, message: validationError });
    }

    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET is not configured.');
        return res.status(500).json({ success: false, message: 'Authentication is not configured.' });
    }

    try {
        const user = await User.findOne({ email: body.email.trim().toLowerCase() })
            .select('+password');
        if (!user || !(await bcrypt.compare(body.password, user.password))) {
            return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
        }

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            token: createToken(user),
            user: safeUser(user)
        });
    } catch (error) {
        console.error('Could not log in user:', error.name, error.code || '');
        return res.status(500).json({ success: false, message: 'Could not log in user.' });
    }
});

module.exports = router;
