const express = require('express');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

const router = express.Router();

//Applicaion health check
router.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Backend is running'
  });
});

//Any authenticated USER
router.get('/profile', authenticate, (req, res) => {
    res.json({
        message: 'Profile reterived successfully',
        user: req.user
    })
})

//ADMIN
router.get('/admin/dashboard', authenticate, authorize('ADMIN'), (req, res) => {
    res.json({
        message: 'Welcome to admin dashboard'
    })
})

//ADMIN and MANAGER
router.get('/admin/manager', authenticate, authorize('ADMIN', 'MANAGER'),(req, res)=>{
    res.json({
        message: 'Reports retrieved successfully'
    })
})

module.exports = router;
