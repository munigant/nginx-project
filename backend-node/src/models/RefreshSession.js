//Refresh session token schema and modal and beforing proivde code and check the User.js file

const mongoose = require('mongoose');

const refreshSessionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    tokenHash: {
        type: String,
        required: true,
        unique: true
    },
    expiresAt: {
        type: Date,
        required: true
    },
    revokedAt:{
        type:Date,
        default: null
    }
}, {
    timestamps: true
});

const RefreshSession = mongoose.model('RefreshSession', refreshSessionSchema);

module.exports = RefreshSession;