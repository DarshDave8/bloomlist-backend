const express = require('express');
const router = express.Router();
const Item = require('../models/Item');
const Category = require('../models/Category');
const { protect } = require('../middleware/auth');

// GET /api/items/stats/overview
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const totalItems = await Item.countDocuments({ userId: req.user._id });
    const totalCategories = await Category.countDocuments({ userId: req.user._id });

    const categoryCounts = await Item.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);

    res.json({ totalItems, totalCategories, categoryCounts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/items?categoryId=xxx
router.get('/', protect, async (req, res) => {
  try {
    const { categoryId } = req.query;
    const filter = { userId: req.user._id };
    if (categoryId) filter.categoryId = categoryId;

    const items = await Item.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/items/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const item = await Item.findOne({ _id: req.params.id, userId: req.user._id });
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/items
router.post('/', protect, async (req, res) => {
  try {
    const { categoryId, name, dynamicData } = req.body;

    const category = await Category.findOne({ _id: categoryId, userId: req.user._id });
    if (!category) return res.status(404).json({ message: 'Category not found' });

    const item = await Item.create({
      userId: req.user._id,
      categoryId,
      name,
      dynamicData: dynamicData || {},
    });
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/items/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const item = await Item.findOne({ _id: req.params.id, userId: req.user._id });
    if (!item) return res.status(404).json({ message: 'Item not found' });

    const { name, dynamicData } = req.body;
    if (name !== undefined) item.name = name;
    if (dynamicData !== undefined) item.dynamicData = dynamicData;

    await item.save();
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/items/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const item = await Item.findOne({ _id: req.params.id, userId: req.user._id });
    if (!item) return res.status(404).json({ message: 'Item not found' });

    await item.deleteOne();
    res.json({ message: 'Item deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
