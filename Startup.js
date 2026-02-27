const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: String,
  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: [500, 'Комментарий не может быть длиннее 500 символов']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const startupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Название стартапа обязательно'],
    trim: true,
    minlength: [3, 'Название должно содержать минимум 3 символа'],
    maxlength: [100, 'Название должно содержать максимум 100 символов']
  },
  goal: {
    type: String,
    required: [true, 'Цель проекта обязательна'],
    trim: true,
    maxlength: [200, 'Цель должна содержать максимум 200 символов']
  },
  description: {
    type: String,
    required: [true, 'Описание проекта обязательно'],
    trim: true,
    maxlength: [2000, 'Описание должно содержать максимум 2000 символов']
  },
  category: {
    type: String,
    required: true,
    enum: ['IT', 'AI', 'FinTech', 'EdTech', 'Health', 'Eco', 'Ecommerce', 'Other']
  },
  stage: {
    type: String,
    required: true,
    enum: ['idea', 'mvp', 'beta', 'ready', 'scaling']
  },
  teamSize: {
    type: Number,
    min: 1,
    max: 100
  },
  projectCost: {
    type: Number,
    min: 0
  },
  monthlyExpenses: {
    type: Number,
    min: 0
  },
  investmentAsked: {
    type: Number,
    min: 0
  },
  marketSize: String,
  targetAudience: String,
  region: String,
  tractionUsers: {
    type: Number,
    min: 0
  },
  tractionRevenue: {
    type: Number,
    min: 0
  },
  links: {
    github: String,
    website: String
  },
  contactEmail: {
    type: String,
    required: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Пожалуйста, введите корректный email'
    ]
  },
  telegramContact: {
    type: String,
    required: true,
    trim: true
  },
  logo: {
    type: String,
    default: null
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  authorName: String,
  views: {
    type: Number,
    default: 0
  },
  likes: {
    type: Number,
    default: 0
  },
  likedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  comments: [commentSchema],
  rating: {
    type: Number,
    default: 3.0,
    min: 0,
    max: 5
  },
  isDraft: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'funded'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Индексы для поиска
startupSchema.index({ name: 'text', description: 'text', goal: 'text' });
startupSchema.index({ category: 1, stage: 1, status: 1 });
startupSchema.index({ rating: -1, likes: -1, views: -1 });

// Метод для расчета рейтинга
startupSchema.methods.calculateRating = function() {
  const likesWeight = 0.4;
  const commentsWeight = 0.3;
  const viewsWeight = 0.2;
  const ageWeight = 0.1;

  const maxLikes = 100; // Нормализация
  const maxComments = 50;
  const maxViews = 1000;

  const likesScore = Math.min(this.likes / maxLikes, 1) * 5;
  const commentsScore = Math.min(this.comments.length / maxComments, 1) * 5;
  const viewsScore = Math.min(this.views / maxViews, 1) * 5;

  const ageInDays = (Date.now() - this.createdAt) / (1000 * 60 * 60 * 24);
  const ageScore = ageInDays < 30 ? 5 : ageInDays < 90 ? 4 : ageInDays < 180 ? 3 : 2;

  const totalScore = (
    likesScore * likesWeight +
    commentsScore * commentsWeight +
    viewsScore * viewsWeight +
    ageScore * ageWeight
  );

  return Math.min(5, Math.max(1, totalScore));
};

const Startup = mongoose.model('Startup', startupSchema);
module.exports = Startup;