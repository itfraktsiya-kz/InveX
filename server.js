const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Загрузка переменных окружения
dotenv.config();

// Импорт маршрутов
const authRoutes = require('./routes/auth.routes');
const startupRoutes = require('./routes/startup.routes');
const mentorRoutes = require('./routes/mentor.routes');
const userRoutes = require('./routes/user.routes');
const courseRoutes = require('./routes/course.routes');

const app = express();

// Создаем папку uploads если её нет
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5500', 'http://127.0.0.1:5500'],
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Статические файлы для загрузок
app.use('/uploads', express.static(uploadsDir));

// Подключение к MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/startup_hub';
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB подключена успешно'))
.catch((err) => {
  console.error('❌ Ошибка подключения к MongoDB:', err);
  console.log('🔄 Используем файловое хранилище как запасной вариант');
});

// Маршруты API
app.use('/api/auth', authRoutes);
app.use('/api/startups', startupRoutes);
app.use('/api/mentors', mentorRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);

// Базовый маршрут для проверки
app.get('/api', (req, res) => {
  res.json({ 
    message: 'API InveX работает',
    version: '1.0.0',
    status: 'online',
    database: mongoose.connection.readyState === 1 ? 'MongoDB' : 'File Storage'
  });
});

// Простой эндпоинт для создания стартапа (без MongoDB)
app.post('/api/startups/simple', async (req, res) => {
  try {
    const startupData = req.body;
    
    // Добавляем ID и дату
    startupData.id = Date.now();
    startupData.createdAt = new Date().toISOString();
    startupData.views = 0;
    startupData.likes = 0;
    startupData.comments = [];
    
    // Путь к файлу
    const filePath = path.join(__dirname, 'data', 'startups.json');
    
    // Читаем существующие стартапы
    let startups = [];
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      startups = JSON.parse(data);
    }
    
    // Добавляем новый стартап
    startups.push(startupData);
    
    // Сохраняем обратно
    fs.writeFileSync(filePath, JSON.stringify(startups, null, 2));
    
    res.json({ 
      success: true, 
      data: startupData,
      message: 'Стартап успешно создан'
    });
    
  } catch (error) {
    console.error('Ошибка при создании стартапа:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Ошибка при создании стартапа',
      error: error.message 
    });
  }
});

// Эндпоинт для получения всех стартапов (простой)
app.get('/api/startups/simple', (req, res) => {
  try {
    const filePath = path.join(__dirname, 'data', 'startups.json');
    
    if (!fs.existsSync(filePath)) {
      return res.json([]);
    }
    
    const data = fs.readFileSync(filePath, 'utf8');
    const startups = JSON.parse(data);
    
    res.json(startups);
    
  } catch (error) {
    console.error('Ошибка при получении стартапов:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Ошибка при получении стартапов',
      error: error.message 
    });
  }
});

// Обработка ошибок
app.use((err, req, res, next) => {
  console.error('Ошибка сервера:', err.stack);
  res.status(500).json({ 
    success: false,
    message: 'Что-то пошло не так!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Внутренняя ошибка сервера'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на порту ${PORT}`);
  console.log(`📁 Папка для загрузок: ${uploadsDir}`);
  
  // Создаем папку data если её нет
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
    console.log('📁 Создана папка для данных');
  }
  
  // Создаем файл startups.json если его нет
  const startupsFile = path.join(dataDir, 'startups.json');
  if (!fs.existsSync(startupsFile)) {
    fs.writeFileSync(startupsFile, JSON.stringify([], null, 2));
    console.log('📄 Создан файл startups.json');
  }
});