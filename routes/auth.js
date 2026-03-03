const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const seedDefaultCategories = require('../utils/seedDefaults');
const { protect } = require('../middleware/auth');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const SPECIAL_WELCOME_MESSAGE =
  'Hey Vishwa! 🌸 This app was made just for you as a birthday gift. Every flower, every color, every pixel — crafted with love. Add your favorite anime, books, movies, and everything you love. This is YOUR space. Happy Birthday! 💖';

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email and password' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const isSpecial = email.toLowerCase() === process.env.SPECIAL_EMAIL.toLowerCase();

    const user = await User.create({
      name,
      email,
      password,
      isSpecialUser: isSpecial,
    });

    await seedDefaultCategories(user._id);

    const token = generateToken(user._id);

    const response = {
      token,
      user: { id: user._id, name: user.name, email: user.email, isSpecialUser: user.isSpecialUser },
    };

    if (isSpecial) {
      response.specialWelcome = true;
      response.welcomeMessage = SPECIAL_WELCOME_MESSAGE;
    }

    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);

    const response = {
      token,
      user: { id: user._id, name: user.name, email: user.email, isSpecialUser: user.isSpecialUser },
    };

    if (user.isSpecialUser && !user.welcomeMessageSeen) {
      response.specialWelcome = true;
      response.welcomeMessage = SPECIAL_WELCOME_MESSAGE;
      user.welcomeMessageSeen = true;
      await user.save();
    }

    res.json(response);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    isSpecialUser: req.user.isSpecialUser,
    createdAt: req.user.createdAt,
  });
});

module.exports = router;
