//This file hanlde the token generation and verification and also the refresh the token generation and verification.
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

//First we will read the private and public keys from the file system
const privateKey = fs.readFileSync(
    path.resolve(__dirname, "../..", process.env.JWT_PRIVATE_KEY),
    "utf8"
);

//second we will read the public key from the file system
const publicKey = fs.readFileSync(
    path.resolve(__dirname, "../..", process.env.JWT_PUBLIC_KEY),
    "utf8"
);

//Third we will create a function to generate the short-lived access tokens

function generateAccessToken(user) {
    //We will use the jwt.sign method to generate the access token
    return jwt.sign(
        {
            role: user.role,
        },
        privateKey,
        { 
            algorithm: "RS256",
            subject: user.id.toString(),
            issuer: process.env.JWT_ISSUER,
            audience: process.env.JWT_AUDIENCE,
            expiresIn: "15m" 
        }
    );
}

//Generate the cyprogrphically random refresh token
function generateRefreshToken(){
    return crypto.randomBytes(32).toString('base64url');
}

//Hash refresh token before storing in database
function hashRefreshToken(refreshToken) {
    return crypto.createHash('sha256').update(refreshToken).digest('hex');
}

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    publicKey
};