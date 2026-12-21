const express = require('express');
const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const requireAuth = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireAuth);
const VALID_TYPES = new Set(['income', 'expense']);
const REQUIRED_FIELDS = ['type', 'title', 'amount', 'category'];

const isPlainObject = value =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

const validateTransaction = (body, { partial = false } = {}) => {
    if (!isPlainObject(body)) {
        return 'Request body must be a JSON object.';
    }

    const fields = partial
        ? Object.keys(body).filter(field => REQUIRED_FIELDS.includes(field))
        : REQUIRED_FIELDS;

    if (partial && Object.keys(body).length === 0) {
        return 'At least one field must be provided.';
    }

    for (const field of fields) {
        const value = body[field];

        if (value === undefined || value === null || value === '') {
            return field + ' is required.';
        }

        if (field === 'type' && !VALID_TYPES.has(value)) {
            return 'type must be either "income" or "expense".';
        }
        if (field === 'title' && (typeof value !== 'string' || !value.trim())) {
            return 'title must be a non-empty string.';
        }
        if (field === 'category' && (typeof value !== 'string' || !value.trim())) {
            return 'category must be a non-empty string.';
        }
        if (field === 'amount' && (!Number.isFinite(value) || value < 1)) {
            return 'amount must be a number greater than or equal to 1.';
        }
    }

    if (body.date !== undefined && Number.isNaN(Date.parse(body.date))) {
        return 'date must be a valid date.';
    }

    for (const field of ['person', 'method', 'note']) {
        if (body[field] !== undefined && typeof body[field] !== 'string') {
            return field + ' must be a string.';
        }
    }

    return null;
};

const handleError = (res, error, message) => {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: 'Transaction data is invalid.',
            error: error.message
        });
    }

    console.error(message, error);
    return res.status(500).json({
        success: false,
        message
    });
};

// Keep the existing add endpoint and response field intact.
router.post('/add', async (req, res) => {
    const validationError = validateTransaction(req.body);
    if (validationError) {
        return res.status(400).json({ success: false, message: validationError });
    }

    try {
        const transaction = await Transaction.create({
            userId: req.user.id,
            type: req.body.type,
            title: req.body.title.trim(),
            amount: req.body.amount,
            category: req.body.category.trim(),
            person: req.body.person,
            method: req.body.method,
            date: req.body.date,
            note: req.body.note
        });

        return res.status(201).json({
            success: true,
            message: 'Transaction added successfully.',
            transaction
        });
    } catch (error) {
        return handleError(res, error, 'Could not add transaction.');
    }
});

// Place this before /:id so "all" is treated as the collection path.
router.get('/all', async (req, res) => {
    try {
        const transactions = await Transaction.find({ userId: req.user.id })
            .sort({ createdAt: -1, _id: -1 });
        return res.status(200).json({
            success: true,
            message: 'Transactions fetched successfully.',
            total: transactions.length,
            transactions
        });
    } catch (error) {
        return handleError(res, error, 'Could not fetch transactions.');
    }
});

router.get('/:id', async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    try {
        const transaction = await Transaction.findOne({
            _id: req.params.id,
            userId: req.user.id
        });
        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found.' });
        }
        return res.status(200).json({ success: true, transaction });
    } catch (error) {
        return handleError(res, error, 'Could not fetch transaction.');
    }
});

router.put('/:id', async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    const validationError = validateTransaction(req.body, { partial: true });
    if (validationError) {
        return res.status(400).json({ success: false, message: validationError });
    }

    const allowedFields = ['type', 'title', 'amount', 'category', 'person', 'method', 'date', 'note'];
    const updates = {};
    for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
            updates[field] = typeof req.body[field] === 'string' &&
                ['title', 'category'].includes(field)
                ? req.body[field].trim()
                : req.body[field];
        }
    }

    if (Object.keys(updates).length === 0) {
        return res.status(400).json({
            success: false,
            message: 'No transaction fields were provided to update.'
        });
    }

    try {
        const transaction = await Transaction.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { $set: updates },
            { returnDocument: 'after', runValidators: true }
        );
        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found.' });
        }
        return res.status(200).json({
            success: true,
            message: 'Transaction updated successfully.',
            transaction
        });
    } catch (error) {
        return handleError(res, error, 'Could not update transaction.');
    }
});

router.delete('/:id', async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    try {
        const transaction = await Transaction.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.id
        });
        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found.' });
        }
        return res.status(200).json({
            success: true,
            message: 'Transaction deleted successfully.',
            transaction
        });
    } catch (error) {
        return handleError(res, error, 'Could not delete transaction.');
    }
});

module.exports = router;

