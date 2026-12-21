const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const dns = require('dns');
require('dotenv').config();

const transactionRoutes = require('./routes/transactionRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);

// Serve only the existing frontend files so the UI and API share one origin.
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/index.html', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/style.css', (req, res) => res.sendFile(path.join(__dirname, 'style.css')));
app.get('/script.js', (req, res) => res.sendFile(path.join(__dirname, 'script.js')));

// Return JSON for unknown API paths instead of Express's default HTML page.
app.use('/api', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found.'
    });
});

// Keep API errors in a consistent JSON format, including malformed JSON bodies.
app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
        return res.status(400).json({
            success: false,
            message: 'Request body contains invalid JSON.'
        });
    }

    console.error('Unexpected server error.');
    return res.status(500).json({
        success: false,
        message: 'Internal server error.'
    });
});

const port = process.env.PORT || 5000;

dns.setServers(['1.1.1.1', '8.8.8.8']);

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('MongoDB Connected Successfully!');
        app.listen(port, () => {
            console.log('EXPENSIO Server running on port ' + port + '.');
        });
    })
    .catch(error => {
        // Keep connection diagnostics useful without ever printing credentials or secrets.
        let message = String(error?.message || 'No error message was provided.');
        if (process.env.MONGO_URI) {
            message = message.split(process.env.MONGO_URI).join('[REDACTED_MONGO_URI]');
        }
        if (process.env.JWT_SECRET) {
            message = message.split(process.env.JWT_SECRET).join('[REDACTED_SECRET]');
        }
        message = message
            .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, '[REDACTED_MONGO_URI]')
            .replace(/\/\/[^/@\s]+:[^/@\s]+@/g, '//[REDACTED_CREDENTIALS]@');

        const name = String(error?.name || 'UnknownError').replace(/[^a-zA-Z0-9_.-]/g, '_');
        const code = error?.code == null
            ? 'unavailable'
            : String(error.code).replace(/[^a-zA-Z0-9_.-]/g, '_');
        const details = `${name} ${code} ${message}`;
        let category = 'other';
        if (/querySrv|ENOTFOUND|EAI_AGAIN|DNS/i.test(details)) {
            category = 'DNS';
        } else if (/AuthenticationFailed|bad auth|authentication failed|auth failed/i.test(details)) {
            category = 'authentication';
        } else if (/timeout|timed out|ETIMEDOUT|server selection/i.test(details)) {
            category = 'timeout';
        } else if (/ECONNREFUSED|ECONNRESET|network|socket/i.test(details)) {
            category = 'network';
        }

        console.error('MongoDB connection failed.');
        console.error('Error name:', name);
        console.error('Error code:', code);
        console.error('Error category:', category);
        console.error('Error message:', message);
        process.exitCode = 1;
    });
