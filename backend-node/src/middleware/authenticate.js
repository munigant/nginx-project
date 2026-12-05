const jwt = require('jsonwebtoken');

const User = require('../models/User');

const { publicKey } = require('../services/tokenService');

async function authenticate(req, res, next) {
    try {
        const token = req.cookies.accessToken
        if (!token) {
            res.status(401).json({
                message: 'Authentication required'
            })
        }
        const decoded = jwt.verify(token, publicKey, {
            algorithms: ["RS256"],
            issuer: process.env.JWT_ISSUER,
            audience: process.env.JWT_AUDIENCE
        })
        const user = await User.findById(decoded.sub).select('id email role disabled')

        if (!user || user.disabled) {
            return res.status(401).json({
                message: 'User not found or disabled'
            })
        }

        req.user = {
            id: user._id.toString(),
            email: user.email,
            role: user.role
        }

        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });

    }

}

module.exports = authenticate;