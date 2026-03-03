const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Item = require('../models/Item');
const { protect } = require('../middleware/auth');

// GET /api/categories
router.get('/', protect, async (req, res) => {
  try {
    const categories = await Category.find({ userId: req.user._id }).sort({ sortOrder: 1, createdAt: 1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/categories/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, userId: req.user._id });
    if (!category) return res.status(404).json({ message: 'Category not found' });
    res.json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/categories
router.post('/', protect, async (req, res) => {
  try {
    const { name, themeColorHex, iconName, schemaDefinition, sortOrder } = req.body;
    const category = await Category.create({
      userId: req.user._id,
      name,
      themeColorHex,
      iconName,
      schemaDefinition,
      sortOrder,
    });
    res.status(201).json(category);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A category with this name already exists' });
    }
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/categories/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, userId: req.user._id });
    if (!category) return res.status(404).json({ message: 'Category not found' });

    const { name, themeColorHex, iconName, schemaDefinition, sortOrder } = req.body;
    if (name !== undefined) category.name = name;
    if (themeColorHex !== undefined) category.themeColorHex = themeColorHex;
    if (iconName !== undefined) category.iconName = iconName;
    if (schemaDefinition !== undefined) category.schemaDefinition = schemaDefinition;
    if (sortOrder !== undefined) category.sortOrder = sortOrder;

    await category.save();
    res.json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/categories/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, userId: req.user._id });
    if (!category) return res.status(404).json({ message: 'Category not found' });

    await Item.deleteMany({ categoryId: req.params.id, userId: req.user._id });
    await category.deleteOne();

    res.json({ message: 'Category and all its items deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
