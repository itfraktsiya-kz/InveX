const Startup = require('../models/Startup');
const User = require('../models/User');
const { validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');

// Вспомогательная функция для работы с файлами
const fileStorage = {
  // Получить все стартапы из файла
  getAllFromFile: () => {
    try {
      const filePath = path.join(__dirname, '..', 'data', 'startups.json');
      if (!fs.existsSync(filePath)) {
        return [];
      }
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Ошибка чтения файла стартапов:', error);
      return [];
    }
  },

  // Сохранить стартапы в файл
  saveToFile: (startups) => {
    try {
      const filePath = path.join(__dirname, '..', 'data', 'startups.json');
      fs.writeFileSync(filePath, JSON.stringify(startups, null, 2));
      return true;
    } catch (error) {
      console.error('Ошибка сохранения стартапов в файл:', error);
      return false;
    }
  },

  // Добавить новый стартап в файл
  addStartup: (startupData) => {
    const startups = fileStorage.getAllFromFile();
    startups.push(startupData);
    return fileStorage.saveToFile(startups);
  },

  // Обновить стартап
  updateStartup: (id, updateData) => {
    const startups = fileStorage.getAllFromFile();
    const index = startups.findIndex(s => s.id == id || s._id == id);
    if (index !== -1) {
      startups[index] = { ...startups[index], ...updateData };
      return fileStorage.saveToFile(startups);
    }
    return false;
  },

  // Удалить стартап
  deleteStartup: (id) => {
    const startups = fileStorage.getAllFromFile();
    const filtered = startups.filter(s => s.id != id && s._id != id);
    return fileStorage.saveToFile(filtered);
  }
};

// @desc    Получение всех стартапов с фильтрацией
// @route   GET /api/startups
// @access  Public
exports.getStartups = async (req, res) => {
  try {
    const { 
      category, 
      stage, 
      search, 
      sort = '-createdAt',
      page = 1,
      limit = 12 
    } = req.query;

    // Пытаемся получить данные из MongoDB
    let startups = [];
    let total = 0;
    let usingMongoDB = false;

    try {
      // Построение фильтра для MongoDB
      let filter = { isDraft: false, status: 'active' };
      
      if (category && category !== 'all') {
        filter.category = category;
      }
      
      if (stage && stage !== 'all') {
        filter.stage = stage;
      }
      
      if (search) {
        filter.$text = { $search: search };
      }

      // Пагинация
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const skip = (pageNum - 1) * limitNum;

      // Получение стартапов из MongoDB
      startups = await Startup.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .populate('author', 'name email avatar');

      total = await Startup.countDocuments(filter);
      usingMongoDB = true;

      // Для каждого стартапа проверяем, лайкнул ли текущий пользователь
      if (req.user) {
        const user = await User.findById(req.user.id);
        startups.forEach(startup => {
          startup._doc.likedByUser = user?.likedStartups?.includes(startup._id) || false;
        });
      }

    } catch (mongoError) {
      console.log('MongoDB недоступна, используем файловое хранилище');
      
      // Используем файловое хранилище
      let allStartups = fileStorage.getAllFromFile();
      
      // Фильтрация
      if (category && category !== 'all') {
        allStartups = allStartups.filter(s => s.category === category);
      }
      if (stage && stage !== 'all') {
        allStartups = allStartups.filter(s => s.stage === stage);
      }
      if (search) {
        const searchLower = search.toLowerCase();
        allStartups = allStartups.filter(s => 
          s.name?.toLowerCase().includes(searchLower) ||
          s.description?.toLowerCase().includes(searchLower) ||
          s.goal?.toLowerCase().includes(searchLower)
        );
      }
      
      // Сортировка
      if (sort === '-createdAt') {
        allStartups.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      } else if (sort === '-likes') {
        allStartups.sort((a, b) => (b.likes || 0) - (a.likes || 0));
      } else if (sort === '-rating') {
        allStartups.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      }
      
      total = allStartups.length;
      
      // Пагинация
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const skip = (pageNum - 1) * limitNum;
      startups = allStartups.slice(skip, skip + limitNum);
      
      // Добавляем информацию о лайках
      if (req.user) {
        startups.forEach(startup => {
          startup.likedByUser = startup.likedBy?.includes(req.user.id) || false;
        });
      }
    }

    res.json({
      success: true,
      data: startups,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      },
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при получении стартапов:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при получении стартапов',
      error: error.message 
    });
  }
};

// @desc    Получение одного стартапа
// @route   GET /api/startups/:id
// @access  Public
exports.getStartupById = async (req, res) => {
  try {
    const { id } = req.params;
    let startup = null;
    let usingMongoDB = false;

    try {
      // Пытаемся получить из MongoDB
      startup = await Startup.findById(id)
        .populate('author', 'name email avatar')
        .populate('comments.user', 'name avatar');

      if (startup) {
        // Увеличиваем счетчик просмотров
        startup.views += 1;
        await startup.save();
        usingMongoDB = true;
      }
    } catch (mongoError) {
      console.log('MongoDB недоступна, ищем в файловом хранилище');
    }

    // Если не нашли в MongoDB, ищем в файлах
    if (!startup) {
      const startups = fileStorage.getAllFromFile();
      startup = startups.find(s => s.id == id || s._id == id);
      
      if (startup) {
        // Увеличиваем просмотры
        startup.views = (startup.views || 0) + 1;
        fileStorage.updateStartup(id, { views: startup.views });
      }
    }

    if (!startup) {
      return res.status(404).json({ 
        success: false,
        message: 'Стартап не найден' 
      });
    }

    // Проверяем, лайкнул ли текущий пользователь
    if (req.user) {
      if (usingMongoDB) {
        const user = await User.findById(req.user.id);
        startup._doc.likedByUser = user?.likedStartups?.includes(startup._id) || false;
      } else {
        startup.likedByUser = startup.likedBy?.includes(req.user.id) || false;
      }
    }

    res.json({
      success: true,
      data: startup,
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при получении стартапа:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при получении стартапа',
      error: error.message 
    });
  }
};

// @desc    Создание стартапа
// @route   POST /api/startups
// @access  Private
exports.createStartup = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        message: 'Ошибка валидации', 
        errors: errors.array() 
      });
    }

    const startupData = {
      ...req.body,
      author: req.user.id,
      authorName: req.user.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      views: 0,
      likes: 0,
      likedBy: [],
      comments: [],
      rating: 3.0,
      isDraft: false,
      status: 'active'
    };

    let savedStartup;
    let usingMongoDB = false;

    try {
      // Пытаемся сохранить в MongoDB
      const startup = new Startup(startupData);
      savedStartup = await startup.save();
      usingMongoDB = true;
    } catch (mongoError) {
      console.log('MongoDB недоступна, сохраняем в файл');
      
      // Сохраняем в файл
      startupData.id = Date.now();
      startupData._id = startupData.id;
      
      const success = fileStorage.addStartup(startupData);
      if (!success) {
        throw new Error('Не удалось сохранить стартап');
      }
      
      savedStartup = startupData;
    }

    res.status(201).json({
      success: true,
      data: savedStartup,
      message: 'Стартап успешно создан',
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при создании стартапа:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при создании стартапа',
      error: error.message 
    });
  }
};

// @desc    Обновление стартапа
// @route   PUT /api/startups/:id
// @access  Private
exports.updateStartup = async (req, res) => {
  try {
    const { id } = req.params;
    let startup;
    let usingMongoDB = false;

    try {
      // Пытаемся обновить в MongoDB
      startup = await Startup.findById(id);

      if (!startup) {
        return res.status(404).json({ 
          success: false,
          message: 'Стартап не найден' 
        });
      }

      // Проверка прав
      if (startup.author.toString() !== req.user.id) {
        return res.status(403).json({ 
          success: false,
          message: 'Нет прав на редактирование этого стартапа' 
        });
      }

      startup = await Startup.findByIdAndUpdate(
        id,
        { ...req.body, updatedAt: new Date().toISOString() },
        { new: true, runValidators: true }
      );
      
      usingMongoDB = true;

    } catch (mongoError) {
      console.log('MongoDB недоступна, обновляем в файле');
      
      // Обновляем в файле
      const startups = fileStorage.getAllFromFile();
      const index = startups.findIndex(s => s.id == id || s._id == id);
      
      if (index === -1) {
        return res.status(404).json({ 
          success: false,
          message: 'Стартап не найден' 
        });
      }

      // Проверка прав
      if (startups[index].author !== req.user.id) {
        return res.status(403).json({ 
          success: false,
          message: 'Нет прав на редактирование этого стартапа' 
        });
      }

      startups[index] = {
        ...startups[index],
        ...req.body,
        updatedAt: new Date().toISOString()
      };

      fileStorage.saveToFile(startups);
      startup = startups[index];
    }

    res.json({
      success: true,
      data: startup,
      message: 'Стартап успешно обновлен',
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при обновлении стартапа:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при обновлении стартапа',
      error: error.message 
    });
  }
};

// @desc    Удаление стартапа
// @route   DELETE /api/startups/:id
// @access  Private
exports.deleteStartup = async (req, res) => {
  try {
    const { id } = req.params;
    let usingMongoDB = false;

    try {
      // Пытаемся удалить из MongoDB
      const startup = await Startup.findById(id);

      if (!startup) {
        return res.status(404).json({ 
          success: false,
          message: 'Стартап не найден' 
        });
      }

      // Проверка прав
      if (startup.author.toString() !== req.user.id) {
        return res.status(403).json({ 
          success: false,
          message: 'Нет прав на удаление этого стартапа' 
        });
      }

      await startup.deleteOne();
      usingMongoDB = true;

    } catch (mongoError) {
      console.log('MongoDB недоступна, удаляем из файла');
      
      // Удаляем из файла
      const startups = fileStorage.getAllFromFile();
      const startup = startups.find(s => s.id == id || s._id == id);
      
      if (!startup) {
        return res.status(404).json({ 
          success: false,
          message: 'Стартап не найден' 
        });
      }

      // Проверка прав
      if (startup.author !== req.user.id) {
        return res.status(403).json({ 
          success: false,
          message: 'Нет прав на удаление этого стартапа' 
        });
      }

      fileStorage.deleteStartup(id);
    }

    res.json({
      success: true,
      message: 'Стартап успешно удален',
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при удалении стартапа:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при удалении стартапа',
      error: error.message 
    });
  }
};

// @desc    Лайк/анлайк стартапа
// @route   POST /api/startups/:id/like
// @access  Private
exports.toggleLike = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    let usingMongoDB = false;
    let result;

    try {
      // Пытаемся обработать в MongoDB
      const startup = await Startup.findById(id);
      const user = await User.findById(userId);

      if (!startup) {
        return res.status(404).json({ 
          success: false,
          message: 'Стартап не найден' 
        });
      }

      const hasLiked = user.likedStartups.includes(startup._id);

      if (hasLiked) {
        // Удаляем лайк
        user.likedStartups = user.likedStartups.filter(
          uid => uid.toString() !== startup._id.toString()
        );
        startup.likedBy = startup.likedBy.filter(
          uid => uid.toString() !== user._id.toString()
        );
        startup.likes = Math.max(0, startup.likes - 1);
      } else {
        // Добавляем лайк
        user.likedStartups.push(startup._id);
        startup.likedBy.push(user._id);
        startup.likes += 1;
      }

      // Пересчет рейтинга
      startup.rating = startup.calculateRating();

      await user.save();
      await startup.save();

      result = {
        liked: !hasLiked,
        likes: startup.likes,
        rating: startup.rating
      };
      
      usingMongoDB = true;

    } catch (mongoError) {
      console.log('MongoDB недоступна, обрабатываем лайк в файле');
      
      // Обрабатываем в файле
      const startups = fileStorage.getAllFromFile();
      const startupIndex = startups.findIndex(s => s.id == id || s._id == id);
      
      if (startupIndex === -1) {
        return res.status(404).json({ 
          success: false,
          message: 'Стартап не найден' 
        });
      }

      const startup = startups[startupIndex];
      const hasLiked = startup.likedBy?.includes(userId) || false;

      if (hasLiked) {
        startup.likedBy = startup.likedBy?.filter(uid => uid !== userId) || [];
        startup.likes = Math.max(0, (startup.likes || 0) - 1);
      } else {
        startup.likedBy = [...(startup.likedBy || []), userId];
        startup.likes = (startup.likes || 0) + 1;
      }

      // Сохраняем изменения
      fileStorage.saveToFile(startups);

      result = {
        liked: !hasLiked,
        likes: startup.likes,
        rating: startup.rating || 3.0
      };
    }

    res.json({
      success: true,
      ...result,
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при обработке лайка:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при обработке лайка',
      error: error.message 
    });
  }
};

// @desc    Добавление комментария
// @route   POST /api/startups/:id/comments
// @access  Private
exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Текст комментария не может быть пустым' 
      });
    }

    const comment = {
      user: req.user.id,
      userName: req.user.name,
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    let usingMongoDB = false;

    try {
      // Пытаемся добавить в MongoDB
      const startup = await Startup.findById(id);

      if (!startup) {
        return res.status(404).json({ 
          success: false,
          message: 'Стартап не найден' 
        });
      }

      startup.comments.push(comment);
      startup.rating = startup.calculateRating();
      await startup.save();
      
      usingMongoDB = true;

    } catch (mongoError) {
      console.log('MongoDB недоступна, добавляем комментарий в файл');
      
      // Добавляем в файл
      const startups = fileStorage.getAllFromFile();
      const startupIndex = startups.findIndex(s => s.id == id || s._id == id);
      
      if (startupIndex === -1) {
        return res.status(404).json({ 
          success: false,
          message: 'Стартап не найден' 
        });
      }

      startups[startupIndex].comments = [
        ...(startups[startupIndex].comments || []),
        comment
      ];

      fileStorage.saveToFile(startups);
    }

    res.status(201).json({
      success: true,
      data: comment,
      message: 'Комментарий добавлен',
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при добавлении комментария:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при добавлении комментария',
      error: error.message 
    });
  }
};

// @desc    Получение стартапов пользователя
// @route   GET /api/startups/user/me
// @access  Private
exports.getUserStartups = async (req, res) => {
  try {
    const userId = req.user.id;
    let published = [];
    let drafts = [];
    let usingMongoDB = false;

    try {
      // Пытаемся получить из MongoDB
      published = await Startup.find({ 
        author: userId,
        isDraft: false 
      }).sort('-createdAt');

      drafts = await Startup.find({ 
        author: userId,
        isDraft: true 
      }).sort('-updatedAt');
      
      usingMongoDB = true;

    } catch (mongoError) {
      console.log('MongoDB недоступна, получаем из файла');
      
      // Получаем из файла
      const allStartups = fileStorage.getAllFromFile();
      published = allStartups.filter(s => s.author === userId && !s.isDraft);
      drafts = allStartups.filter(s => s.author === userId && s.isDraft);
    }

    res.json({
      success: true,
      data: {
        published,
        drafts
      },
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при получении стартапов пользователя:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при получении стартапов пользователя',
      error: error.message 
    });
  }
};

// @desc    Получение рекомендованных стартапов
// @route   GET /api/startups/recommended
// @access  Private
exports.getRecommendedStartups = async (req, res) => {
  try {
    const userId = req.user.id;
    let recommended = [];
    let usingMongoDB = false;

    try {
      // Пытаемся получить из MongoDB
      const user = await User.findById(userId);

      recommended = await Startup.find({ 
        isDraft: false,
        status: 'active',
        author: { $ne: userId }
      })
        .sort('-rating -likes -views')
        .limit(10)
        .populate('author', 'name avatar');
      
      usingMongoDB = true;

    } catch (mongoError) {
      console.log('MongoDB недоступна, получаем рекомендации из файла');
      
      // Получаем из файла
      const allStartups = fileStorage.getAllFromFile();
      recommended = allStartups
        .filter(s => !s.isDraft && s.status === 'active' && s.author !== userId)
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 10);
    }

    res.json({
      success: true,
      data: recommended,
      storage: usingMongoDB ? 'mongodb' : 'file'
    });

  } catch (error) {
    console.error('Ошибка при получении рекомендаций:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка при получении рекомендаций',
      error: error.message 
    });
  }
};