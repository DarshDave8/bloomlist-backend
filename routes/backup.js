const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Item = require('../models/Item');
const { protect } = require('../middleware/auth');

// GET /api/backup/export
router.get('/export', protect, async (req, res) => {
  try {
    const categories = await Category.find({ userId: req.user._id }).lean();
    const items = await Item.find({ userId: req.user._id }).lean();
    res.json({ categories, items, exportedAt: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/backup/import
router.post('/import', protect, async (req, res) => {
  try {
    const { categories, items } = req.body;

    if (!Array.isArray(categories) || !Array.isArray(items)) {
      return res.status(400).json({ message: 'Invalid backup format: must have categories and items arrays' });
    }

    await Category.deleteMany({ userId: req.user._id });
    await Item.deleteMany({ userId: req.user._id });

    const userId = req.user._id;

    const insertedCategories = await Category.insertMany(
      categories.map((c) => ({ ...c, _id: undefined, userId }))
    );

    const categoryIdMap = {};
    categories.forEach((c, i) => {
      if (c._id) categoryIdMap[c._id.toString()] = insertedCategories[i]._id;
    });

    await Item.insertMany(
      items.map((item) => ({
        ...item,
        _id: undefined,
        userId,
        categoryId: categoryIdMap[item.categoryId?.toString()] || item.categoryId,
      }))
    );

    res.json({ message: 'Backup restored successfully', categoriesImported: insertedCategories.length, itemsImported: items.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
