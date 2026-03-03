const Category = require('../models/Category');

const defaultCategories = [
  {
    name: 'Books',
    themeColorHex: '#E8507A',
    schemaDefinition: { rating: 'rating', review: 'string', completed: 'boolean', author: 'string' },
  },
  {
    name: 'Anime',
    themeColorHex: '#FF8FA3',
    schemaDefinition: { rating: 'rating', episodes_watched: 'integer', status: 'string', review: 'string' },
  },
  {
    name: 'Manga',
    themeColorHex: '#C03A5E',
    schemaDefinition: { rating: 'rating', chapters_read: 'integer', completed: 'boolean', review: 'string' },
  },
  {
    name: 'Web Series',
    themeColorHex: '#FFB8C9',
    schemaDefinition: { rating: 'rating', seasons_watched: 'integer', status: 'string', platform: 'string' },
  },
  {
    name: 'Movies',
    themeColorHex: '#F3A6B8',
    schemaDefinition: { rating: 'rating', review: 'string', genre: 'string', watched: 'boolean' },
  },
];

const seedDefaultCategories = async (userId) => {
  const categories = defaultCategories.map((cat, index) => ({
    ...cat,
    userId,
    isDefault: true,
    sortOrder: index,
  }));

  await Category.insertMany(categories);
};

module.exports = seedDefaultCategories;
