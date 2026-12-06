const express = require('express');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const User = require('../models/User');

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

router.get('/admin/users', authenticate, authorize('ADMIN'), async (req, res) => {
    try {
        const users = await User.find()
            .select('_id email role disabled createdAt updatedAt')
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            success: true,
            users: users.map((user) => ({
                id: user._id.toString(),
                email: user.email,
                role: user.role,
                disabled: user.disabled,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            }))
        });
    } catch (error) {
        res.status(500).json({
            message: 'Unable to retrieve users'
        });
    }
});

router.patch('/admin/users/:id/role', authenticate, authorize('ADMIN'), async (req, res) => {
    const allowedRoles = ['USER', 'MANAGER', 'ADMIN'];
    const role = typeof req.body?.role === 'string'
        ? req.body.role.trim().toUpperCase()
        : '';

    if (!allowedRoles.includes(role)) {
        return res.status(400).json({
            message: 'Role must be USER, MANAGER, or ADMIN'
        });
    }

    if (req.params.id === req.user.id) {
        return res.status(400).json({
            message: 'An administrator cannot change their own role'
        });
    }

    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            { new: true, runValidators: true }
        ).select('_id email role disabled');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.json({
            success: true,
            message: 'User role updated',
            user: {
                id: user._id.toString(),
                email: user.email,
                role: user.role,
                disabled: user.disabled
            }
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                message: 'Invalid user ID'
            });
        }

        return res.status(500).json({
            message: 'Unable to update user role'
        });
    }
});

//ADMIN and MANAGER
router.get('/admin/manager', authenticate, authorize('ADMIN', 'MANAGER'),(req, res)=>{
    res.json({
        message: 'Reports retrieved successfully'
    })
})

module.exports = router;
