const mongoose = require('mongoose');

const ActivitySchema = new mongoose.Schema({
  type: { type: String, required: true }, // e.g., running, walking
  durationMinutes: { type: Number, required: true },
  met: { type: Number, required: true }, // metabolic equivalent for activity
  caloriesBurned: { type: Number, required: true },
  date: { type: Date, default: Date.now }
});

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  age: { type: Number },
  gender: { type: String, enum: ['male','female','other'], default: 'male' },
  heightCm: { type: Number }, // cm
  weightKg: { type: Number }, // kg
  activities: [ActivitySchema],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
