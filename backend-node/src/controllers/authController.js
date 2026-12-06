//import the bycrypt library for hashing the password
const bcrypt = require('bcryptjs');
//import the user model for accessing the user data in the database
const User = require('../models/User');
//import the token service for generating and verifying tokens
const RefreshSession = require('../models/RefreshSession');
const { generateAccessToken, generateRefreshToken, hashRefreshToken } = require('../services/tokenService');

async function register(req, res) {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
            message: "A valid email address is required"
        });
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            message: "Password must be at least 8 characters and no more than 72 bytes"
        });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    try {
        const user = await User.create({
            email: normalizedEmail,
            passwordHash
        });

        return res.status(201).json({
            message: "Registration successful",
            user: {
                id: user._id.toString(),
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "An account with this email already exists"
            });
        }

        throw error;
    }
}

async function loginWithRoles(req, res, allowedRoles) {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({
            message: 'Email and password are required'
        });
    }

    const user = await User.findOne({
        email: email.trim().toLowerCase()
    });

    if (!user || user.disabled || !allowedRoles.includes(user.role)) {
        return res.status(401).json({
            message: 'Invalid email or password'
        });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
        return res.status(401).json({
            message: 'Invalid email or password'
        });
    }

    //access token
    const accessToken = generateAccessToken(user);

    //Refresh token
    const refreshToken = generateRefreshToken();

    await RefreshSession.create({
        userId: user._id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60 * 1000
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  return res.json({
    message: "Login successful",
    user: {
      id: user._id.toString(),
      email: user.email,
      role: user.role
    }
  });
}

function login(req, res) {
    return loginWithRoles(req, res, ['USER', 'MANAGER']);
}

function adminLogin(req, res) {
    return loginWithRoles(req, res, ['ADMIN']);
}

async function refresh(req, res) {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
        return res.status(401).json({
            message: "Refresh token required"
        });
    }

    const tokenHash = hashRefreshToken(refreshToken);
    const session = await RefreshSession.findOne({
        tokenHash,
        revokedAt: null,
        expiresAt: { $gt: new Date() }
    });

    if (!session) {
        return res.status(401).json({
            message: "Invalid or expired refresh token"
        });
    }

    const user = await User.findById(session.userId);
    if (!user || user.disabled) {
        return res.status(401).json({
            message: "User not found or disabled"
        });
    }

    session.revokedAt = new Date();
    await session.save();

    const accessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken();

    await RefreshSession.create({
        userId: user._id,
        tokenHash: hashRefreshToken(newRefreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 15 * 60 * 1000
    });

    res.cookie("refreshToken", newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/auth",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.json({
        message: "Token refresh successful"
    });
}

async function logout(req, res) {
    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {
        await RefreshSession.updateOne(
            { tokenHash: hashRefreshToken(refreshToken), revokedAt: null },
            { $set: { revokedAt: new Date() } }
        );
    }

    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/auth"
    });

    return res.json({
        message: "Logout successful"
    });
}

module.exports = {
    register,
    login,
    adminLogin,
    refresh,
    logout
};