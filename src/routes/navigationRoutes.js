'use strict';

const express = require('express');
const { requireAdmin } = require('../auth');
const { listNavigation } = require('../controllers/navigationController');

const router = express.Router();

router.get('/navigation', listNavigation);

module.exports = router;
