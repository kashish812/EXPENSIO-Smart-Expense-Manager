const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 80
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
        match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    password: {
        type: String,
        required: true,
        select: false,
        minlength: 8
    }
}, { timestamps: true });

userSchema.set('toJSON', {
    transform: (_document, returnedUser) => {
        delete returnedUser.password;
        delete returnedUser.__v;
        return returnedUser;
    }
});

module.exports = mongoose.model('User', userSchema);
