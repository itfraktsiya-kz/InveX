const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  number: String,
  title: {
    type: String,
    required: true
  },
  description: String,
  language: {
    type: String,
    enum: ['RU', 'EN'],
    required: true
  },
  price: String,
  studentPrice: String,
  image: String,
  link: String,
  category: String,
  platform: String,
  duration: String,
  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced']
  },
  isFree: {
    type: Boolean,
    default: false
  },
  tags: [String],
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  enrolled: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Course = mongoose.model('Course', courseSchema);
module.exports = Course;