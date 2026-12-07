'use strict';

const express = require('express');
const { login, logout, me, seed } = require('../controllers/authController');

const router = express.Router();

router.post('/admin/login', login);
router.post('/admin/logout', logout);
router.get('/admin/me', me);
router.post('/admin/seed', seed);

module.exports = router;
