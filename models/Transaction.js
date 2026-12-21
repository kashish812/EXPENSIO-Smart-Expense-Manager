
const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },

    type: {
        type: String,
        enum: ['income', 'expense'],
        required: true
    },

    title: {
        type: String,
        required: true,
        trim: true
    },

    amount: {
        type: Number,
        required: true,
        min: 1
    },

    category: {
        type: String,
        required: true
    },

    person: {
        type: String,
        default: '',
        trim: true
    },

    method: {
        type: String,
        default: '',
        trim: true,
        maxlength: 40
    },

    date: {
        type: Date,
        default: Date.now
    },

    note: {
        type: String,
        default: ''
    }

}, { timestamps: true });

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
