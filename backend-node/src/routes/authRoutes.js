const express = require('express');

const { register, login, adminLogin, logout, refresh} = require('../controllers/authController');

const router = express.Router();

router.post('/register', register);

router.post('/login',login)

router.post('/admin/login', adminLogin)

router.post('/refresh', refresh)

router.post('/logout', logout)

module.exports = router;