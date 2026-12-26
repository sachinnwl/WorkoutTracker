/**
 * fuel-tracker.js v2.0 — All-in-One Indian Diet, Analytics & Gamification Module
 * Offline-first, zero dependencies, theme-aware with safe dark defaults.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'wt_fuel_tracker_v1';

  var OIL_MODIFIERS = [
    { id: 'none', label: 'No Extra Oil', kcal: 0, fat: 0 },
    { id: 'low', label: 'Low (1/2 tsp)', kcal: 22, fat: 2.5 },
    { id: 'home', label: 'Home (1 tsp)', kcal: 45, fat: 5 },
    { id: 'rest', label: 'Restaurant (1 tbsp)', kcal: 135, fat: 15 },
    { id: 'ghee', label: 'Ghee Tadka (1 tsp)', kcal: 45, fat: 5 }
  ];

  var FOOD_DB = [
    // Maharashtrian Home Staples
    { id: 'chapati', name: 'Wheat Chapati / Phulka', aliases: 'roti poli chapatti', region: 'Maharashtrian', tag: 'Home', unit: 'piece', grams: 35, kcal: 105, p: 3.1, c: 20, f: 1.5, fib: 2.5, oilOpt: true },
    { id: 'ghee_chapati', name: 'Ghee Chapati', aliases: 'tup poli roti', region: 'Maharashtrian', tag: 'Home', unit: 'piece', grams: 38, kcal: 145, p: 3.1, c: 20, f: 6.0, fib: 2.5, oilOpt: false },
    { id: 'jowar_bhakri', name: 'Jowar Bhakri', aliases: 'bhakri jwari millet', region: 'Maharashtrian', tag: 'Home', unit: 'piece', grams: 60, kcal: 145, p: 4.5, c: 30, f: 1.0, fib: 4.2, oilOpt: false },
    { id: 'bajra_bhakri', name: 'Bajra Bhakri', aliases: 'bajri millet', region: 'Maharashtrian', tag: 'Home', unit: 'piece', grams: 60, kcal: 165, p: 5.0, c: 31, f: 2.2, fib: 4.5, oilOpt: false },
    { id: 'ragi_bhakri', name: 'Nachni / Ragi Bhakri', aliases: 'ragi nachni', region: 'Maharashtrian', tag: 'Home', unit: 'piece', grams: 60, kcal: 150, p: 3.8, c: 32, f: 0.9, fib: 5.0, oilOpt: false },
    { id: 'moong_varan', name: 'Moong Dal Varan', aliases: 'varan yellow dal', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 150, kcal: 130, p: 7.5, c: 19, f: 2.5, fib: 4.0, oilOpt: true },
    { id: 'toor_dal', name: 'Toor Dal Tadka', aliases: 'dal fry arhar', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 150, kcal: 155, p: 8.0, c: 21, f: 4.2, fib: 4.5, oilOpt: true },
    { id: 'amti', name: 'Maharashtrian Amti', aliases: 'katachi amti dal', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 150, kcal: 140, p: 7.2, c: 19, f: 3.8, fib: 4.0, oilOpt: true },
    { id: 'masoor_dal', name: 'Masoor Dal', aliases: 'red lentil dal', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 150, kcal: 145, p: 8.5, c: 20, f: 3.0, fib: 4.5, oilOpt: true },
    { id: 'steamed_rice', name: 'Steamed Rice (Bhat)', aliases: 'bhat chawal', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 150, kcal: 195, p: 4.0, c: 43, f: 0.4, fib: 0.6, oilOpt: true },
    { id: 'jeera_rice', name: 'Jeera Rice', aliases: 'cumin rice', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 150, kcal: 230, p: 4.0, c: 42, f: 5.0, fib: 0.8, oilOpt: true },
    { id: 'dal_khichdi', name: 'Moong Dal Khichdi', aliases: 'khichdi khichadi', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 180, kcal: 205, p: 7.5, c: 34, f: 4.0, fib: 3.5, oilOpt: true },
    { id: 'poha', name: 'Kanda Poha', aliases: 'pohe flattened rice', region: 'Maharashtrian', tag: 'Breakfast', unit: 'plate', grams: 160, kcal: 245, p: 5.0, c: 41, f: 6.5, fib: 3.0, oilOpt: true },
    { id: 'dadpe_poha', name: 'Dadpe Poha', aliases: 'raw poha coconut', region: 'Maharashtrian', tag: 'Breakfast', unit: 'plate', grams: 130, kcal: 210, p: 4.0, c: 34, f: 6.5, fib: 2.5, oilOpt: false },
    { id: 'sabudana_khichdi', name: 'Sabudana Khichdi', aliases: 'sago upvas fasting', region: 'Maharashtrian', tag: 'Breakfast', unit: 'plate', grams: 160, kcal: 360, p: 4.5, c: 58, f: 12.0, fib: 1.5, oilOpt: true },
    { id: 'upma', name: 'Rava Upma', aliases: 'upit suji', region: 'Maharashtrian', tag: 'Breakfast', unit: 'plate', grams: 160, kcal: 230, p: 5.5, c: 36, f: 6.8, fib: 2.5, oilOpt: true },
    { id: 'sheera', name: 'Rava Sheera / Halwa', aliases: 'suji halwa prasad', region: 'Maharashtrian', tag: 'Breakfast', unit: 'katori', grams: 120, kcal: 320, p: 4.0, c: 48, f: 12.5, fib: 1.0, oilOpt: false },
    { id: 'thalipeeth', name: 'Thalipeeth', aliases: 'bhajani multigrain', region: 'Maharashtrian', tag: 'Breakfast', unit: 'piece', grams: 90, kcal: 210, p: 6.5, c: 33, f: 5.5, fib: 4.5, oilOpt: true },
    { id: 'pitla', name: 'Pitla / Besan', aliases: 'pithla zunka', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 140, kcal: 165, p: 8.5, c: 20, f: 5.5, fib: 3.5, oilOpt: true },
    { id: 'zunka', name: 'Zunka (Dry Besan)', aliases: 'jhunka', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 120, kcal: 185, p: 9.5, c: 22, f: 6.5, fib: 4.0, oilOpt: true },
    { id: 'usal_sprouts', name: 'Matki / Sprouts Usal', aliases: 'matki bhaji sprouts', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 150, kcal: 145, p: 9.5, c: 20, f: 3.0, fib: 6.5, oilOpt: true },
    { id: 'bharli_vangi', name: 'Bharli Vangi (Brinjal)', aliases: 'baingan eggplant', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 150, kcal: 180, p: 4.5, c: 16, f: 11.0, fib: 4.5, oilOpt: true },
    { id: 'mix_sabzi', name: 'Dry Mix Veg Sabzi', aliases: 'bhaji subzi', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 140, kcal: 120, p: 3.5, c: 14, f: 5.5, fib: 4.5, oilOpt: true },
    { id: 'bhindi_masala', name: 'Bhindi Bhaji (Okra)', aliases: 'bhendi ladyfinger', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 130, kcal: 115, p: 2.8, c: 12, f: 6.0, fib: 4.0, oilOpt: true },
    { id: 'leafy_bhaji', name: 'Methi / Palak Bhaji', aliases: 'greens spinach fenugreek', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 130, kcal: 95, p: 4.0, c: 8, f: 5.0, fib: 4.5, oilOpt: true },
    { id: 'batata_bhaji', name: 'Batata Bhaji (Potato)', aliases: 'aloo sabzi', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 140, kcal: 165, p: 3.0, c: 26, f: 5.5, fib: 3.0, oilOpt: true },
    { id: 'shev_bhaji', name: 'Shev Bhaji', aliases: 'kolhapuri khandeshi', region: 'Maharashtrian', tag: 'Street', unit: 'katori', grams: 160, kcal: 290, p: 6.5, c: 24, f: 19.0, fib: 3.5, oilOpt: true },
    { id: 'curd', name: 'Plain Curd (Dahi)', aliases: 'dahi yogurt', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 120, kcal: 75, p: 4.2, c: 5.6, f: 3.8, fib: 0, oilOpt: false },
    { id: 'buttermilk', name: 'Masala Taak / Buttermilk', aliases: 'chaas taak', region: 'Maharashtrian', tag: 'Home', unit: 'glass', grams: 250, kcal: 45, p: 2.5, c: 4.0, f: 2.0, fib: 0, oilOpt: false },
    { id: 'solkadhi', name: 'Solkadhi', aliases: 'kokum coconut drink', region: 'Maharashtrian', tag: 'Home', unit: 'glass', grams: 200, kcal: 95, p: 1.0, c: 6.0, f: 7.5, fib: 0.5, oilOpt: false },
    { id: 'salad', name: 'Koshimbir / Cucumber Salad', aliases: 'salad kanda kakdi', region: 'Maharashtrian', tag: 'Home', unit: 'katori', grams: 120, kcal: 40, p: 1.8, c: 7.0, f: 0.5, fib: 2.5, oilOpt: false },

    // North & East Indian
    { id: 'rajma', name: 'Rajma Masala', aliases: 'kidney beans curry', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 160, kcal: 195, p: 9.0, c: 27, f: 5.5, fib: 6.5, oilOpt: true },
    { id: 'chole', name: 'Chole / Chana Masala', aliases: 'chickpeas', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 160, kcal: 215, p: 9.5, c: 29, f: 6.5, fib: 6.5, oilOpt: true },
    { id: 'dal_makhani', name: 'Dal Makhani', aliases: 'black dal butter', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 160, kcal: 275, p: 8.5, c: 26, f: 15.0, fib: 5.0, oilOpt: true },
    { id: 'aloo_gobi', name: 'Aloo Gobi', aliases: 'cauliflower potato', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 140, kcal: 145, p: 3.2, c: 19, f: 6.2, fib: 3.8, oilOpt: true },
    { id: 'palak_paneer', name: 'Palak Paneer', aliases: 'spinach cottage cheese', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 160, kcal: 260, p: 14.0, c: 10, f: 18.0, fib: 3.5, oilOpt: true },
    { id: 'paneer_bhurji', name: 'Paneer Bhurji', aliases: 'scrambled paneer', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 140, kcal: 285, p: 18.0, c: 7, f: 20.5, fib: 1.5, oilOpt: true },
    { id: 'aloo_paratha', name: 'Aloo Paratha (with light oil)', aliases: 'stuffed paratha', region: 'Pan-Indian', tag: 'Breakfast', unit: 'piece', grams: 120, kcal: 290, p: 6.5, c: 42, f: 10.5, fib: 3.8, oilOpt: true },
    { id: 'methi_thepla', name: 'Methi Thepla', aliases: 'gujarati thepla', region: 'Pan-Indian', tag: 'Breakfast', unit: 'piece', grams: 50, kcal: 135, p: 3.8, c: 19, f: 4.8, fib: 2.8, oilOpt: true },
    { id: 'tandoori_roti', name: 'Tandoori Roti', aliases: 'wheat roti', region: 'Pan-Indian', tag: 'Home', unit: 'piece', grams: 50, kcal: 135, p: 4.0, c: 27, f: 1.0, fib: 3.0, oilOpt: false },
    { id: 'butter_naan', name: 'Butter Naan', aliases: 'naan bread', region: 'Pan-Indian', tag: 'Street', unit: 'piece', grams: 90, kcal: 295, p: 7.5, c: 45, f: 9.0, fib: 2.0, oilOpt: false },
    { id: 'veg_pulao', name: 'Veg Pulao', aliases: 'pulav rice', region: 'Pan-Indian', tag: 'Home', unit: 'katori', grams: 170, kcal: 245, p: 5.0, c: 42, f: 6.2, fib: 2.5, oilOpt: true },
    { id: 'veg_biryani', name: 'Veg Biryani', aliases: 'biriyani', region: 'Pan-Indian', tag: 'Street', unit: 'plate', grams: 280, kcal: 420, p: 9.5, c: 64, f: 14.0, fib: 4.5, oilOpt: true },

    // South Indian
    { id: 'idli', name: 'Idli (Steamed)', aliases: 'idli', region: 'South Indian', tag: 'Breakfast', unit: 'piece', grams: 40, kcal: 58, p: 2.0, c: 12, f: 0.4, fib: 0.8, oilOpt: false },
    { id: 'rava_idli', name: 'Rava Idli', aliases: 'suji idli', region: 'South Indian', tag: 'Breakfast', unit: 'piece', grams: 50, kcal: 88, p: 2.6, c: 14, f: 2.5, fib: 1.0, oilOpt: false },
    { id: 'plain_dosa', name: 'Plain Dosa', aliases: 'dosa', region: 'South Indian', tag: 'Breakfast', unit: 'piece', grams: 100, kcal: 165, p: 4.0, c: 28, f: 4.0, fib: 1.8, oilOpt: true },
    { id: 'masala_dosa', name: 'Masala Dosa', aliases: 'dosa potato', region: 'South Indian', tag: 'Breakfast', unit: 'piece', grams: 180, kcal: 315, p: 6.5, c: 48, f: 10.5, fib: 3.5, oilOpt: true },
    { id: 'uttapam', name: 'Onion Tomato Uttapam', aliases: 'uthappam', region: 'South Indian', tag: 'Breakfast', unit: 'piece', grams: 140, kcal: 215, p: 5.5, c: 34, f: 6.0, fib: 2.8, oilOpt: true },
    { id: 'medu_vada', name: 'Medu Vada', aliases: 'vada urad', region: 'South Indian', tag: 'Street', unit: 'piece', grams: 65, kcal: 195, p: 5.0, c: 18, f: 11.5, fib: 2.2, oilOpt: false },
    { id: 'sambar', name: 'Sambar', aliases: 'sambhar', region: 'South Indian', tag: 'Home', unit: 'katori', grams: 150, kcal: 95, p: 4.5, c: 14, f: 2.5, fib: 3.5, oilOpt: false },
    { id: 'coconut_chutney', name: 'Coconut Chutney', aliases: 'nariyal chutney', region: 'South Indian', tag: 'Home', unit: 'tbsp', grams: 25, kcal: 55, p: 0.9, c: 2.5, f: 4.8, fib: 1.2, oilOpt: false },
    { id: 'curd_rice', name: 'Curd Rice (Thayir Sadam)', aliases: 'dahi bhat', region: 'South Indian', tag: 'Home', unit: 'katori', grams: 180, kcal: 210, p: 6.0, c: 32, f: 6.0, fib: 0.8, oilOpt: true },

    // Fitness & High-Protein Staples
    { id: 'overnight_oats', name: 'Overnight Oats (Milk + Seeds)', aliases: 'oats chia pb', region: 'Fitness', tag: 'Breakfast', unit: 'bowl', grams: 250, kcal: 310, p: 14.0, c: 45, f: 7.5, fib: 6.5, oilOpt: false },
    { id: 'rolled_oats', name: 'Cooked Rolled Oats (Water)', aliases: 'plain oats', region: 'Fitness', tag: 'Breakfast', unit: 'bowl', grams: 220, kcal: 165, p: 6.0, c: 29, f: 3.0, fib: 4.5, oilOpt: false },
    { id: 'soya_chunks', name: 'Soya Chunks (50g dry cooked)', aliases: 'soya badi air fryer', region: 'Fitness', tag: 'Home', unit: 'katori', grams: 140, kcal: 175, p: 26.0, c: 16, f: 0.5, fib: 6.5, oilOpt: true },
    { id: 'superyou_protein', name: 'SuperYou Yeast Protein', aliases: 'protein shake', region: 'Fitness', tag: 'Supplement', unit: 'scoop', grams: 33, kcal: 125, p: 24.0, c: 3.5, f: 1.5, fib: 0.5, oilOpt: false },
    { id: 'plant_protein', name: 'GNC Plant Protein', aliases: 'protein shake vegan', region: 'Fitness', tag: 'Supplement', unit: 'scoop', grams: 35, kcal: 130, p: 24.0, c: 4.0, f: 1.8, fib: 1.0, oilOpt: false },
    { id: 'whey_protein', name: 'Whey Protein (1 scoop)', aliases: 'protein shake isolate', region: 'Fitness', tag: 'Supplement', unit: 'scoop', grams: 32, kcal: 120, p: 24.0, c: 3.0, f: 1.5, fib: 0, oilOpt: false },
    { id: 'boiled_egg', name: 'Boiled Egg (Whole)', aliases: 'anda eggs', region: 'Fitness', tag: 'Eggetarian', unit: 'piece', grams: 50, kcal: 78, p: 6.3, c: 0.6, f: 5.3, fib: 0, oilOpt: false },
    { id: 'egg_white', name: 'Egg White (Boiled)', aliases: 'anda white', region: 'Fitness', tag: 'Eggetarian', unit: 'piece', grams: 33, kcal: 17, p: 3.6, c: 0.2, f: 0.1, fib: 0, oilOpt: false },
    { id: 'egg_bhurji', name: 'Egg Bhurji (2 Eggs)', aliases: 'anda bhurji', region: 'Fitness', tag: 'Eggetarian', unit: 'plate', grams: 120, kcal: 225, p: 13.0, c: 3.0, f: 17.5, fib: 1.0, oilOpt: true },
    { id: 'chicken_breast', name: 'Grilled Chicken Breast', aliases: 'chicken lean', region: 'Fitness', tag: 'Non-Veg', unit: 'serving', grams: 100, kcal: 165, p: 31.0, c: 0, f: 3.6, fib: 0, oilOpt: true },
    { id: 'roasted_chana', name: 'Roasted Chana', aliases: 'futana bhuna chana', region: 'Maharashtrian', tag: 'Snack', unit: 'katori', grams: 40, kcal: 145, p: 8.5, c: 23, f: 2.0, fib: 5.0, oilOpt: false },
    { id: 'makhana', name: 'Roasted Makhana', aliases: 'fox nuts', region: 'Fitness', tag: 'Snack', unit: 'cup', grams: 30, kcal: 105, p: 2.9, c: 22, f: 0.3, fib: 2.0, oilOpt: true },
    { id: 'sprouts_chaat', name: 'Moong Sprouts Chaat', aliases: 'matki sprouts salad', region: 'Fitness', tag: 'Snack', unit: 'bowl', grams: 140, kcal: 115, p: 8.0, c: 19, f: 0.8, fib: 5.5, oilOpt: false },
    { id: 'peanut_butter', name: 'Peanut Butter (1 tbsp)', aliases: 'pb', region: 'Fitness', tag: 'Snack', unit: 'tbsp', grams: 16, kcal: 95, p: 4.0, c: 3.5, f: 8.0, fib: 1.2, oilOpt: false },
    { id: 'soaked_almonds', name: 'Soaked Almonds (5 pcs)', aliases: 'badam', region: 'Fitness', tag: 'Morning', unit: 'serving', grams: 7, kcal: 42, p: 1.5, c: 1.5, f: 3.6, fib: 0.9, oilOpt: false },
    { id: 'banana', name: 'Banana (Medium)', aliases: 'kela kele', region: 'Fitness', tag: 'Fruit', unit: 'piece', grams: 118, kcal: 105, p: 1.3, c: 27, f: 0.4, fib: 3.1, oilOpt: false },
    { id: 'apple', name: 'Apple (Medium)', aliases: 'seb safarchand', region: 'Fitness', tag: 'Fruit', unit: 'piece', grams: 150, kcal: 78, p: 0.4, c: 21, f: 0.2, fib: 3.6, oilOpt: false },
    { id: 'black_coffee', name: 'Black Coffee (No Sugar)', aliases: 'coffee preworkout', region: 'Fitness', tag: 'Morning', unit: 'cup', grams: 200, kcal: 5, p: 0.2, c: 0.8, f: 0, fib: 0, oilOpt: false },

    // Street Food & Snacks
    { id: 'vada_pav', name: 'Vada Pav', aliases: 'batata vada pav', region: 'Maharashtrian', tag: 'Street', unit: 'piece', grams: 110, kcal: 295, p: 6.5, c: 39, f: 12.5, fib: 2.8, oilOpt: true },
    { id: 'misal_pav', name: 'Misal Pav (1 plate + 2 pav)', aliases: 'misal rassa', region: 'Maharashtrian', tag: 'Street', unit: 'plate', grams: 320, kcal: 460, p: 13.0, c: 58, f: 19.0, fib: 7.0, oilOpt: true },
    { id: 'extra_pav', name: 'Ladi Pav (1 pc)', aliases: 'pav bread bun', region: 'Maharashtrian', tag: 'Street', unit: 'piece', grams: 40, kcal: 115, p: 3.2, c: 22, f: 1.5, fib: 1.0, oilOpt: true },
    { id: 'pav_bhaji', name: 'Pav Bhaji (2 pav + butter)', aliases: 'bhaji pav', region: 'Maharashtrian', tag: 'Street', unit: 'plate', grams: 300, kcal: 520, p: 11.0, c: 62, f: 24.5, fib: 6.0, oilOpt: true },
    { id: 'dabeli', name: 'Kutchi Dabeli', aliases: 'dabeli', region: 'Pan-Indian', tag: 'Street', unit: 'piece', grams: 115, kcal: 275, p: 5.5, c: 40, f: 10.5, fib: 2.5, oilOpt: false },
    { id: 'samosa', name: 'Punjabi Samosa', aliases: 'samosa', region: 'Pan-Indian', tag: 'Street', unit: 'piece', grams: 90, kcal: 260, p: 4.5, c: 29, f: 14.0, fib: 2.0, oilOpt: false },
    { id: 'kanda_bhaji', name: 'Kanda Bhaji / Pakoda', aliases: 'onion pakoda bhajiya', region: 'Maharashtrian', tag: 'Street', unit: 'plate', grams: 100, kcal: 305, p: 5.5, c: 28, f: 19.0, fib: 3.0, oilOpt: false },
    { id: 'moong_bhaji', name: 'Moong Bhaji (6 pcs)', aliases: 'moong dal pakoda', region: 'Maharashtrian', tag: 'Street', unit: 'plate', grams: 100, kcal: 280, p: 8.5, c: 26, f: 16.0, fib: 3.5, oilOpt: false },
    { id: 'pani_puri', name: 'Pani Puri (6 pcs)', aliases: 'golgappa puchka', region: 'Pan-Indian', tag: 'Street', unit: 'plate', grams: 120, kcal: 185, p: 3.5, c: 34, f: 3.8, fib: 2.5, oilOpt: false },
    { id: 'sev_puri', name: 'Sev Puri (6 pcs)', aliases: 'chaat', region: 'Maharashtrian', tag: 'Street', unit: 'plate', grams: 140, kcal: 290, p: 5.5, c: 38, f: 13.0, fib: 3.5, oilOpt: false },
    { id: 'bhel_puri', name: 'Bhel Puri', aliases: 'bhel dry', region: 'Maharashtrian', tag: 'Street', unit: 'plate', grams: 120, kcal: 220, p: 4.5, c: 36, f: 6.5, fib: 3.0, oilOpt: false },
    { id: 'dhokla', name: 'Khaman Dhokla (3 pcs)', aliases: 'gujarati dhokla', region: 'Pan-Indian', tag: 'Snack', unit: 'plate', grams: 100, kcal: 160, p: 6.0, c: 25, f: 4.0, fib: 2.2, oilOpt: false },
    { id: 'veg_momos', name: 'Veg Momos (6 pcs Steamed)', aliases: 'dumplings', region: 'Pan-Indian', tag: 'Street', unit: 'plate', grams: 150, kcal: 245, p: 6.5, c: 42, f: 5.5, fib: 2.5, oilOpt: false },
    { id: 'veg_puff', name: 'Bakery Veg Puff / Patties', aliases: 'patties', region: 'Pan-Indian', tag: 'Street', unit: 'piece', grams: 85, kcal: 285, p: 4.5, c: 27, f: 17.5, fib: 1.5, oilOpt: false },
    { id: 'cutting_chai', name: 'Cutting Chai (with sugar)', aliases: 'tea chaha', region: 'Maharashtrian', tag: 'Street', unit: 'cup', grams: 90, kcal: 65, p: 1.5, c: 10, f: 2.0, fib: 0, oilOpt: false },
    { id: 'sweet_lassi', name: 'Sweet Lassi (1 glass)', aliases: 'lassi dahi', region: 'Pan-Indian', tag: 'Street', unit: 'glass', grams: 250, kcal: 230, p: 7.0, c: 36, f: 6.5, fib: 0, oilOpt: false },
    { id: 'pizza_slice', name: 'Veg Pizza (1 Regular Slice)', aliases: 'dominos pizza hut', region: 'Pan-Indian', tag: 'Street', unit: 'piece', grams: 95, kcal: 245, p: 9.0, c: 31, f: 9.5, fib: 1.8, oilOpt: false },

    // 1-Tap Thali Combos
    { id: 'maha_thali', name: 'Maharashtrian Home Thali', aliases: '2 chapati varan bhat sabzi dahi', region: 'Maharashtrian', tag: 'Thali', unit: 'plate', grams: 590, kcal: 655, p: 22.0, c: 96, f: 18.0, fib: 13.5, oilOpt: true },
    { id: 'high_pro_thali', name: 'High-Protein Fitness Thali', aliases: '2 chapati soya dal salad taak', region: 'Fitness', tag: 'Thali', unit: 'plate', grams: 690, kcal: 595, p: 44.0, c: 76, f: 10.5, fib: 18.0, oilOpt: true },
    { id: 'north_thali', name: 'North Indian Home Thali', aliases: '2 roti dal sabzi rice raita', region: 'Pan-Indian', tag: 'Thali', unit: 'plate', grams: 580, kcal: 690, p: 23.0, c: 94, f: 23.0, fib: 12.0, oilOpt: true },
    { id: 'south_thali', name: 'South Indian Meals Thali', aliases: 'sambar rice poriyal curd rice', region: 'South Indian', tag: 'Thali', unit: 'plate', grams: 520, kcal: 600, p: 16.0, c: 98, f: 16.0, fib: 10.0, oilOpt: true }
  ];

  var DEFAULT_FAVORITES = ['overnight_oats', 'soya_chunks', 'superyou_protein', 'chapati', 'moong_varan', 'boiled_egg'];

  var MEAL_SLOTS = [
    { id: 'morning', label: 'Early Morning', hint: 'Chai, almonds, pre-workout' },
    { id: 'breakfast', label: 'Breakfast', hint: 'Oats, poha, idli, upma' },
    { id: 'lunch', label: 'Lunch', hint: 'Chapati, dal, sabzi, rice, curd' },
    { id: 'snack', label: 'Evening Snack', hint: 'Chana, makhana, vada pav, misal' },
    { id: 'dinner', label: 'Dinner', hint: 'Light meal, eggs, protein shake' }
  ];

  function dateKeyFromDate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayKey() { return dateKeyFromDate(new Date()); }

  function calcTargets(prof) {
    var h = Number(prof.heightCm) || 171;
    var w = Number(prof.weightKg) || 78;
    var age = Number(prof.age) || 34;
    var gender = prof.gender === 'female' ? 'female' : 'male';
    var act = Number(prof.activity) || 1.55; // moderate gym 6x/wk
    var bmr = (10 * w) + (6.25 * h) - (5 * age) + (gender === 'female' ? -161 : 5);
    var tdee = Math.round(bmr * act);
    var goal = prof.goal || 'recomp';
    var kcal = goal === 'loss' ? Math.max(1400, tdee - 450) : goal === 'gain' ? tdee + 300 : tdee - 250;
    var protein = Math.round(w * (goal === 'loss' ? 2.0 : 1.9));
    var fat = Math.round((kcal * 0.26) / 9);
    var carbs = Math.max(80, Math.round((kcal - protein * 4 - fat * 9) / 4));
    var fiber = Math.max(25, Math.round((kcal / 1000) * 14));
    return { kcal: Math.round(kcal), protein: protein, carbs: carbs, fat: fat, fiber: fiber };
  }

  function defaultState() {
    var p = { heightCm: 171, weightKg: 78, age: 34, gender: 'male', activity: 1.55, goal: 'recomp', kcal: 2100, protein: 155, carbs: 210, fat: 60, fiber: 32 };
    return {
      profile: p,
      xp: 0, level: 1, streak: 0, lastLogDate: null,
      favorites: DEFAULT_FAVORITES.slice(),
      customFoods: [],
      logs: {}
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed, {
        profile: Object.assign(defaultState().profile, parsed.profile || {}),
        customFoods: Array.isArray(parsed.customFoods) ? parsed.customFoods : []
      });
    } catch (e) { return defaultState(); }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function allFoods() { return state.customFoods.concat(FOOD_DB); }

  function getBMI(p) {
    var h = (Number(p.heightCm) || 171) / 100;
    var v = (Number(p.weightKg) || 78) / (h * h);
    if (v < 18.5) return { value: v.toFixed(1), status: 'Underweight', tone: 'watch', focus: 'Calorie-dense whole foods, protein, nuts, dal-rice', avoid: 'Skipping meals' };
    if (v >= 25) return { value: v.toFixed(1), status: 'High BMI', tone: 'over', focus: 'High protein & fiber (soya, sprouts, oats, buttermilk)', avoid: 'Fried snacks (vada pav/samosa), extra oil, sugary chai' };
    if (v >= 23) return { value: v.toFixed(1), status: 'Slightly Elevated', tone: 'watch', focus: 'Protein (soya, dal, eggs), sprouts, salads, oats', avoid: 'Deep-fried street snacks, heavy oil/ghee tadka, extra pav' };
    return { value: v.toFixed(1), status: 'Ideal', tone: 'good', focus: 'Lean protein, high fiber, steady hydration', avoid: 'Excess sugary drinks' };
  }

  function evalBadge(entry, prof) {
    var ratio = entry.p > 0 ? entry.kcal / entry.p : 999;
    if (entry.tag === 'Street' && (entry.f >= 12 || entry.kcal >= 260)) return { tone: 'over', label: 'Over Limit' };
    if (entry.f / Math.max(prof.fat, 1) > 0.28 || entry.kcal / Math.max(prof.kcal, 1) > 0.34) return { tone: 'over', label: 'High Load' };
    if (ratio <= 14 || entry.fib >= 4 || entry.p >= 12) return { tone: 'good', label: 'Good Fit' };
    return { tone: 'watch', label: 'Watch Portion' };
  }

  function dayTotals(dateKey) {
    var day = state.logs[dateKey];
    var t = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, count: 0, overItems: [] };
    if (!day) return t;
    Object.keys(day).forEach(function (slot) {
      (day[slot] || []).forEach(function (e) {
        t.kcal += e.kcal; t.p += e.p; t.c += e.c; t.f += e.f; t.fib += e.fib; t.count += 1;
        if (evalBadge(e, state.profile).tone === 'over') t.overItems.push(e.name);
      });
    });
    return t;
  }

  var state = loadState(), hooks = {}, rootEl = null;
  var activeView = 'today'; // 'today' | 'week' | 'month'
  var activeSlot = 'breakfast', activeFilter = 'All', searchQuery = '';
  var selectedFood = null, selectedQty = 1, selectedOil = 'none', toastTimer = null;
  var drawerMode = 'search'; // 'search' | 'custom' | 'goals'

  function awardXP(amount, reason) {
    var today = todayKey();
    state.xp += amount;
    if (state.lastLogDate !== today) {
      var y = new Date(); y.setDate(y.getDate() - 1);
      var yKey = dateKeyFromDate(y);
      state.streak = state.lastLogDate === yKey ? state.streak + 1 : 1;
      state.lastLogDate = today;
    }
    var need = 150 + state.level * 75;
    while (state.xp >= need) { state.xp -= need; state.level += 1; need = 150 + state.level * 75; }
    saveState();
    showToast('+' + amount + ' XP • ' + reason);
    if (typeof hooks.onXP === 'function') {
      try { hooks.onXP({ amount: amount, reason: reason, totalXP: state.xp, level: state.level, streak: state.streak }); } catch (e) {}
    }
  }

  function injectStyles() {
    if (document.getElementById('ft-styles')) return;
    var s = document.createElement('style'); s.id = 'ft-styles';
    s.textContent = [
      '.ft-wrap{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--text,#e5e7eb);max-width:560px;margin:0 auto;padding:6px 4px 88px}',
      '.ft-card{background:var(--card,#111827);border:1px solid var(--border,#1f2937);border-radius:16px;padding:14px;margin-bottom:12px}',
      '.ft-subnav{display:flex;gap:6px;background:var(--bg2,#0f172a);border:1px solid var(--border,#1f2937);border-radius:12px;padding:4px;margin-bottom:12px}',
      '.ft-subbtn{flex:1;padding:7px 8px;border:none;border-radius:9px;background:transparent;color:var(--muted,#9ca3af);font-size:12px;font-weight:700;cursor:pointer}',
      '.ft-subbtn.active{background:var(--green,#10b981);color:var(--btn-ink,#052e16)}',
      '.ft-toprow{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;gap:8px}',
      '.ft-pill-lvl{color:var(--green,#10b981);font-weight:800}',
      '.ft-ring-row{display:flex;align-items:center;gap:14px}',
      '.ft-ring{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;flex-shrink:0}',
      '.ft-ring-inner{width:76px;height:76px;border-radius:50%;background:var(--card,#111827);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}',
      '.ft-ring-num{font-size:18px;font-weight:800;line-height:1.05}',
      '.ft-ring-sub{font-size:10px;color:var(--muted,#9ca3af)}',
      '.ft-macros{flex:1;display:grid;gap:7px}',
      '.ft-macro-line{display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px}',
      '.ft-bar{height:6px;background:var(--bg2,#1f2937);border-radius:999px;overflow:hidden}',
      '.ft-bar>i{display:block;height:100%;border-radius:999px}',
      '.ft-bmi-chip{margin-top:12px;padding:8px 10px;border-radius:10px;font-size:11px;line-height:1.45;background:var(--bg2,#0f172a);border-left:3px solid #10b981}',
      '.ft-bmi-chip.watch{border-left-color:#f59e0b}.ft-bmi-chip.over{border-left-color:#ef4444}',
      '.ft-favs{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}',
      '.ft-fav-btn{flex:0 0 auto;background:var(--bg2,#1e293b);color:var(--text,#f8fafc);border:1px solid var(--border,#334155);border-radius:999px;padding:7px 12px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}',
      '.ft-slot{border:1px solid var(--border,#1f2937);border-radius:14px;background:var(--card,#111827);margin-bottom:10px;overflow:hidden}',
      '.ft-slot-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;cursor:pointer}',
      '.ft-slot-title{font-size:14px;font-weight:700}.ft-slot-hint{font-size:11px;color:var(--muted,#9ca3af)}',
      '.ft-slot-right{display:flex;align-items:center;gap:10px}.ft-slot-kcal{font-size:13px;font-weight:700;color:var(--green,#10b981)}',
      '.ft-add-btn{width:30px;height:30px;border-radius:50%;border:none;background:var(--green,#10b981);color:var(--btn-ink,#052e16);font-size:20px;font-weight:700;cursor:pointer;line-height:1}',
      '.ft-slot-body{border-top:1px solid var(--border,#1f2937);padding:8px 12px;display:none}.ft-slot.open .ft-slot-body{display:block}',
      '.ft-entry{display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:12px;gap:8px}.ft-entry:last-child{border-bottom:none}',
      '.ft-badge{display:inline-block;font-size:10px;padding:2px 6px;border-radius:999px;font-weight:700;margin-left:5px}',
      '.ft-badge.good{background:rgba(16,185,129,.18);color:#34d399}.ft-badge.watch{background:rgba(245,158,11,.18);color:#fbbf24}.ft-badge.over{background:rgba(239,68,68,.2);color:#f87171}',
      '.ft-del{background:transparent;border:none;color:var(--muted,#9ca3af);font-size:18px;cursor:pointer;padding:2px 6px}',
      '.ft-kpi-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px}',
      '.ft-kpi{background:var(--card,#111827);border:1px solid var(--border,#1f2937);border-radius:12px;padding:10px 12px}',
      '.ft-kpi small{display:block;font-size:10.5px;color:var(--muted,#9ca3af);font-weight:600}.ft-kpi strong{font-size:18px;font-weight:800}',
      '.ft-wbar-row{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:11.5px}',
      '.ft-wbar-lbl{width:54px;font-weight:700;flex-shrink:0}.ft-wbar-track{flex:1;height:12px;background:var(--bg2,#1f2937);border-radius:999px;overflow:hidden}',
      '.ft-wbar-fill{height:100%;border-radius:999px}.ft-wbar-val{width:84px;text-align:right;font-size:10.5px;color:var(--muted,#9ca3af);flex-shrink:0}',
      '.ft-overlay{position:fixed;inset:0;background:rgba(2,6,23,.76);z-index:9998;display:none;align-items:flex-end;justify-content:center}.ft-overlay.open{display:flex}',
      '.ft-drawer{width:100%;max-width:560px;max-height:84vh;background:var(--bg,#0b1020);border-top-left-radius:20px;border-top-right-radius:20px;border:1px solid var(--border,#1e293b);padding:14px 14px 28px;overflow-y:auto}',
      '.ft-search,.ft-in{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid var(--border,#334155);background:var(--card,#111827);color:var(--text,#f8fafc);font-size:13.5px;margin-bottom:8px}',
      '.ft-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}',
      '.ft-chip{padding:5px 10px;border-radius:999px;font-size:11px;border:1px solid var(--border,#334155);background:var(--card,#111827);color:var(--text,#cbd5e1);cursor:pointer;font-weight:600}',
      '.ft-chip.active{background:var(--green,#10b981);color:var(--btn-ink,#052e16);border-color:var(--green,#10b981)}',
      '.ft-food-row{display:flex;justify-content:space-between;align-items:center;padding:10px;border:1px solid var(--border,#1f2937);border-radius:10px;margin-bottom:7px;cursor:pointer;background:var(--card,#111827)}',
      '.ft-save-btn{width:100%;padding:12px;border-radius:12px;border:none;background:var(--green,#10b981);color:var(--btn-ink,#052e16);font-size:14px;font-weight:800;cursor:pointer;margin-top:10px}',
      '.ft-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '.ft-toast{position:fixed;bottom:84px;left:50%;transform:translateX(-50%);background:#064e3b;color:#d1fae5;border:1px solid #10b981;padding:8px 16px;border-radius:999px;font-size:12px;font-weight:700;z-index:9999;opacity:0;pointer-events:none;transition:opacity .2s}.ft-toast.show{opacity:1}'
    ].join('');
    document.head.appendChild(s);
  }

  function ensureDayLog(k) {
    if (!state.logs[k]) state.logs[k] = { morning: [], breakfast: [], lunch: [], snack: [], dinner: [] };
    return state.logs[k];
  }

  function showToast(msg) {
    var t = document.getElementById('ft-toast');
    if (!t) { t = document.createElement('div'); t.id = 'ft-toast'; t.className = 'ft-toast'; (document.getElementById('wtAppRoot') || document.body).appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function addEntry(slotId, food, qty, oilId) {
    var oil = OIL_MODIFIERS.find(function (o) { return o.id === oilId; }) || OIL_MODIFIERS[0];
    var day = ensureDayLog(todayKey());
    day[slotId].push({
      uid: Date.now() + Math.random().toString(36).slice(2, 6),
      foodId: food.id, name: food.name, tag: food.tag,
      qty: qty, unit: food.unit, grams: Math.round(food.grams * qty),
      oilLabel: oil.id === 'none' ? '' : oil.label,
      kcal: Math.round(food.kcal * qty + oil.kcal),
      p: +(food.p * qty).toFixed(1), c: +(food.c * qty).toFixed(1),
      f: +(food.f * qty + oil.fat).toFixed(1), fib: +(food.fib * qty).toFixed(1)
    });
    saveState();
    var totalItems = Object.keys(day).reduce(function (s, k) { return s + day[k].length; }, 0);
    awardXP(totalItems <= 4 ? (food.tag === 'Thali' ? 35 : 25) : 10, 'Logged ' + food.name);
    render();
  }

  function removeEntry(slotId, uid) {
    var day = ensureDayLog(todayKey());
    day[slotId] = day[slotId].filter(function (e) { return e.uid !== uid; });
    saveState(); render();
  }

  function openDrawer(slotId, mode) {
    activeSlot = slotId || activeSlot;
    drawerMode = mode || 'search';
    selectedFood = null; selectedQty = 1; selectedOil = 'none';
    renderDrawer();
    document.getElementById('ft-overlay').classList.add('open');
  }
  function closeDrawer() { var o = document.getElementById('ft-overlay'); if (o) o.classList.remove('open'); }

  function renderDrawer() {
    var ov = document.getElementById('ft-overlay');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'ft-overlay'; ov.className = 'ft-overlay';
      ov.onclick = function (e) { if (e.target === ov) closeDrawer(); };
      (document.getElementById('wtAppRoot') || document.body).appendChild(ov);
    }

    if (drawerMode === 'goals') {
      var p = state.profile;
      ov.innerHTML = '<div class="ft-drawer">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><strong style="font-size:15px;">Goals &amp; BMI Target Calculator</strong><button class="ft-del" id="ft-close">&times;</button></div>' +
        '<div class="ft-grid2">' +
        '<div><label style="font-size:11px;color:var(--muted);">Height (cm)</label><input class="ft-in" id="fg-h" type="number" value="' + p.heightCm + '"></div>' +
        '<div><label style="font-size:11px;color:var(--muted);">Weight (kg)</label><input class="ft-in" id="fg-w" type="number" step="0.5" value="' + p.weightKg + '"></div>' +
        '<div><label style="font-size:11px;color:var(--muted);">Age</label><input class="ft-in" id="fg-a" type="number" value="' + (p.age || 34) + '"></div>' +
        '<div><label style="font-size:11px;color:var(--muted);">Goal</label><select class="ft-in" id="fg-g"><option value="loss"' + (p.goal === 'loss' ? ' selected' : '') + '>Fat Loss</option><option value="recomp"' + (p.goal === 'recomp' ? ' selected' : '') + '>Recomp / Cut</option><option value="gain"' + (p.goal === 'gain' ? ' selected' : '') + '>Lean Bulk</option></select></div>' +
        '</div>' +
        '<label style="font-size:11px;color:var(--muted);">Activity Level</label>' +
        '<select class="ft-in" id="fg-act"><option value="1.2"' + (p.activity == 1.2 ? ' selected' : '') + '>Sedentary</option><option value="1.375"' + (p.activity == 1.375 ? ' selected' : '') + '>Light (1-3 days/wk)</option><option value="1.55"' + (!p.activity || p.activity == 1.55 ? ' selected' : '') + '>Moderate / Gym 5-6x</option><option value="1.725"' + (p.activity == 1.725 ? ' selected' : '') + '>Very Active</option></select>' +
        '<button class="ft-save-btn" id="fg-save">Auto-Calculate &amp; Save Targets</button>' +
      '</div>';
      ov.querySelector('#ft-close').onclick = closeDrawer;
      ov.querySelector('#fg-save').onclick = function () {
        var np = {
          heightCm: +ov.querySelector('#fg-h').value || 171,
          weightKg: +ov.querySelector('#fg-w').value || 78,
          age: +ov.querySelector('#fg-a').value || 34,
          goal: ov.querySelector('#fg-g').value,
          activity: +ov.querySelector('#fg-act').value || 1.55
        };
        var t = calcTargets(np);
        state.profile = Object.assign(state.profile, np, t);
        saveState(); closeDrawer(); render();
        showToast('Targets updated: ' + t.kcal + ' kcal • ' + t.protein + 'g P');
      };
      return;
    }

    if (drawerMode === 'custom') {
      ov.innerHTML = '<div class="ft-drawer">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><button class="ft-chip" id="ft-back">&larr; Search</button><strong style="font-size:14px;">Create Custom Food</strong><button class="ft-del" id="ft-close">&times;</button></div>' +
        '<input class="ft-in" id="fc-name" placeholder="Food name (e.g. Air-Fried Soya Tikki)">' +
        '<div class="ft-grid2">' +
        '<input class="ft-in" id="fc-unit" placeholder="Unit (katori, piece, bowl)" value="serving">' +
        '<input class="ft-in" id="fc-g" type="number" placeholder="Grams" value="100">' +
        '<input class="ft-in" id="fc-kcal" type="number" placeholder="Calories (kcal)">' +
        '<input class="ft-in" id="fc-p" type="number" step="0.1" placeholder="Protein (g)">' +
        '<input class="ft-in" id="fc-c" type="number" step="0.1" placeholder="Carbs (g)">' +
        '<input class="ft-in" id="fc-f" type="number" step="0.1" placeholder="Fat (g)">' +
        '<input class="ft-in" id="fc-fib" type="number" step="0.1" placeholder="Fiber (g)" value="2">' +
        '</div>' +
        '<button class="ft-save-btn" id="fc-save">Save &amp; Log Food (+35 XP)</button>' +
      '</div>';
      ov.querySelector('#ft-back').onclick = function () { drawerMode = 'search'; renderDrawer(); };
      ov.querySelector('#ft-close').onclick = closeDrawer;
      ov.querySelector('#fc-save').onclick = function () {
        var name = (ov.querySelector('#fc-name').value || '').trim();
        var kcal = +ov.querySelector('#fc-kcal').value || 0;
        if (!name || kcal <= 0) { showToast('Enter food name & calories'); return; }
        var nf = {
          id: 'cust_' + Date.now(), name: name, aliases: 'custom homemade',
          region: 'Custom', tag: 'Home',
          unit: (ov.querySelector('#fc-unit').value || 'serving').trim(),
          grams: +ov.querySelector('#fc-g').value || 100,
          kcal: kcal, p: +ov.querySelector('#fc-p').value || 0,
          c: +ov.querySelector('#fc-c').value || 0, f: +ov.querySelector('#fc-f').value || 0,
          fib: +ov.querySelector('#fc-fib').value || 0, oilOpt: true
        };
        state.customFoods.unshift(nf);
        saveState();
        addEntry(activeSlot, nf, 1, 'none');
        closeDrawer();
      };
      return;
    }

    if (selectedFood) {
      var oil = OIL_MODIFIERS.find(function (o) { return o.id === selectedOil; }) || OIL_MODIFIERS[0];
      var kcal = Math.round(selectedFood.kcal * selectedQty + oil.kcal);
      ov.innerHTML = '<div class="ft-drawer">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><button class="ft-chip" id="ft-back">&larr; Back</button><strong style="font-size:14px;">Customize Portion</strong><button class="ft-del" id="ft-close">&times;</button></div>' +
        '<div class="ft-card"><div style="font-size:15px;font-weight:700;">' + selectedFood.name + '</div><div style="font-size:11px;color:var(--muted);margin-top:2px;">' + selectedFood.region + ' • ' + Math.round(selectedFood.grams * selectedQty) + ' g</div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:10px;font-size:12px;"><span><strong style="color:var(--green);">' + kcal + '</strong> kcal</span><span>P ' + (selectedFood.p * selectedQty).toFixed(1) + 'g</span><span>C ' + (selectedFood.c * selectedQty).toFixed(1) + 'g</span><span>F ' + (selectedFood.f * selectedQty + oil.fat).toFixed(1) + 'g</span><span>Fib ' + (selectedFood.fib * selectedQty).toFixed(1) + 'g</span></div></div>' +
        '<div style="font-size:12px;color:var(--muted);margin-bottom:6px;">Quantity:</div><div class="ft-chips">' +
        [0.5, 1, 1.5, 2, 3].map(function (q) { return '<button class="ft-chip ' + (selectedQty === q ? 'active' : '') + '" data-q="' + q + '">' + q + ' ' + selectedFood.unit + '</button>'; }).join('') +
        '</div>' + (selectedFood.oilOpt ? '<div style="font-size:12px;color:var(--muted);margin:10px 0 6px;">Oil / Ghee Modifier:</div><div class="ft-chips">' + OIL_MODIFIERS.map(function (o) { return '<button class="ft-chip ' + (selectedOil === o.id ? 'active' : '') + '" data-o="' + o.id + '">' + o.label + '</button>'; }).join('') + '</div>' : '') +
        '<button class="ft-save-btn" id="ft-save">Add to ' + MEAL_SLOTS.find(function (s) { return s.id === activeSlot; }).label + ' (+25 XP)</button>' +
      '</div>';
      ov.querySelector('#ft-back').onclick = function () { selectedFood = null; renderDrawer(); };
      ov.querySelector('#ft-close').onclick = closeDrawer;
      ov.querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { selectedQty = +b.dataset.q; renderDrawer(); }; });
      ov.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { selectedOil = b.dataset.o; renderDrawer(); }; });
      ov.querySelector('#ft-save').onclick = function () { addEntry(activeSlot, selectedFood, selectedQty, selectedOil); closeDrawer(); };
      return;
    }

    var q = searchQuery.trim().toLowerCase();
    var list = allFoods().filter(function (f) {
      var mF = activeFilter === 'All' || f.region === activeFilter || f.tag === activeFilter;
      var mQ = !q || f.name.toLowerCase().indexOf(q) !== -1 || (f.aliases || '').toLowerCase().indexOf(q) !== -1;
      return mF && mQ;
    });

    ov.innerHTML = '<div class="ft-drawer">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong style="font-size:15px;">Add to ' + MEAL_SLOTS.find(function (s) { return s.id === activeSlot; }).label + '</strong><div style="display:flex;gap:6px;align-items:center;"><button class="ft-chip" id="ft-new-custom">+ Custom</button><button class="ft-del" id="ft-close">&times;</button></div></div>' +
      '<input class="ft-search" id="ft-q" placeholder="Search poha, bhakri, misal, soya, idli, pizza..." value="' + searchQuery + '">' +
      '<div class="ft-chips">' + ['All', 'Maharashtrian', 'Fitness', 'Thali', 'Street', 'Breakfast', 'South Indian', 'Custom'].map(function (fl) { return '<button class="ft-chip ' + (activeFilter === fl ? 'active' : '') + '" data-fl="' + fl + '">' + fl + '</button>'; }).join('') + '</div>' +
      '<div>' + (list.map(function (f) { return '<div class="ft-food-row" data-fid="' + f.id + '"><div><div style="font-size:13px;font-weight:600;">' + f.name + '</div><div style="font-size:11px;color:var(--muted);">1 ' + f.unit + ' (' + f.grams + 'g) • P ' + f.p + 'g • C ' + f.c + 'g • F ' + f.f + 'g</div></div><strong style="color:var(--green);font-size:13px;">' + f.kcal + '</strong></div>'; }).join('') || '<div style="text-align:center;color:var(--muted);padding:20px;font-size:13px;">No match. Tap <b>+ Custom</b> to add your own dish.</div>') + '</div>' +
    '</div>';
    ov.querySelector('#ft-close').onclick = closeDrawer;
    ov.querySelector('#ft-new-custom').onclick = function () { drawerMode = 'custom'; renderDrawer(); };
    var inp = ov.querySelector('#ft-q');
    inp.oninput = function (e) { searchQuery = e.target.value; renderDrawer(); var ni = document.getElementById('ft-q'); ni.focus(); ni.setSelectionRange(searchQuery.length, searchQuery.length); };
    ov.querySelectorAll('[data-fl]').forEach(function (b) { b.onclick = function () { activeFilter = b.dataset.fl; renderDrawer(); }; });
    ov.querySelectorAll('[data-fid]').forEach(function (r) { r.onclick = function () { selectedFood = allFoods().find(function (f) { return f.id === r.dataset.fid; }); selectedQty = 1; selectedOil = 'none'; renderDrawer(); }; });
  }

  function renderWeekView(prof) {
    var days = [], names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var loggedDays = 0, sumK = 0, sumP = 0, bestDay = null, worstDay = null;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var k = dateKeyFromDate(d), t = dayTotals(k);
      var lbl = names[d.getDay()] + ' ' + d.getDate();
      days.push({ lbl: lbl, k: k, t: t });
      if (t.count > 0) {
        loggedDays++; sumK += t.kcal; sumP += t.p;
        var score = (t.kcal <= prof.kcal * 1.05 ? 1 : 0) + (t.p >= prof.protein * 0.8 ? 1 : 0);
        if (!bestDay || score > bestDay.score || (score === bestDay.score && t.p > bestDay.t.p)) bestDay = { lbl: lbl, t: t, score: score };
        if (!worstDay || t.kcal > worstDay.t.kcal) worstDay = { lbl: lbl, t: t };
      }
    }
    var avgK = loggedDays ? Math.round(sumK / loggedDays) : 0;
    var avgP = loggedDays ? Math.round(sumP / loggedDays) : 0;
    return '<div class="ft-kpi-grid">' +
      '<div class="ft-kpi"><small>7-Day Avg Calories</small><strong>' + avgK + ' kcal</strong></div>' +
      '<div class="ft-kpi"><small>7-Day Avg Protein</small><strong style="color:var(--green);">' + avgP + ' g</strong></div>' +
      '<div class="ft-kpi"><small>Days Logged</small><strong>' + loggedDays + ' / 7</strong></div>' +
      '<div class="ft-kpi"><small>Best Day</small><strong style="font-size:14px;">' + (bestDay ? bestDay.lbl : '—') + '</strong></div>' +
    '</div>' +
    '<div class="ft-card"><div style="font-size:13px;font-weight:800;margin-bottom:10px;">Daily Calories vs Target (' + prof.kcal + ' kcal)</div>' +
      days.map(function (x) {
        var pct = Math.min(100, Math.round((x.t.kcal / Math.max(prof.kcal, 1)) * 100));
        var col = x.t.count === 0 ? '#334155' : x.t.kcal > prof.kcal * 1.08 ? '#ef4444' : x.t.p >= prof.protein * 0.75 ? '#10b981' : '#f59e0b';
        return '<div class="ft-wbar-row"><span class="ft-wbar-lbl">' + x.lbl + '</span><div class="ft-wbar-track"><div class="ft-wbar-fill" style="width:' + pct + '%;background:' + col + ';"></div></div><span class="ft-wbar-val">' + (x.t.count ? x.t.kcal + ' / ' + Math.round(x.t.p) + 'gP' : 'No log') + '</span></div>';
      }).join('') +
      '<div style="font-size:11px;color:var(--muted);margin-top:8px;">🟢 On target &amp; high protein • 🟡 Watch protein • 🔴 Over calorie limit</div>' +
    '</div>' +
    (worstDay && worstDay.t.kcal > prof.kcal ? '<div class="ft-card" style="border-left:3px solid #ef4444;"><strong style="font-size:12.5px;">Highest Calorie Day: ' + worstDay.lbl + ' (' + worstDay.t.kcal + ' kcal)</strong><div style="font-size:11.5px;color:var(--muted);margin-top:3px;">Over-limit items: ' + (worstDay.t.overItems.join(', ') || 'Combined portions exceeded budget') + '</div></div>' : '');
  }

  function renderMonthView(prof) {
    var logged = 0, onTarget = 0, overDays = 0, sumK = 0, sumP = 0;
    var itemStats = {};
    for (var i = 29; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var k = dateKeyFromDate(d), t = dayTotals(k);
      if (t.count > 0) {
        logged++; sumK += t.kcal; sumP += t.p;
        if (t.kcal <= prof.kcal * 1.05) onTarget++; else overDays++;
        var day = state.logs[k];
        Object.keys(day).forEach(function (sl) {
          (day[sl] || []).forEach(function (e) {
            if (!itemStats[e.name]) itemStats[e.name] = { kcal: 0, p: 0, count: 0 };
            itemStats[e.name].kcal += e.kcal; itemStats[e.name].p += e.p; itemStats[e.name].count += 1;
          });
        });
      }
    }
    var entries = Object.keys(itemStats).map(function (n) { return { name: n, kcal: itemStats[n].kcal, p: itemStats[n].p, count: itemStats[n].count }; });
    var topCal = entries.slice().sort(function (a, b) { return b.kcal - a.kcal; }).slice(0, 4);
    var topPro = entries.slice().sort(function (a, b) { return b.p - a.p; }).slice(0, 4);
    var adPct = logged ? Math.round((onTarget / logged) * 100) : 0;

    return '<div class="ft-kpi-grid">' +
      '<div class="ft-kpi"><small>30-Day Adherence</small><strong style="color:var(--green);">' + adPct + '%</strong></div>' +
      '<div class="ft-kpi"><small>Logged Days</small><strong>' + logged + ' / 30</strong></div>' +
      '<div class="ft-kpi"><small>Productive Days</small><strong style="color:var(--green);">' + onTarget + '</strong></div>' +
      '<div class="ft-kpi"><small>Over-Limit Days</small><strong style="color:#f87171;">' + overDays + '</strong></div>' +
    '</div>' +
    '<div class="ft-card"><div style="font-size:13px;font-weight:800;margin-bottom:8px;">Top Protein Contributors (30d)</div>' +
      (topPro.map(function (x) { return '<div class="ft-entry"><span>' + x.name + ' <small style="color:var(--muted);">(' + x.count + 'x)</small></span><strong style="color:var(--green);">' + Math.round(x.p) + 'g P</strong></div>'; }).join('') || '<div style="font-size:12px;color:var(--muted);">Log meals to see your monthly protein leaders.</div>') +
    '</div>' +
    '<div class="ft-card"><div style="font-size:13px;font-weight:800;margin-bottom:8px;">Top Calorie Sources (30d)</div>' +
      (topCal.map(function (x) { return '<div class="ft-entry"><span>' + x.name + ' <small style="color:var(--muted);">(' + x.count + 'x)</small></span><strong>' + Math.round(x.kcal) + ' kcal</strong></div>'; }).join('') || '<div style="font-size:12px;color:var(--muted);">Log meals to see your top calorie contributors.</div>') +
    '</div>';
  }

  function render() {
    if (!rootEl) return;
    var prof = state.profile;
    var subNav = '<div class="ft-subnav">' +
      '<button class="ft-subbtn ' + (activeView === 'today' ? 'active' : '') + '" data-v="today">Today</button>' +
      '<button class="ft-subbtn ' + (activeView === 'week' ? 'active' : '') + '" data-v="week">Week</button>' +
      '<button class="ft-subbtn ' + (activeView === 'month' ? 'active' : '') + '" data-v="month">Month</button>' +
    '</div>';

    var body = '';
    if (activeView === 'week') {
      body = renderWeekView(prof);
    } else if (activeView === 'month') {
      body = renderMonthView(prof);
    } else {
      var day = ensureDayLog(todayKey());
      var tot = dayTotals(todayKey());
      var rem = prof.kcal - tot.kcal, isOver = rem < 0;
      var pct = Math.min(100, Math.round((tot.kcal / Math.max(prof.kcal, 1)) * 100));
      var rc = isOver ? '#ef4444' : '#10b981', bmi = getBMI(prof);
      var mRow = function (lbl, v, g, col) {
        return '<div><div class="ft-macro-line"><span>' + lbl + '</span><span style="color:' + (v > g ? '#f87171' : 'var(--text)') + ';">' + Math.round(v) + '/' + g + 'g' + (v > g ? ' (+' + Math.round(v - g) + ')' : '') + '</span></div><div class="ft-bar"><i style="width:' + Math.min(100, Math.round((v / Math.max(g, 1)) * 100)) + '%;background:' + (v > g ? '#ef4444' : col) + ';"></i></div></div>';
      };

      body = '<div class="ft-card">' +
        '<div class="ft-toprow"><span class="ft-pill-lvl">🔥 ' + state.streak + 'd Fuel Streak • LVL ' + state.level + '</span><button class="ft-chip" id="ft-open-goals">⚙ Goals / BMI</button></div>' +
        '<div class="ft-ring-row"><div class="ft-ring" style="background:conic-gradient(' + rc + ' ' + (pct * 3.6) + 'deg, var(--bg2,#1f2937) 0deg);"><div class="ft-ring-inner"><div class="ft-ring-num" style="color:' + rc + ';">' + (isOver ? '+' + Math.abs(Math.round(rem)) : Math.round(rem)) + '</div><div class="ft-ring-sub">' + (isOver ? 'Excess kcal' : 'Left kcal') + '</div></div></div>' +
        '<div class="ft-macros">' + mRow('Protein', tot.p, prof.protein, '#10b981') + mRow('Carbs', tot.c, prof.carbs, '#38bdf8') + mRow('Fat', tot.f, prof.fat, '#f59e0b') + mRow('Fiber', tot.fib, prof.fiber, '#a78bfa') + '</div></div>' +
        '<div class="ft-bmi-chip ' + bmi.tone + '"><strong>BMI ' + bmi.value + ' (' + bmi.status + ')</strong> • Target: ' + prof.kcal + ' kcal<br><span style="color:#34d399;">Focus:</span> ' + bmi.focus + '<br><span style="color:#f87171;">Limit:</span> ' + bmi.avoid + '</div>' +
      '</div>' +
      '<div style="font-size:11px;color:var(--muted);margin:0 0 6px 2px;">1-Tap Favorites</div>' +
      '<div class="ft-favs">' + state.favorites.map(function (id) { var f = allFoods().find(function (x) { return x.id === id; }); return f ? '<button class="ft-fav-btn" data-fav="' + f.id + '">+ ' + f.name.split(' (')[0] + ' (' + f.kcal + ')</button>' : ''; }).join('') + '</div>' +
      '<div style="margin-top:12px;">' + MEAL_SLOTS.map(function (s) {
        var items = day[s.id] || [], sk = items.reduce(function (a, b) { return a + b.kcal; }, 0);
        return '<div class="ft-slot ' + (items.length ? 'open' : '') + '"><div class="ft-slot-head"><div><div class="ft-slot-title">' + s.label + '</div><div class="ft-slot-hint">' + (items.length ? items.length + ' item(s)' : s.hint) + '</div></div><div class="ft-slot-right"><span class="ft-slot-kcal">' + sk + ' kcal</span><button class="ft-add-btn" data-add="' + s.id + '">+</button></div></div><div class="ft-slot-body">' +
          items.map(function (e) {
            var b = evalBadge(e, prof);
            return '<div class="ft-entry"><div><strong>' + e.name + '</strong><span class="ft-badge ' + b.tone + '">' + b.label + '</span><div style="font-size:10px;color:var(--muted);">' + e.qty + ' ' + e.unit + ' (' + e.grams + 'g)' + (e.oilLabel ? ' • ' + e.oilLabel : '') + ' • P ' + e.p + 'g C ' + e.c + 'g F ' + e.f + 'g</div></div><div style="display:flex;align-items:center;gap:4px;"><strong>' + e.kcal + '</strong><button class="ft-del" data-del="' + s.id + '|' + e.uid + '">&times;</button></div></div>';
          }).join('') +
        '</div></div>';
      }).join('') + '</div>';
    }

    rootEl.innerHTML = '<div class="ft-wrap">' + subNav + body + '</div>';

    rootEl.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { activeView = b.dataset.v; render(); }; });
    var gb = rootEl.querySelector('#ft-open-goals'); if (gb) gb.onclick = function () { openDrawer(activeSlot, 'goals'); };
    rootEl.querySelectorAll('[data-fav]').forEach(function (b) { b.onclick = function () { var f = allFoods().find(function (x) { return x.id === b.dataset.fav; }); if (f) addEntry(activeSlot, f, 1, 'none'); }; });
    rootEl.querySelectorAll('.ft-slot-head').forEach(function (h) { h.onclick = function (e) { if (!e.target.closest('[data-add]')) h.parentElement.classList.toggle('open'); }; });
    rootEl.querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); openDrawer(b.dataset.add, 'search'); }; });
    rootEl.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { var p = b.dataset.del.split('|'); removeEntry(p[0], p[1]); }; });
  }

  global.FuelTracker = {
    init: function (opts) {
      opts = opts || {}; injectStyles(); hooks = opts;
      rootEl = document.getElementById(opts.containerId || 'fuel-tracker-root');
      if (opts.profile && !localStorage.getItem(STORAGE_KEY)) {
        state.profile = Object.assign(state.profile, opts.profile);
        saveState();
      }
      render();
    },
    setProfile: function (u) { state.profile = Object.assign(state.profile, u); saveState(); render(); },
    getState: function () { return state; }
  };
})(window);
