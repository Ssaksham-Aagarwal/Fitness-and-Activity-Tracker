const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');

// Helper calculations
function calculateBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const h = heightCm / 100;
  const bmi = weightKg / (h * h);
  return Math.round(bmi * 10) / 10;
}

// BMR (Mifflin-St Jeor)
function calculateBMR({ weightKg, heightCm, age, gender }) {
  if (!weightKg || !heightCm || !age) return null;
  if (gender === 'female') {
    return Math.round((10 * weightKg + 6.25 * heightCm - 5 * age - 161) );
  } else {
    // male and default
    return Math.round((10 * weightKg + 6.25 * heightCm - 5 * age + 5) );
  }
}

// calories burned = MET * bodyWeightKg * durationHours
function caloriesForActivity(met, weightKg, durationMinutes) {
  if (!met || !weightKg || !durationMinutes) return 0;
  return Math.round(met * weightKg * (durationMinutes / 60));
}

// GET /api/user/profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ msg: 'User not found' });
    const bmi = calculateBMI(user.weightKg, user.heightCm);
    const bmr = calculateBMR({ weightKg: user.weightKg, heightCm: user.heightCm, age: user.age, gender: user.gender });
    res.json({ user, stats: { bmi, bmr } });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// PUT /api/user/profile - update basic profile
router.put('/profile', auth, async (req, res) => {
  try {
    const updates = (({ name, age, gender, heightCm, weightKg }) => ({ name, age, gender, heightCm, weightKg }))(req.body);
    const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true }).select('-passwordHash');
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// POST /api/user/activity - record an activity
router.post('/activity', auth, async (req, res) => {
  try {
    const { type, durationMinutes, met } = req.body;
    if (!type || !durationMinutes || !met) return res.status(400).json({ msg: 'type, durationMinutes and met required' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    const caloriesBurned = caloriesForActivity(met, user.weightKg || 0, durationMinutes);
    const activity = { type, durationMinutes, met, caloriesBurned, date: new Date() };

    user.activities.push(activity);
    await user.save();

    res.json({ activity, totalActivities: user.activities.length });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// GET /api/user/summary - aggregated stats (last 7 days)
router.get('/summary', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    const bmi = calculateBMI(user.weightKg, user.heightCm);
    const bmr = calculateBMR({ weightKg: user.weightKg, heightCm: user.heightCm, age: user.age, gender: user.gender });

    // total calories burned overall and last 7 days
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
    let totalCalories = 0;
    let last7DaysCalories = 0;
    user.activities.forEach(a => {
      totalCalories += (a.caloriesBurned || 0);
      if (new Date(a.date) >= sevenDaysAgo) last7DaysCalories += (a.caloriesBurned || 0);
    });

    res.json({
      stats: { bmi, bmr, totalCalories, last7DaysCalories, activityCount: user.activities.length },
      activities: user.activities.slice(-20).reverse() // latest 20
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = router;
