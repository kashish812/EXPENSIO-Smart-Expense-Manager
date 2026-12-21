const jwt = require('jsonwebtoken');

const requireAuth = (req, res, next) => {
    const header = req.headers.authorization;
    const [scheme, token] = typeof header === 'string' ? header.split(' ') : [];

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({
            success: false,
            message: 'Authentication token is required.'
        });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
        console.error('JWT_SECRET is not configured.');
        return res.status(500).json({
            success: false,
            message: 'Authentication is not configured.'
        });
    }

    try {
        const payload = jwt.verify(token, secret);
        if (!payload.sub) {
            return res.status(401).json({
                success: false,
                message: 'Authentication token is invalid or expired.'
            });
        }

        req.user = { id: payload.sub };
        return next();
    } catch {
        return res.status(401).json({
            success: false,
            message: 'Authentication token is invalid or expired.'
        });
    }
};

module.exports = requireAuth;
