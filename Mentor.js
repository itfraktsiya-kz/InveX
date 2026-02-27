const mongoose = require('mongoose');

const mentorSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  specialty: {
    type: String,
    required: true
  },
  experience: String,
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  projects: {
    type: Number,
    default: 0
  },
  available: {
    type: Boolean,
    default: true
  },
  avatar: String,
  bio: String,
  skills: [String],
  hourlyRate: Number,
  languages: [String],
  reviews: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    userName: String,
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  mentees: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Mentor = mongoose.model('Mentor', mentorSchema);
module.exports = Mentor;