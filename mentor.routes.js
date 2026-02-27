const express = require('express');
const router = express.Router();
const Mentor = require('../models/Mentor');
const User = require('../models/User');
const auth = require('../middleware/auth');

// @desc    Получение всех менторов
// @route   GET /api/mentors
// @access  Public
router.get('/', async (req, res) => {
  try {
    const mentors = await Mentor.find({ available: true })
      .sort('-rating')
      .limit(20);

    res.json({
      success: true,
      data: mentors
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Получение топ менторов
// @route   GET /api/mentors/top
// @access  Public
router.get('/top', async (req, res) => {
  try {
    const mentors = await Mentor.find()
      .sort('-rating')
      .limit(6);

    res.json({
      success: true,
      data: mentors
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Стать ментором
// @route   POST /api/mentors/become
// @access  Private
router.post('/become', auth, async (req, res) => {
  try {
    const { specialty, experience, hourlyRate } = req.body;

    const existingMentor = await Mentor.findOne({ user: req.user.id });
    if (existingMentor) {
      return res.status(400).json({ 
        message: 'Вы уже являетесь ментором' 
      });
    }

    const mentor = await Mentor.create({
      user: req.user.id,
      name: req.user.name,
      specialty,
      experience,
      hourlyRate,
      avatar: req.user.avatar,
      bio: req.user.bio,
      skills: req.user.skills
    });

    await User.findByIdAndUpdate(req.user.id, { isMentor: true });

    res.status(201).json({
      success: true,
      data: mentor
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;