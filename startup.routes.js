const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getStartups,
  getStartupById,
  createStartup,
  updateStartup,
  deleteStartup,
  toggleLike,
  addComment,
  getUserStartups,
  getRecommendedStartups
} = require('../controllers/startup.controller');
const auth = require('../middleware/auth');

// Валидация создания стартапа
const startupValidation = [
  body('name').trim().isLength({ min: 3 }).withMessage('Название должно содержать минимум 3 символа'),
  body('goal').trim().isLength({ min: 10 }).withMessage('Цель должна содержать минимум 10 символов'),
  body('description').trim().isLength({ min: 20 }).withMessage('Описание должно содержать минимум 20 символов'),
  body('category').notEmpty().withMessage('Выберите категорию'),
  body('stage').notEmpty().withMessage('Выберите стадию проекта'),
  body('contactEmail').isEmail().withMessage('Введите корректный email'),
  body('telegramContact').notEmpty().withMessage('Укажите Telegram для связи')
];

// Публичные маршруты
router.get('/', getStartups);
router.get('/recommended', auth, getRecommendedStartups);
router.get('/user/me', auth, getUserStartups);
router.get('/:id', getStartupById);

// Защищенные маршруты
router.post('/', auth, startupValidation, createStartup);
router.put('/:id', auth, updateStartup);
router.delete('/:id', auth, deleteStartup);
router.post('/:id/like', auth, toggleLike);
router.post('/:id/comments', auth, addComment);

module.exports = router;