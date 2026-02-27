const express = require('express');
const router = express.Router();
const Course = require('../models/Course');

// @desc    Получение всех курсов
// @route   GET /api/courses
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { lang } = req.query;
    
    let filter = {};
    if (lang && lang !== 'all') {
      filter.language = lang.toUpperCase();
    }

    const courses = await Course.find(filter).sort('number');

    res.json({
      success: true,
      data: courses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Инициализация курсов (для первого запуска)
// @route   POST /api/courses/init
// @access  Public
router.post('/init', async (req, res) => {
  try {
    await Course.deleteMany({});

    const courses = [
      // Русские курсы
      {
        number: "01",
        title: "Startup School — Astana Hub",
        description: "Курс по запуску стартапа с нуля",
        language: "RU",
        price: "~9990 ₸",
        studentPrice: "~1990 ₸ (до 23 лет)",
        image: "https://tse4.mm.bing.net/th/id/OIP.kVfmbuMmhympVg6iU1l0uwAAAA?w=400&h=200&rs=1&pid=ImgDetMain&o=7&rm=3",
        link: "https://astanahub.com/ru/l/startupschool",
        category: "Полный курс",
        platform: "Astana Hub"
      },
      {
        number: "02",
        title: "Stepik — предпринимательство",
        description: "Интерактивные курсы по бизнес-основам",
        language: "RU",
        price: "Бесплатно",
        image: "https://static.tildacdn.com/tild3237-6335-4932-a538-383365376633/stepik_logotype_blac.svg",
        link: "https://stepik.org/",
        category: "Основы",
        platform: "Stepik",
        isFree: true
      },
      {
        number: "03",
        title: "Wizape — венчурное предпринимательство",
        description: "Курсы по финансированию стартапов",
        language: "RU",
        price: "Бесплатно",
        image: "https://wizape.com/logo.png",
        link: "https://wizape.com/",
        category: "Финансы",
        platform: "Wizape",
        isFree: true
      },
      // Английские курсы
      {
        number: "01",
        title: "Coursera — Entrepreneurship",
        description: "Free introductory courses on entrepreneurship",
        language: "EN",
        price: "Free (audit)",
        studentPrice: "$30-$60 for certificate",
        image: "https://logos-world.net/wp-content/uploads/2023/08/Coursera-Logo.jpg",
        link: "https://www.coursera.org/courses?query=entrepreneurship",
        category: "Introductory",
        platform: "Coursera"
      },
      {
        number: "02",
        title: "Launching Innovative Business",
        description: "Coursera course on launching startups",
        language: "EN",
        price: "Free (audit)",
        studentPrice: "$30-$60 for certificate",
        image: "https://logos-world.net/wp-content/uploads/2023/08/Coursera-Logo.jpg",
        link: "https://www.coursera.org/courses?query=entrepreneurship",
        category: "Launch",
        platform: "Coursera"
      }
    ];

    await Course.insertMany(courses);

    res.json({
      success: true,
      message: 'Курсы успешно инициализированы',
      count: courses.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;