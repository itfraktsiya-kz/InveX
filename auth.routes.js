const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { register, login, getMe } = require('../controllers/auth.controller');
const auth = require('../middleware/auth');

// Валидация регистрации
const registerValidation = [
  body('name').trim().isLength({ min: 2 }).withMessage('Имя должно содержать минимум 2 символа'),
  body('email').isEmail().withMessage('Введите корректный email').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Пароль должен содержать минимум 6 символов'),
  body('role').isIn(['startup_owner', 'investor', 'mentor']).withMessage('Выберите корректную роль')
];

// Валидация входа
const loginValidation = [
  body('email').isEmail().withMessage('Введите корректный email').normalizeEmail(),
  body('password').notEmpty().withMessage('Введите пароль')
];

// Маршруты
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/me', auth, getMe);

module.exports = router;