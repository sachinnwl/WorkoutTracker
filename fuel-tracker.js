/**
 * fuel-tracker.js v3.2 — All-in-One Indian Diet, QSR Brands, Street Food, Recipe Builder & Analytics
 * Offline-first, zero dependencies, theme-aware, mounts inside #wtAppRoot.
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

  function F(id, name, aliases, region, tag, unit, grams, kcal, p, c, fat, fib, oilOpt) {
    return { id: id, name: name, aliases: aliases, region: region, tag: tag, unit: unit, grams: grams, kcal: kcal, p: p, c: c, f: fat, fib: fib, oilOpt: !!oilOpt };
  }

  var FOOD_DB = [
    // === MAHARASHTRIAN HOME DISHES ===
    F('chapati', 'Wheat Chapati / Phulka', 'roti poli chapatti', 'Maharashtrian', 'Home', 'piece', 35, 105, 3.1, 20, 1.5, 2.5, 1),
    F('ghee_chapati', 'Ghee Chapati', 'tup poli roti', 'Maharashtrian', 'Home', 'piece', 38, 145, 3.1, 20, 6.0, 2.5, 0),
    F('jowar_bhakri', 'Jowar Bhakri', 'jwari millet', 'Maharashtrian', 'Home', 'piece', 60, 145, 4.5, 30, 1.0, 4.2, 0),
    F('bajra_bhakri', 'Bajra Bhakri', 'bajri millet', 'Maharashtrian', 'Home', 'piece', 60, 165, 5.0, 31, 2.2, 4.5, 0),
    F('ragi_bhakri', 'Nachni / Ragi Bhakri', 'ragi nachni', 'Maharashtrian', 'Home', 'piece', 60, 150, 3.8, 32, 0.9, 5.0, 0),
    F('moong_varan', 'Moong Dal Varan', 'varan yellow dal', 'Maharashtrian', 'Home', 'katori', 150, 130, 7.5, 19, 2.5, 4.0, 1),
    F('varan_bhaat_tup', 'Varan Bhaat with Tup (Ghee)', 'varan bhat rice', 'Maharashtrian', 'Home', 'bowl', 250, 320, 10.5, 52, 7.5, 4.0, 0),
    F('amti', 'Maharashtrian Amti', 'katachi amti dal', 'Maharashtrian', 'Home', 'katori', 150, 140, 7.2, 19, 3.8, 4.0, 1),
    F('steamed_rice', 'Steamed Rice (Bhat)', 'bhat chawal', 'Maharashtrian', 'Home', 'katori', 150, 195, 4.0, 43, 0.4, 0.6, 1),
    F('masale_bhat', 'Masale Bhat', 'spiced veg rice', 'Maharashtrian', 'Home', 'katori', 180, 285, 5.5, 46, 8.5, 3.0, 1),
    F('dal_khichdi', 'Moong Dal Khichdi', 'khichadi', 'Maharashtrian', 'Home', 'katori', 180, 205, 7.5, 34, 4.0, 3.5, 1),
    F('poha', 'Kanda Poha', 'pohe flattened rice', 'Maharashtrian', 'Breakfast', 'plate', 160, 245, 5.0, 41, 6.5, 3.0, 1),
    F('dadpe_poha', 'Dadpe Poha', 'raw poha coconut', 'Maharashtrian', 'Breakfast', 'plate', 130, 210, 4.0, 34, 6.5, 2.5, 0),
    F('sabudana_khichdi', 'Sabudana Khichdi', 'sago upvas fasting', 'Maharashtrian', 'Breakfast', 'plate', 160, 360, 4.5, 58, 12.0, 1.5, 1),
    F('sabudana_vada', 'Sabudana Vada', 'upvas vada', 'Maharashtrian', 'Street', 'piece', 65, 215, 3.0, 28, 10.5, 1.2, 0),
    F('upma', 'Rava Upma', 'upit suji', 'Maharashtrian', 'Breakfast', 'plate', 160, 230, 5.5, 36, 6.8, 2.5, 1),
    F('sheera', 'Rava Sheera / Halwa', 'suji halwa prasad', 'Maharashtrian', 'Sweet', 'katori', 120, 320, 4.0, 48, 12.5, 1.0, 0),
    F('thalipeeth', 'Thalipeeth', 'bhajani multigrain', 'Maharashtrian', 'Breakfast', 'piece', 90, 210, 6.5, 33, 5.5, 4.5, 1),
    F('pitla', 'Pitla / Besan', 'pithla zunka', 'Maharashtrian', 'Home', 'katori', 140, 165, 8.5, 20, 5.5, 3.5, 1),
    F('zunka', 'Zunka (Dry Besan)', 'jhunka', 'Maharashtrian', 'Home', 'katori', 120, 185, 9.5, 22, 6.5, 4.0, 1),
    F('usal_sprouts', 'Matki / Sprouts Usal', 'matki bhaji', 'Maharashtrian', 'Home', 'katori', 150, 145, 9.5, 20, 3.0, 6.5, 1),
    F('chawli_usal', 'Chawli (Black-Eyed Pea) Usal', 'lobia usal', 'Maharashtrian', 'Home', 'katori', 150, 155, 8.8, 22, 3.5, 5.8, 1),
    F('akkha_masoor', 'Akkha Masoor', 'whole lentil', 'Maharashtrian', 'Home', 'katori', 160, 175, 9.5, 23, 4.8, 5.5, 1),
    F('kala_vatana', 'Kala Vatana Usal', 'black pea usal', 'Maharashtrian', 'Home', 'katori', 150, 165, 8.5, 23, 4.2, 6.0, 1),
    F('bharli_vangi', 'Bharli Vangi (Brinjal)', 'stuffed eggplant', 'Maharashtrian', 'Home', 'katori', 150, 180, 4.5, 16, 11.0, 4.5, 1),
    F('bharli_bhendi', 'Bharli Bhendi (Stuffed Okra)', 'bhindi', 'Maharashtrian', 'Home', 'katori', 130, 145, 3.8, 13, 8.5, 4.2, 1),
    F('gavar_bhaji', 'Gavar Bhaji (Cluster Beans)', 'gawar', 'Maharashtrian', 'Home', 'katori', 130, 110, 3.5, 12, 5.5, 4.8, 1),
    F('mix_sabzi', 'Dry Mix Veg Sabzi', 'bhaji subzi', 'Maharashtrian', 'Home', 'katori', 140, 120, 3.5, 14, 5.5, 4.5, 1),
    F('bhindi_masala', 'Bhindi Bhaji (Okra)', 'bhendi ladyfinger', 'Maharashtrian', 'Home', 'katori', 130, 115, 2.8, 12, 6.0, 4.0, 1),
    F('leafy_bhaji', 'Methi / Palak Bhaji', 'greens spinach fenugreek', 'Maharashtrian', 'Home', 'katori', 130, 95, 4.0, 8, 5.0, 4.5, 1),
    F('batata_bhaji', 'Batata Bhaji (Potato)', 'aloo sabzi', 'Maharashtrian', 'Home', 'katori', 140, 165, 3.0, 26, 5.5, 3.0, 1),
    F('kothimbir_vadi', 'Kothimbir Vadi (2 pcs)', 'coriander fritter', 'Maharashtrian', 'Home', 'serving', 80, 190, 5.5, 20, 9.8, 2.8, 0),
    F('aluchi_vadi', 'Aluchi Vadi / Patra (2 pcs)', 'colocasia roll', 'Maharashtrian', 'Home', 'serving', 80, 175, 4.8, 22, 7.5, 3.2, 0),
    F('koshimbir', 'Koshimbir (Cucumber/Carrot)', 'salad kakdi gajar', 'Maharashtrian', 'Home', 'katori', 120, 45, 1.8, 7.5, 0.8, 2.5, 0),
    F('thecha', 'Mirchi Thecha (1 tbsp)', 'green chili peanut', 'Maharashtrian', 'Home', 'tbsp', 15, 35, 1.2, 2.0, 2.6, 0.8, 0),
    F('shengdana_chutney', 'Shengdana Chutney (1 tbsp)', 'peanut dry chutney', 'Maharashtrian', 'Home', 'tbsp', 15, 80, 3.5, 3.0, 6.2, 1.2, 0),
    F('solkadhi', 'Solkadhi', 'kokum coconut drink', 'Maharashtrian', 'Home', 'glass', 200, 95, 1.0, 6.0, 7.5, 0.5, 0),

    // === NORTH, EAST & SOUTH INDIAN ===
    F('toor_dal', 'Toor Dal Tadka', 'dal fry arhar', 'Pan-Indian', 'Home', 'katori', 150, 155, 8.0, 21, 4.2, 4.5, 1),
    F('masoor_dal', 'Masoor Dal', 'red lentil dal', 'Pan-Indian', 'Home', 'katori', 150, 145, 8.5, 20, 3.0, 4.5, 1),
    F('rajma', 'Rajma Masala', 'kidney beans curry', 'Pan-Indian', 'Home', 'katori', 160, 195, 9.0, 27, 5.5, 6.5, 1),
    F('chole', 'Chole / Chana Masala', 'chickpeas', 'Pan-Indian', 'Home', 'katori', 160, 215, 9.5, 29, 6.5, 6.5, 1),
    F('dal_makhani', 'Dal Makhani', 'black dal butter', 'Pan-Indian', 'Home', 'katori', 160, 275, 8.5, 26, 15.0, 5.0, 1),
    F('palak_paneer', 'Palak Paneer', 'spinach cottage cheese', 'Pan-Indian', 'Home', 'katori', 160, 260, 14.0, 10, 18.0, 3.5, 1),
    F('paneer_bhurji', 'Paneer Bhurji', 'scrambled paneer', 'Pan-Indian', 'Home', 'katori', 140, 285, 18.0, 7, 20.5, 1.5, 1),
    F('aloo_paratha', 'Aloo Paratha', 'stuffed paratha', 'Pan-Indian', 'Breakfast', 'piece', 120, 290, 6.5, 42, 10.5, 3.8, 1),
    F('methi_thepla', 'Methi Thepla', 'gujarati thepla', 'Pan-Indian', 'Breakfast', 'piece', 50, 135, 3.8, 19, 4.8, 2.8, 1),
    F('tandoori_roti', 'Tandoori Roti', 'wheat roti', 'Pan-Indian', 'Home', 'piece', 50, 135, 4.0, 27, 1.0, 3.0, 0),
    F('butter_naan', 'Butter Naan', 'naan bread', 'Pan-Indian', 'Street', 'piece', 90, 295, 7.5, 45, 9.0, 2.0, 0),
    F('garlic_naan', 'Garlic Butter Naan', 'naan bread', 'Pan-Indian', 'Street', 'piece', 95, 315, 7.8, 46, 10.5, 2.1, 0),
    F('veg_biryani', 'Veg Biryani', 'biriyani pulao', 'Pan-Indian', 'Street', 'plate', 280, 420, 9.5, 64, 14.0, 4.5, 1),
    F('idli', 'Idli (Steamed)', 'idli', 'South Indian', 'Breakfast', 'piece', 40, 58, 2.0, 12, 0.4, 0.8, 0),
    F('plain_dosa', 'Plain Dosa', 'dosa', 'South Indian', 'Breakfast', 'piece', 100, 165, 4.0, 28, 4.0, 1.8, 1),
    F('masala_dosa', 'Masala Dosa', 'dosa potato', 'South Indian', 'Breakfast', 'piece', 180, 315, 6.5, 48, 10.5, 3.5, 1),
    F('uttapam', 'Onion Tomato Uttapam', 'uthappam', 'South Indian', 'Breakfast', 'piece', 140, 215, 5.5, 34, 6.0, 2.8, 1),
    F('medu_vada', 'Medu Vada', 'vada urad', 'South Indian', 'Street', 'piece', 65, 195, 5.0, 18, 11.5, 2.2, 0),
    F('sambar', 'Sambar', 'sambhar', 'South Indian', 'Home', 'katori', 150, 95, 4.5, 14, 2.5, 3.5, 0),
    F('coconut_chutney', 'Coconut Chutney', 'nariyal', 'South Indian', 'Home', 'tbsp', 25, 55, 0.9, 2.5, 4.8, 1.2, 0),

    // === FAST FOOD & QSR CHAINS ===
    F('mcd_mcaloo', "McDonald's McAloo Tikki Burger", 'mcd mcdonalds burger', 'Brands', 'Fast Food', 'piece', 146, 339, 8.5, 47.0, 13.0, 3.8, 0),
    F('mcd_mcveggie', "McDonald's McVeggie Burger", 'mcd mcdonalds burger', 'Brands', 'Fast Food', 'piece', 168, 402, 10.2, 56.5, 15.1, 4.5, 0),
    F('mcd_mcspicy_p', "McDonald's McSpicy Paneer", 'mcd mcdonalds burger', 'Brands', 'Fast Food', 'piece', 199, 652, 20.3, 52.3, 39.5, 3.5, 0),
    F('mcd_mcchicken', "McDonald's McChicken Burger", 'mcd mcdonalds burger', 'Brands', 'Fast Food', 'piece', 173, 400, 15.6, 47.9, 15.7, 2.5, 0),
    F('mcd_mcspicy_c', "McDonald's McSpicy Chicken", 'mcd mcdonalds burger', 'Brands', 'Fast Food', 'piece', 186, 451, 21.5, 46.1, 19.3, 2.8, 0),
    F('mcd_fries_m', "McDonald's Fries (Medium)", 'french fries mcd', 'Brands', 'Fast Food', 'pack', 109, 312, 3.6, 41.0, 15.0, 3.5, 0),
    F('mcd_mcpuff', "McDonald's Veg Pizza McPuff", 'mcd puff', 'Brands', 'Fast Food', 'piece', 87, 228, 5.5, 25.0, 11.8, 2.0, 0),
    F('mcd_mcflurry', "McDonald's McFlurry Oreo (Reg)", 'ice cream mcd', 'Brands', 'Sweet', 'cup', 147, 285, 5.5, 44.0, 9.5, 0.5, 0),
    F('dom_margh', "Domino's Margherita (1 Reg Slice)", 'dominos pizza', 'Brands', 'Fast Food', 'slice', 75, 195, 7.2, 26.0, 6.8, 1.4, 0),
    F('dom_farmhouse', "Domino's Farmhouse (1 Reg Slice)", 'dominos pizza veg', 'Brands', 'Fast Food', 'slice', 90, 225, 8.2, 28.0, 8.8, 2.0, 0),
    F('dom_peppy_p', "Domino's Peppy Paneer (1 Reg Slice)", 'dominos pizza paneer', 'Brands', 'Fast Food', 'slice', 95, 245, 10.5, 27.5, 10.2, 1.8, 0),
    F('dom_cheese_burst', "Domino's Cheese Burst (1 Slice)", 'dominos pizza heavy', 'Brands', 'Fast Food', 'slice', 110, 315, 10.0, 32.0, 16.5, 1.5, 0),
    F('dom_gbread', "Domino's Garlic Breadsticks (1 pc)", 'dominos bread', 'Brands', 'Fast Food', 'piece', 35, 105, 3.2, 16.5, 2.8, 0.8, 0),
    F('dom_stuffed_gb', "Domino's Stuffed Garlic Bread (1 pc)", 'dominos bread cheese', 'Brands', 'Fast Food', 'piece', 55, 165, 5.8, 21.0, 6.5, 1.0, 0),
    F('dom_choco_lava', "Domino's Choco Lava Cake", 'dominos dessert cake', 'Brands', 'Sweet', 'piece', 80, 315, 5.2, 39.0, 15.2, 1.8, 0),
    F('bk_crispy_veg', "Burger King Crispy Veg", 'bk burger', 'Brands', 'Fast Food', 'piece', 135, 345, 7.0, 44.0, 15.5, 3.2, 0),
    F('bk_veg_whopper', "Burger King Veg Whopper", 'bk burger', 'Brands', 'Fast Food', 'piece', 260, 560, 13.5, 68.0, 26.0, 5.5, 0),
    F('kfc_veg_zinger', "KFC Veg Zinger Burger", 'kfc burger', 'Brands', 'Fast Food', 'piece', 185, 480, 11.0, 58.0, 22.5, 4.0, 0),
    F('kfc_chk_zinger', "KFC Classic Zinger Burger", 'kfc chicken burger', 'Brands', 'Fast Food', 'piece', 195, 515, 26.0, 46.0, 25.0, 2.5, 0),
    F('kfc_hot_crispy', "KFC Hot & Crispy Chicken (1 pc)", 'kfc fried chicken', 'Brands', 'Fast Food', 'piece', 115, 320, 22.0, 14.0, 19.5, 0.8, 0),
    F('kfc_hot_wings', "KFC Hot Wings (2 pcs)", 'kfc wings', 'Brands', 'Fast Food', 'serving', 85, 235, 14.0, 11.0, 15.0, 0.5, 0),
    F('sub_veg_delite', "Subway Veggie Delite (6-inch)", 'subway sandwich sub', 'Brands', 'Fast Food', 'sub', 165, 230, 8.5, 40.0, 3.0, 5.0, 0),
    F('sub_paneer_t', "Subway Paneer Tikka (6-inch)", 'subway sandwich paneer', 'Brands', 'Fast Food', 'sub', 215, 410, 19.5, 43.0, 17.5, 5.5, 0),

    // === MOMOS, STREET FOOD & INDO-CHINESE ===
    F('momos_veg_stm', 'Veg Momos (6 pcs Steamed)', 'dumplings momo', 'Pan-Indian', 'Street', 'plate', 150, 245, 6.5, 42.0, 5.5, 2.5, 0),
    F('momos_veg_fr', 'Veg Momos (6 pcs Fried)', 'dumplings fried momo', 'Pan-Indian', 'Street', 'plate', 165, 365, 6.8, 44.0, 18.0, 2.5, 0),
    F('momos_pan_tan', 'Paneer Tandoori Momos (6 pcs)', 'dumplings tandoori momo', 'Pan-Indian', 'Street', 'plate', 190, 420, 16.0, 40.0, 22.0, 2.8, 0),
    F('veg_frankie', 'Veg Kathi Roll / Frankie', 'wrap roll street', 'Maharashtrian', 'Street', 'piece', 175, 340, 7.5, 46.0, 14.0, 3.5, 0),
    F('paneer_roll', 'Paneer Roll / Frankie', 'kathi roll paneer', 'Pan-Indian', 'Street', 'piece', 200, 425, 16.5, 44.0, 20.5, 3.2, 0),
    F('vada_pav', 'Vada Pav', 'batata vada', 'Maharashtrian', 'Street', 'piece', 110, 295, 6.5, 39.0, 12.5, 2.8, 1),
    F('misal_pav', 'Misal Pav (1 plate + 2 pav)', 'misal rassa', 'Maharashtrian', 'Street', 'plate', 320, 460, 13.0, 58.0, 19.0, 7.0, 1),
    F('pav_bhaji', 'Pav Bhaji (2 pav + butter)', 'bhaji pav', 'Maharashtrian', 'Street', 'plate', 300, 520, 11.0, 62.0, 24.5, 6.0, 1),
    F('dabeli', 'Kutchi Dabeli', 'dabeli', 'Pan-Indian', 'Street', 'piece', 115, 275, 5.5, 40.0, 10.5, 2.5, 0),
    F('samosa', 'Punjabi Samosa', 'samosa', 'Pan-Indian', 'Street', 'piece', 90, 260, 4.5, 29.0, 14.0, 2.0, 0),
    F('bread_pakoda', 'Bread Pakoda', 'pakora street', 'Pan-Indian', 'Street', 'piece', 110, 295, 6.2, 32.0, 15.8, 2.2, 0),
    F('kachori', 'Pyaz / Dal Kachori', 'kachori', 'Pan-Indian', 'Street', 'piece', 80, 285, 4.8, 30.0, 16.2, 1.8, 0),
    F('pani_puri', 'Pani Puri (6 pcs)', 'golgappa puchka', 'Pan-Indian', 'Street', 'plate', 120, 185, 3.5, 34.0, 3.8, 2.5, 0),
    F('bhel_puri', 'Bhel Puri', 'bhel dry', 'Maharashtrian', 'Street', 'plate', 120, 220, 4.5, 36.0, 6.5, 3.0, 0),
    F('sev_puri', 'Sev Puri (6 pcs)', 'chaat', 'Maharashtrian', 'Street', 'plate', 140, 290, 5.5, 38.0, 13.0, 3.5, 0),
    F('dhokla', 'Khaman Dhokla (3 pcs)', 'gujarati dhokla', 'Pan-Indian', 'Snack', 'plate', 100, 160, 6.0, 25.0, 4.0, 2.2, 0),
    F('hakka_noodles', 'Veg Hakka Noodles (Half/Bowl)', 'chinese chowmein', 'Pan-Indian', 'Chinese', 'bowl', 220, 345, 7.5, 52.0, 12.0, 3.8, 0),
    F('veg_fried_rice', 'Veg Fried Rice (Bowl)', 'chinese rice', 'Pan-Indian', 'Chinese', 'bowl', 220, 360, 6.8, 54.0, 13.0, 3.0, 0),
    F('veg_manchurian', 'Veg Manchurian (6 pcs)', 'chinese gravy dry', 'Pan-Indian', 'Chinese', 'plate', 180, 310, 5.5, 38.0, 15.0, 3.2, 0),
    F('chilli_paneer', 'Chilli Paneer (Half Plate)', 'chinese paneer', 'Pan-Indian', 'Chinese', 'plate', 180, 385, 16.5, 22.0, 25.5, 2.2, 0),
    F('spring_roll', 'Veg Spring Roll (2 pcs)', 'chinese roll', 'Pan-Indian', 'Chinese', 'serving', 110, 265, 4.5, 31.0, 13.5, 2.5, 0),

    // === INDIAN BRANDS: BISCUITS ===
    F('parle_g', 'Parle-G Biscuit', 'parleg glucose', 'Brands', 'Biscuit', 'piece', 6, 27, 0.4, 4.7, 0.7, 0.1, 0),
    F('marie_gold', 'Britannia Marie Gold', 'marie tea biscuit', 'Brands', 'Biscuit', 'piece', 6, 26, 0.5, 4.6, 0.6, 0.2, 0),
    F('good_day', 'Britannia Good Day Butter', 'goodday cookie', 'Brands', 'Biscuit', 'piece', 10, 50, 0.7, 6.6, 2.3, 0.2, 0),
    F('hide_seek', 'Parle Hide & Seek Choco Chip', 'chocolate cookie', 'Brands', 'Biscuit', 'piece', 9, 45, 0.6, 6.1, 2.0, 0.3, 0),
    F('bourbon', 'Britannia Bourbon Cream', 'chocolate cream biscuit', 'Brands', 'Biscuit', 'piece', 10, 49, 0.5, 7.1, 2.1, 0.2, 0),
    F('oreo', 'Oreo Chocolate Cookie', 'cadbury oreo', 'Brands', 'Biscuit', 'piece', 9.5, 46, 0.5, 6.8, 1.9, 0.3, 0),
    F('monaco', 'Parle Monaco Salted', 'salted cracker', 'Brands', 'Biscuit', 'piece', 5, 25, 0.4, 3.3, 1.1, 0.1, 0),
    F('krackjack', 'Parle Krackjack', 'sweet salty cracker', 'Brands', 'Biscuit', 'piece', 6, 29, 0.4, 4.1, 1.2, 0.1, 0),
    F('nutrichoice_dig', 'NutriChoice Digestive', 'britannia digestive', 'Brands', 'Biscuit', 'piece', 10, 47, 0.8, 6.6, 1.9, 0.7, 0),
    F('little_hearts', 'Britannia Little Hearts', 'puff biscuit', 'Brands', 'Biscuit', 'pack', 34, 175, 2.2, 23.0, 8.2, 0.5, 0),
    F('jim_jam', 'Britannia Jim Jam', 'cream biscuit', 'Brands', 'Biscuit', 'piece', 11, 52, 0.5, 8.0, 2.0, 0.1, 0),
    F('khari', 'Bakery Khari Puff', 'puff pastry', 'Brands', 'Biscuit', 'piece', 15, 78, 1.1, 7.8, 4.6, 0.3, 0),
    F('rusk_toast', 'Suji / Milk Rusk Toast', 'britannia toast', 'Brands', 'Biscuit', 'piece', 15, 62, 1.3, 11.2, 1.3, 0.4, 0),

    // === INDIAN BRANDS: NAMKEENS & CHIPS ===
    F('hald_aloo_bhujia', 'Haldiram Aloo Bhujia', 'namkeen sev', 'Brands', 'Namkeen', 'katori', 30, 170, 2.7, 13.5, 11.8, 1.5, 0),
    F('hald_bhujia_sev', 'Haldiram Bhujia Sev', 'bikaneri bhujia', 'Brands', 'Namkeen', 'katori', 30, 172, 4.2, 12.6, 11.7, 1.8, 0),
    F('hald_khatta_meetha', 'Haldiram Khatta Meetha', 'mixture namkeen', 'Brands', 'Namkeen', 'katori', 30, 162, 2.7, 18.0, 8.8, 1.5, 0),
    F('hald_moong_dal', 'Haldiram Moong Dal', 'fried moong namkeen', 'Brands', 'Namkeen', 'pack', 30, 152, 6.2, 14.5, 7.8, 2.2, 0),
    F('hald_punjabi_tadka', 'Haldiram Punjabi Tadka', 'namkeen spicy', 'Brands', 'Namkeen', 'katori', 30, 168, 3.0, 15.0, 10.6, 1.6, 0),
    F('chana_jor_garam', 'Chana Jor Garam', 'roasted flattened chana', 'Brands', 'Namkeen', 'katori', 30, 120, 6.5, 18.0, 2.5, 4.0, 0),
    F('chakli', 'Bhajani Chakli', 'murukku snack', 'Maharashtrian', 'Namkeen', 'piece', 25, 128, 2.0, 14.5, 7.0, 1.2, 0),
    F('bakarwadi', 'Chitale Bakarwadi', 'bhakarwadi pune', 'Maharashtrian', 'Namkeen', 'piece', 18, 88, 1.8, 9.5, 4.8, 0.9, 0),
    F('poha_chivda', 'Poha Chivda (Home/Pack)', 'chiwda mixture', 'Maharashtrian', 'Namkeen', 'katori', 30, 142, 2.5, 18.0, 6.8, 1.8, 0),
    F('khakhra', 'Methi / Masala Khakhra', 'gujarati crisp', 'Brands', 'Namkeen', 'piece', 20, 92, 2.2, 13.0, 3.4, 1.5, 0),
    F('lays_classic', "Lay's Classic / Magic Masala", 'potato chips balaji', 'Brands', 'Namkeen', 'pack', 26, 140, 1.8, 14.0, 8.6, 1.1, 0),
    F('kurkure', 'Kurkure Masala Munch', 'puff snack', 'Brands', 'Namkeen', 'pack', 30, 166, 2.0, 16.5, 10.2, 1.2, 0),
    F('bingo_mad_angles', 'Bingo! Mad Angles', 'nachos chips', 'Brands', 'Namkeen', 'pack', 30, 158, 2.1, 18.0, 8.5, 1.0, 0),

    // === PACKAGED FOODS, DAIRY & CONDIMENTS ===
    F('maggi_noodles', 'Maggi 2-Minute Noodles (1 pack)', 'instant noodles yippee', 'Brands', 'Packaged', 'pack', 70, 310, 5.6, 44.5, 12.2, 2.5, 0),
    F('maggi_atta', 'Maggi Nutri-Licious Atta', 'wheat noodles', 'Brands', 'Packaged', 'pack', 72, 290, 6.2, 46.0, 9.0, 4.5, 0),
    F('amul_butter', 'Amul Salted Butter (1 tbsp)', 'butter makkhan', 'Brands', 'Dairy', 'tbsp', 14, 102, 0.1, 0.1, 11.4, 0, 0),
    F('amul_cheese_slice', 'Amul Cheese Slice', 'processed cheese', 'Brands', 'Dairy', 'piece', 20, 62, 3.8, 0.5, 5.0, 0, 0),
    F('amul_cheese_cube', 'Amul Cheese Cube', 'cheese cube', 'Brands', 'Dairy', 'piece', 25, 78, 4.8, 0.6, 6.3, 0, 0),
    F('amul_masti_dahi', 'Amul Masti / Mother Dairy Dahi', 'packaged curd yogurt', 'Brands', 'Dairy', 'cup', 200, 128, 7.6, 8.8, 7.0, 0, 0),
    F('amul_chaas', 'Amul Masti Spiced Buttermilk', 'packaged chaas taak', 'Brands', 'Dairy', 'pack', 200, 60, 2.8, 6.0, 2.8, 0, 0),
    F('amul_lassi', 'Amul Rose / Sweet Lassi', 'packaged lassi tetra', 'Brands', 'Drink', 'pack', 200, 160, 4.4, 27.0, 3.8, 0, 0),
    F('epigamia_greek', 'Epigamia Greek Yogurt (Plain)', 'high protein curd', 'Brands', 'Dairy', 'cup', 90, 82, 7.2, 4.8, 3.8, 0, 0),
    F('milk_toned', 'Amul Taaza Toned Milk', 'milk doodh', 'Brands', 'Dairy', 'glass', 250, 145, 7.5, 11.8, 7.5, 0, 0),
    F('milk_full_cream', 'Amul Gold Full Cream Milk', 'full cream doodh', 'Brands', 'Dairy', 'glass', 250, 215, 7.8, 11.5, 15.0, 0, 0),
    F('milk_slim', 'Amul Slim n Trim (Skimmed)', 'low fat milk', 'Brands', 'Dairy', 'glass', 250, 90, 8.5, 12.5, 0.3, 0, 0),
    F('white_bread', 'White Bread Slice', 'britannia bread', 'Brands', 'Packaged', 'piece', 25, 68, 2.1, 13.0, 0.7, 0.6, 0),
    F('brown_bread', 'Whole Wheat Brown Bread', 'atta bread', 'Brands', 'Packaged', 'piece', 28, 72, 2.6, 13.2, 0.8, 1.8, 0),
    F('cornflakes', "Kellogg's Corn Flakes (dry)", 'cereal breakfast', 'Brands', 'Packaged', 'bowl', 30, 112, 2.1, 25.5, 0.2, 0.9, 0),
    F('ritebite_bar', 'RiteBite Max Protein Bar (10g)', 'yoga bar protein bar', 'Brands', 'Packaged', 'piece', 50, 200, 10.0, 22.0, 8.0, 4.5, 0),
    F('whole_truth_bar', 'Whole Truth Protein Bar (20g)', 'clean protein bar', 'Brands', 'Packaged', 'piece', 67, 255, 20.0, 22.0, 9.5, 4.0, 0),
    F('ketchup', 'Tomato Ketchup (1 tbsp)', 'sauce dip', 'Brands', 'Packaged', 'tbsp', 15, 18, 0.2, 4.2, 0, 0.1, 0),
    F('mayo', 'Mayonnaise / Veg Mayo (1 tbsp)', 'sauce dip', 'Brands', 'Packaged', 'tbsp', 15, 95, 0.1, 0.6, 10.2, 0, 0),
    F('cheesy_dip', "Domino's Cheesy Dip (1 cup)", 'cheese sauce dip', 'Brands', 'Fast Food', 'cup', 25, 85, 1.0, 2.0, 8.2, 0, 0),
    F('schezwan', 'Schezwan Chutney (1 tbsp)', 'chings sauce', 'Brands', 'Chinese', 'tbsp', 15, 28, 0.3, 3.0, 1.6, 0.2, 0),

    // === SOFT DRINKS & BEVERAGES ===
    F('coke_pepsi', 'Coca-Cola / Pepsi / Thums Up', 'cold drink soda cola', 'Brands', 'Drink', 'glass', 250, 108, 0, 27.0, 0, 0, 0),
    F('sprite_limca', 'Sprite / Limca / Fanta', 'soft drink soda', 'Brands', 'Drink', 'glass', 250, 112, 0, 28.0, 0, 0, 0),
    F('coke_zero', 'Coke Zero / Diet Coke', 'zero sugar soda', 'Brands', 'Drink', 'can', 300, 1, 0, 0, 0, 0, 0),
    F('sting_energy', 'Sting Energy Drink (250ml)', 'energy drink', 'Brands', 'Drink', 'bottle', 250, 72, 0, 18.0, 0, 0, 0),
    F('red_bull', 'Red Bull (250ml Can)', 'energy drink', 'Brands', 'Drink', 'can', 250, 112, 0, 27.5, 0, 0, 0),
    F('maaza_frooti', 'Maaza / Frooti / Slice', 'mango juice drink', 'Brands', 'Drink', 'pack', 200, 124, 0.2, 31.0, 0, 0, 0),
    F('appy_fizz', 'Appy Fizz (250ml)', 'apple soda', 'Brands', 'Drink', 'bottle', 250, 128, 0, 32.0, 0, 0, 0),
    F('coconut_water', 'Fresh Coconut Water', 'nariyal pani', 'Fitness', 'Drink', 'glass', 240, 46, 1.7, 9.0, 0.5, 2.6, 0),
    F('cutting_chai', 'Cutting Chai (with sugar)', 'tea chaha', 'Maharashtrian', 'Drink', 'cup', 90, 65, 1.5, 10.0, 2.0, 0, 0),
    F('cold_coffee', 'Cold Coffee (Cafe/Pack)', 'amul kool coffee', 'Brands', 'Drink', 'glass', 200, 155, 5.2, 22.0, 5.0, 0, 0),
    F('black_coffee', 'Black Coffee (No Sugar)', 'preworkout coffee', 'Fitness', 'Drink', 'cup', 200, 5, 0.2, 0.8, 0, 0, 0),

    // === SWEETS & DESSERTS ===
    F('puran_poli', 'Puran Poli (with ghee)', 'sweet flatbread', 'Maharashtrian', 'Sweet', 'piece', 110, 330, 7.5, 58.0, 7.5, 3.8, 0),
    F('ukadiche_modak', 'Ukadiche Modak (Steamed)', 'ganpati modak', 'Maharashtrian', 'Sweet', 'piece', 60, 165, 2.2, 29.0, 4.5, 1.5, 0),
    F('shrikhand', 'Shrikhand / Amrakhand', 'sweet hung curd', 'Maharashtrian', 'Sweet', 'katori', 100, 240, 5.5, 34.0, 9.0, 0, 0),
    F('besan_ladoo', 'Besan Ladoo', 'laddu sweet', 'Maharashtrian', 'Sweet', 'piece', 40, 195, 4.0, 22.0, 10.2, 1.2, 0),
    F('shengdana_ladoo', 'Shengdana (Peanut) Ladoo', 'chikki peanut', 'Maharashtrian', 'Sweet', 'piece', 35, 175, 5.5, 18.0, 9.2, 2.0, 0),
    F('gulab_jamun', 'Gulab Jamun (1 pc)', 'mithai sweet', 'Pan-Indian', 'Sweet', 'piece', 50, 175, 2.5, 26.0, 6.8, 0.2, 0),
    F('rasgulla', 'Rasgulla (1 pc)', 'mithai sweet', 'Pan-Indian', 'Sweet', 'piece', 50, 118, 2.4, 24.0, 1.4, 0, 0),
    F('jalebi', 'Jalebi (2 pcs)', 'mithai sweet', 'Pan-Indian', 'Sweet', 'serving', 60, 210, 1.5, 34.0, 7.5, 0.3, 0),
    F('ice_cream_scoop', 'Ice Cream (1 Scoop)', 'amul vanilla chocolate', 'Brands', 'Sweet', 'scoop', 65, 145, 2.4, 16.0, 8.0, 0, 0),
    F('cornetto', 'Cornetto / Cone Ice Cream', 'kwality walls cone', 'Brands', 'Sweet', 'piece', 110, 250, 3.8, 30.0, 13.0, 0.6, 0),
    F('kulfi', 'Malai Kulfi (1 Stick)', 'ice cream stick', 'Pan-Indian', 'Sweet', 'piece', 60, 155, 3.2, 18.0, 7.8, 0, 0),

    // === FRUITS ===
    F('banana', 'Banana (Medium)', 'kela kele', 'Fitness', 'Fruit', 'piece', 118, 105, 1.3, 27.0, 0.4, 3.1, 0),
    F('apple', 'Apple (Medium)', 'seb safarchand', 'Fitness', 'Fruit', 'piece', 150, 78, 0.4, 21.0, 0.2, 3.6, 0),
    F('mango', 'Mango / Alphanso (1 Bowl)', 'aam hapus', 'Maharashtrian', 'Fruit', 'bowl', 165, 99, 1.4, 25.0, 0.6, 2.6, 0),
    F('papaya', 'Papaya (1 Bowl)', 'papai', 'Fitness', 'Fruit', 'bowl', 150, 65, 0.7, 16.0, 0.4, 2.5, 0),
    F('watermelon', 'Watermelon (1 Bowl)', 'tarbuj kalingad', 'Fitness', 'Fruit', 'bowl', 150, 46, 0.9, 11.5, 0.2, 0.6, 0),
    F('guava', 'Guava / Peru (1 Medium)', 'peru amrood', 'Fitness', 'Fruit', 'piece', 100, 68, 2.6, 14.3, 1.0, 5.4, 0),
    F('pomegranate', 'Pomegranate / Dalimb (1 katori)', 'anar', 'Fitness', 'Fruit', 'katori', 100, 83, 1.7, 19.0, 1.2, 4.0, 0),
    F('orange', 'Orange / Mosambi (1 pc)', 'santra', 'Fitness', 'Fruit', 'piece', 130, 62, 1.2, 15.4, 0.2, 3.1, 0),
    F('grapes', 'Grapes / Draksha (1 katori)', 'angoor nashik', 'Maharashtrian', 'Fruit', 'katori', 100, 69, 0.7, 18.0, 0.2, 0.9, 0),

    // === FITNESS & RECIPE INGREDIENTS ===
    // === BASIC HYDRATION, MILK & DAIRY ===
    F('water', 'Plain Water (1 Glass)', 'pani paani drinking water h2o', 'Basic', 'Drink', 'glass', 250, 0, 0, 0, 0, 0, 0),
    F('water_bottle', 'Plain Water (1 Litre Bottle)', 'pani bottle 1l 1000ml', 'Basic', 'Drink', 'bottle', 1000, 0, 0, 0, 0, 0, 0),
    F('nimbu_pani', 'Nimbu Pani / Lemon Water (Salted)', 'shikanji lime water', 'Basic', 'Drink', 'glass', 250, 15, 0.2, 4.0, 0, 0.2, 0),
    F('nimbu_pani_sw', 'Nimbu Pani / Shikanji (Sweet)', 'lemonade lime juice sugar', 'Basic', 'Drink', 'glass', 250, 85, 0.2, 22.0, 0, 0.2, 0),
    F('electrolyte_ors', 'Electrolyte / ORS / Glucon-D', 'ors glucose drink hydration', 'Basic', 'Drink', 'glass', 250, 55, 0, 14.0, 0, 0, 0),
    F('milk_plain', 'Plain Milk (Home / Regular)', 'doodh dudh milk', 'Basic', 'Dairy', 'glass', 250, 155, 7.8, 12.0, 8.2, 0, 0),
    F('milk_100ml', 'Plain Milk (100 ml)', 'doodh dudh milk recipe', 'Basic', 'Dairy', 'cup', 100, 62, 3.1, 4.8, 3.3, 0, 0),
    F('haldi_doodh', 'Haldi Doodh / Turmeric Milk', 'golden milk warm milk', 'Basic', 'Dairy', 'glass', 250, 165, 7.8, 13.0, 8.5, 0.3, 0),
    F('almond_milk', 'Almond Milk (Unsweetened)', 'vegan milk plant milk', 'Basic', 'Dairy', 'glass', 240, 35, 1.2, 1.0, 2.8, 0.5, 0),
    F('soy_milk', 'Soy Milk (Unsweetened)', 'soya milk vegan', 'Basic', 'Dairy', 'glass', 240, 85, 7.5, 3.5, 4.2, 1.0, 0),
    F('dahi_home', 'Plain Curd / Homemade Dahi', 'dahi curd yogurt', 'Basic', 'Dairy', 'katori', 150, 92, 5.2, 6.8, 5.0, 0, 0),
    F('taak_home', 'Homemade Buttermilk / Taak', 'taak chaas mattha', 'Basic', 'Dairy', 'glass', 200, 40, 2.0, 3.5, 2.0, 0, 0),
    F('lassi_plain', 'Plain Lassi (Unsweetened)', 'lassi curd drink', 'Basic', 'Drink', 'glass', 250, 110, 5.5, 7.5, 6.2, 0, 0),
    F('chai_no_sugar', 'Milk Tea / Chai (No Sugar)', 'chaha tea', 'Basic', 'Drink', 'cup', 120, 42, 1.8, 3.2, 2.0, 0, 0),
    F('coffee_milk', 'Coffee with Milk (No Sugar)', 'milk coffee filter coffee', 'Basic', 'Drink', 'cup', 150, 58, 2.8, 4.4, 2.8, 0, 0),
    F('green_tea', 'Green Tea / Black Tea (No Sugar)', 'herbal tea', 'Basic', 'Drink', 'cup', 200, 2, 0, 0.4, 0, 0, 0),
    F('bournvita_milk', 'Milk + Bournvita / Horlicks', 'chocolate milk', 'Basic', 'Drink', 'glass', 250, 215, 8.8, 27.5, 8.5, 0.4, 0),
    // === RECIPE BASICS & EVERYDAY DISHES ===
    F('ghee_tsp', 'Ghee / Tup (1 tsp)', 'tup clarified butter', 'Basic', 'Ingredient', 'tsp', 5, 45, 0, 0, 5.0, 0, 0),
    F('oil_tsp', 'Cooking Oil (1 tsp)', 'tel sunflower mustard olive', 'Basic', 'Ingredient', 'tsp', 5, 45, 0, 0, 5.0, 0, 0),
    F('jaggery', 'Jaggery / Gud (1 tbsp)', 'gul gud', 'Basic', 'Ingredient', 'tbsp', 20, 76, 0.1, 19.5, 0, 0, 0),
    F('oats_cup', 'Rolled Oats (1/2 Cup / 40g)', 'oats bowl dry', 'Fitness', 'Ingredient', 'serving', 40, 152, 5.2, 26.8, 2.8, 4.0, 0),
    F('roasted_peanuts', 'Roasted Peanuts / Shengdana', 'moongfali groundnut', 'Maharashtrian', 'Ingredient', 'tbsp', 15, 88, 3.8, 2.6, 7.4, 1.3, 0),
    F('egg_omelette', 'Omelette (2 Eggs, home oil)', 'anda omlette', 'Fitness', 'Eggetarian', 'plate', 110, 200, 12.8, 1.5, 15.6, 0, 1),
    F('egg_bhurji', 'Egg Bhurji (2 Eggs)', 'anda bhurji scrambled', 'Pan-Indian', 'Eggetarian', 'plate', 130, 225, 13.2, 4.0, 17.2, 0.8, 1),
    F('veg_sandwich', 'Veg Chutney Sandwich (2 slices)', 'bread sandwich', 'Maharashtrian', 'Breakfast', 'serving', 140, 220, 6.2, 34.0, 6.5, 3.2, 0),
    F('cheese_sandwich', 'Veg Cheese Toast Sandwich', 'grilled sandwich', 'Maharashtrian', 'Street', 'serving', 165, 335, 11.0, 36.0, 16.5, 3.2, 0),
    F('curd_rice', 'Curd Rice / Dahi Bhaat', 'dahi bhat south indian', 'Pan-Indian', 'Home', 'bowl', 220, 255, 7.2, 38.0, 7.8, 1.0, 0),
    F('jeera_rice', 'Jeera Rice', 'cumin rice bhat', 'Pan-Indian', 'Home', 'katori', 150, 235, 4.2, 42.0, 5.2, 0.8, 1),
    // === BASIC HYDRATION, MILK & DAIRY ===
    F('water', 'Plain Water (1 Glass)', 'pani paani drinking water h2o', 'Basic', 'Drink', 'glass', 250, 0, 0, 0, 0, 0, 0),
    F('water_bottle', 'Plain Water (1 Litre Bottle)', 'pani bottle 1l 1000ml', 'Basic', 'Drink', 'bottle', 1000, 0, 0, 0, 0, 0, 0),
    F('nimbu_pani', 'Nimbu Pani / Lemon Water (Salted)', 'shikanji lime water', 'Basic', 'Drink', 'glass', 250, 15, 0.2, 4.0, 0, 0.2, 0),
    F('nimbu_pani_sw', 'Nimbu Pani / Shikanji (Sweet)', 'lemonade lime juice sugar', 'Basic', 'Drink', 'glass', 250, 85, 0.2, 22.0, 0, 0.2, 0),
    F('electrolyte_ors', 'Electrolyte / ORS / Glucon-D', 'ors glucose drink hydration', 'Basic', 'Drink', 'glass', 250, 55, 0, 14.0, 0, 0, 0),
    F('milk_plain', 'Plain Milk (Home / Regular)', 'doodh dudh milk', 'Basic', 'Dairy', 'glass', 250, 155, 7.8, 12.0, 8.2, 0, 0),
    F('milk_100ml', 'Plain Milk (100 ml)', 'doodh dudh milk recipe', 'Basic', 'Dairy', 'cup', 100, 62, 3.1, 4.8, 3.3, 0, 0),
    F('haldi_doodh', 'Haldi Doodh / Turmeric Milk', 'golden milk warm milk', 'Basic', 'Dairy', 'glass', 250, 165, 7.8, 13.0, 8.5, 0.3, 0),
    F('almond_milk', 'Almond Milk (Unsweetened)', 'vegan milk plant milk', 'Basic', 'Dairy', 'glass', 240, 35, 1.2, 1.0, 2.8, 0.5, 0),
    F('soy_milk', 'Soy Milk (Unsweetened)', 'soya milk vegan', 'Basic', 'Dairy', 'glass', 240, 85, 7.5, 3.5, 4.2, 1.0, 0),
    F('dahi_home', 'Plain Curd / Homemade Dahi', 'dahi curd yogurt', 'Basic', 'Dairy', 'katori', 150, 92, 5.2, 6.8, 5.0, 0, 0),
    F('taak_home', 'Homemade Buttermilk / Taak', 'taak chaas mattha', 'Basic', 'Dairy', 'glass', 200, 40, 2.0, 3.5, 2.0, 0, 0),
    F('lassi_plain', 'Plain Lassi (Unsweetened)', 'lassi curd drink', 'Basic', 'Drink', 'glass', 250, 110, 5.5, 7.5, 6.2, 0, 0),
    F('chai_no_sugar', 'Milk Tea / Chai (No Sugar)', 'chaha tea', 'Basic', 'Drink', 'cup', 120, 42, 1.8, 3.2, 2.0, 0, 0),
    F('coffee_milk', 'Coffee with Milk (No Sugar)', 'milk coffee filter coffee', 'Basic', 'Drink', 'cup', 150, 58, 2.8, 4.4, 2.8, 0, 0),
    F('green_tea', 'Green Tea / Black Tea (No Sugar)', 'herbal tea', 'Basic', 'Drink', 'cup', 200, 2, 0, 0.4, 0, 0, 0),
    F('bournvita_milk', 'Milk + Bournvita / Horlicks', 'chocolate milk', 'Basic', 'Drink', 'glass', 250, 215, 8.8, 27.5, 8.5, 0.4, 0),
    // === RECIPE BASICS & EVERYDAY DISHES ===
    F('ghee_tsp', 'Ghee / Tup (1 tsp)', 'tup clarified butter', 'Basic', 'Ingredient', 'tsp', 5, 45, 0, 0, 5.0, 0, 0),
    F('oil_tsp', 'Cooking Oil (1 tsp)', 'tel sunflower mustard olive', 'Basic', 'Ingredient', 'tsp', 5, 45, 0, 0, 5.0, 0, 0),
    F('jaggery', 'Jaggery / Gud (1 tbsp)', 'gul gud', 'Basic', 'Ingredient', 'tbsp', 20, 76, 0.1, 19.5, 0, 0, 0),
    F('oats_cup', 'Rolled Oats (1/2 Cup / 40g)', 'oats bowl dry', 'Fitness', 'Ingredient', 'serving', 40, 152, 5.2, 26.8, 2.8, 4.0, 0),
    F('roasted_peanuts', 'Roasted Peanuts / Shengdana', 'moongfali groundnut', 'Maharashtrian', 'Ingredient', 'tbsp', 15, 88, 3.8, 2.6, 7.4, 1.3, 0),
    F('egg_omelette', 'Omelette (2 Eggs, home oil)', 'anda omlette', 'Fitness', 'Eggetarian', 'plate', 110, 200, 12.8, 1.5, 15.6, 0, 1),
    F('egg_bhurji', 'Egg Bhurji (2 Eggs)', 'anda bhurji scrambled', 'Pan-Indian', 'Eggetarian', 'plate', 130, 225, 13.2, 4.0, 17.2, 0.8, 1),
    F('veg_sandwich', 'Veg Chutney Sandwich (2 slices)', 'bread sandwich', 'Maharashtrian', 'Breakfast', 'serving', 140, 220, 6.2, 34.0, 6.5, 3.2, 0),
    F('cheese_sandwich', 'Veg Cheese Toast Sandwich', 'grilled sandwich', 'Maharashtrian', 'Street', 'serving', 165, 335, 11.0, 36.0, 16.5, 3.2, 0),
    F('curd_rice', 'Curd Rice / Dahi Bhaat', 'dahi bhat south indian', 'Pan-Indian', 'Home', 'bowl', 220, 255, 7.2, 38.0, 7.8, 1.0, 0),
    F('jeera_rice', 'Jeera Rice', 'cumin rice bhat', 'Pan-Indian', 'Home', 'katori', 150, 235, 4.2, 42.0, 5.2, 0.8, 1),
    // === BASIC HYDRATION, MILK & DAIRY ===
    F('water', 'Plain Water (1 Glass)', 'pani paani drinking water h2o', 'Basic', 'Drink', 'glass', 250, 0, 0, 0, 0, 0, 0),
    F('water_bottle', 'Plain Water (1 Litre Bottle)', 'pani bottle 1l 1000ml', 'Basic', 'Drink', 'bottle', 1000, 0, 0, 0, 0, 0, 0),
    F('nimbu_pani', 'Nimbu Pani / Lemon Water (Salted)', 'shikanji lime water', 'Basic', 'Drink', 'glass', 250, 15, 0.2, 4.0, 0, 0.2, 0),
    F('nimbu_pani_sw', 'Nimbu Pani / Shikanji (Sweet)', 'lemonade lime juice sugar', 'Basic', 'Drink', 'glass', 250, 85, 0.2, 22.0, 0, 0.2, 0),
    F('electrolyte_ors', 'Electrolyte / ORS / Glucon-D', 'ors glucose drink hydration', 'Basic', 'Drink', 'glass', 250, 55, 0, 14.0, 0, 0, 0),
    F('milk_plain', 'Plain Milk (Home / Regular)', 'doodh dudh milk', 'Basic', 'Dairy', 'glass', 250, 155, 7.8, 12.0, 8.2, 0, 0),
    F('milk_100ml', 'Plain Milk (100 ml)', 'doodh dudh milk recipe', 'Basic', 'Dairy', 'cup', 100, 62, 3.1, 4.8, 3.3, 0, 0),
    F('haldi_doodh', 'Haldi Doodh / Turmeric Milk', 'golden milk warm milk', 'Basic', 'Dairy', 'glass', 250, 165, 7.8, 13.0, 8.5, 0.3, 0),
    F('almond_milk', 'Almond Milk (Unsweetened)', 'vegan milk plant milk', 'Basic', 'Dairy', 'glass', 240, 35, 1.2, 1.0, 2.8, 0.5, 0),
    F('soy_milk', 'Soy Milk (Unsweetened)', 'soya milk vegan', 'Basic', 'Dairy', 'glass', 240, 85, 7.5, 3.5, 4.2, 1.0, 0),
    F('dahi_home', 'Plain Curd / Homemade Dahi', 'dahi curd yogurt', 'Basic', 'Dairy', 'katori', 150, 92, 5.2, 6.8, 5.0, 0, 0),
    F('taak_home', 'Homemade Buttermilk / Taak', 'taak chaas mattha', 'Basic', 'Dairy', 'glass', 200, 40, 2.0, 3.5, 2.0, 0, 0),
    F('lassi_plain', 'Plain Lassi (Unsweetened)', 'lassi curd drink', 'Basic', 'Drink', 'glass', 250, 110, 5.5, 7.5, 6.2, 0, 0),
    F('chai_no_sugar', 'Milk Tea / Chai (No Sugar)', 'chaha tea', 'Basic', 'Drink', 'cup', 120, 42, 1.8, 3.2, 2.0, 0, 0),
    F('coffee_milk', 'Coffee with Milk (No Sugar)', 'milk coffee filter coffee', 'Basic', 'Drink', 'cup', 150, 58, 2.8, 4.4, 2.8, 0, 0),
    F('green_tea', 'Green Tea / Black Tea (No Sugar)', 'herbal tea', 'Basic', 'Drink', 'cup', 200, 2, 0, 0.4, 0, 0, 0),
    F('bournvita_milk', 'Milk + Bournvita / Horlicks', 'chocolate milk', 'Basic', 'Drink', 'glass', 250, 215, 8.8, 27.5, 8.5, 0.4, 0),
    // === RECIPE BASICS & EVERYDAY DISHES ===
    F('ghee_tsp', 'Ghee / Tup (1 tsp)', 'tup clarified butter', 'Basic', 'Ingredient', 'tsp', 5, 45, 0, 0, 5.0, 0, 0),
    F('oil_tsp', 'Cooking Oil (1 tsp)', 'tel sunflower mustard olive', 'Basic', 'Ingredient', 'tsp', 5, 45, 0, 0, 5.0, 0, 0),
    F('jaggery', 'Jaggery / Gud (1 tbsp)', 'gul gud', 'Basic', 'Ingredient', 'tbsp', 20, 76, 0.1, 19.5, 0, 0, 0),
    F('oats_cup', 'Rolled Oats (1/2 Cup / 40g)', 'oats bowl dry', 'Fitness', 'Ingredient', 'serving', 40, 152, 5.2, 26.8, 2.8, 4.0, 0),
    F('roasted_peanuts', 'Roasted Peanuts / Shengdana', 'moongfali groundnut', 'Maharashtrian', 'Ingredient', 'tbsp', 15, 88, 3.8, 2.6, 7.4, 1.3, 0),
    F('egg_omelette', 'Omelette (2 Eggs, home oil)', 'anda omlette', 'Fitness', 'Eggetarian', 'plate', 110, 200, 12.8, 1.5, 15.6, 0, 1),
    F('egg_bhurji', 'Egg Bhurji (2 Eggs)', 'anda bhurji scrambled', 'Pan-Indian', 'Eggetarian', 'plate', 130, 225, 13.2, 4.0, 17.2, 0.8, 1),
    F('veg_sandwich', 'Veg Chutney Sandwich (2 slices)', 'bread sandwich', 'Maharashtrian', 'Breakfast', 'serving', 140, 220, 6.2, 34.0, 6.5, 3.2, 0),
    F('cheese_sandwich', 'Veg Cheese Toast Sandwich', 'grilled sandwich', 'Maharashtrian', 'Street', 'serving', 165, 335, 11.0, 36.0, 16.5, 3.2, 0),
    F('curd_rice', 'Curd Rice / Dahi Bhaat', 'dahi bhat south indian', 'Pan-Indian', 'Home', 'bowl', 220, 255, 7.2, 38.0, 7.8, 1.0, 0),
    F('jeera_rice', 'Jeera Rice', 'cumin rice bhat', 'Pan-Indian', 'Home', 'katori', 150, 235, 4.2, 42.0, 5.2, 0.8, 1),
    F('dry_oats', 'Rolled Oats (Dry)', 'quaker saffola oats', 'Fitness', 'Ingredient', 'tbsp', 10, 38, 1.3, 6.7, 0.7, 1.0, 0),
    F('chia_seeds', 'Chia Seeds', 'sabja seeds', 'Fitness', 'Ingredient', 'tbsp', 12, 58, 2.0, 5.0, 3.7, 4.1, 0),
    F('flax_seeds', 'Flax Seeds (Alsi)', 'javas alsi', 'Fitness', 'Ingredient', 'tbsp', 10, 53, 1.8, 2.9, 4.2, 2.7, 0),
    F('honey', 'Honey (1 tbsp)', 'madh shahad', 'Fitness', 'Ingredient', 'tbsp', 21, 64, 0.1, 17.3, 0, 0, 0),
    F('sugar', 'Sugar (1 tsp)', 'shakkar cheeni', 'Fitness', 'Ingredient', 'tsp', 5, 20, 0, 5.0, 0, 0, 0),
    F('cocoa_powder', 'Unsweetened Cocoa Powder', 'dark cocoa', 'Fitness', 'Ingredient', 'tbsp', 6, 14, 1.2, 3.4, 0.8, 2.0, 0),
    F('peanut_butter', 'Peanut Butter (Pintola/MyFitness)', 'pb', 'Fitness', 'Ingredient', 'tbsp', 16, 95, 4.5, 3.0, 8.0, 1.3, 0),
    F('dates', 'Dates / Khajoor (1 pc)', 'khajur', 'Fitness', 'Ingredient', 'piece', 8, 23, 0.2, 6.0, 0, 0.7, 0),
    F('almonds', 'Almonds / Badam (5 pcs)', 'soaked almonds', 'Fitness', 'Ingredient', 'serving', 7, 42, 1.5, 1.5, 3.6, 0.9, 0),
    F('walnuts', 'Walnuts / Akhrot (2 halves)', 'walnut', 'Fitness', 'Ingredient', 'serving', 8, 52, 1.2, 1.1, 5.2, 0.5, 0),
    F('superyou_protein', 'SuperYou Yeast Protein', 'protein shake scoop', 'Fitness', 'Supplement', 'scoop', 33, 125, 24.0, 3.5, 1.5, 0.5, 0),
    F('plant_protein', 'GNC Plant Protein', 'vegan protein scoop', 'Fitness', 'Supplement', 'scoop', 35, 130, 24.0, 4.0, 1.8, 1.0, 0),
    F('whey_protein', 'Whey Protein (1 scoop)', 'isolate concentrate', 'Fitness', 'Supplement', 'scoop', 32, 120, 24.0, 3.0, 1.5, 0, 0),
    F('soya_chunks', 'Soya Chunks (50g dry cooked)', 'soya badi air fryer', 'Fitness', 'Home', 'katori', 140, 175, 26.0, 16.0, 0.5, 6.5, 1),
    F('boiled_egg', 'Boiled Egg (Whole)', 'anda eggs', 'Fitness', 'Eggetarian', 'piece', 50, 78, 6.3, 0.6, 5.3, 0, 0),
    F('egg_white', 'Egg White (Boiled)', 'anda white', 'Fitness', 'Eggetarian', 'piece', 33, 17, 3.6, 0.2, 0.1, 0, 0),
    F('chicken_breast', 'Grilled Chicken Breast', 'lean chicken', 'Fitness', 'Non-Veg', 'serving', 100, 165, 31.0, 0, 3.6, 0, 1),
    F('roasted_chana', 'Roasted Chana', 'futana bhuna chana', 'Maharashtrian', 'Snack', 'katori', 40, 145, 8.5, 23.0, 2.0, 5.0, 0),
    F('makhana', 'Roasted Makhana', 'fox nuts', 'Fitness', 'Snack', 'cup', 30, 105, 2.9, 22.0, 0.3, 2.0, 1),
    F('overnight_oats', 'Overnight Oats (Standard)', 'oats chia pb', 'Fitness', 'Breakfast', 'bowl', 250, 310, 14.0, 45.0, 7.5, 6.5, 0),

    // === THALIS ===
    F('maha_thali', 'Maharashtrian Home Thali', '2 chapati varan bhat sabzi dahi', 'Maharashtrian', 'Thali', 'plate', 590, 655, 22.0, 96.0, 18.0, 13.5, 1),
    F('high_pro_thali', 'High-Protein Fitness Thali', '2 chapati soya dal salad taak', 'Fitness', 'Thali', 'plate', 690, 595, 44.0, 76.0, 10.5, 18.0, 1)
  ];

  var DEFAULT_FAVORITES = ['overnight_oats', 'soya_chunks', 'superyou_protein', 'chapati', 'moong_varan', 'boiled_egg'];
  var MEAL_SLOTS = [
    { id: 'morning', label: 'Early Morning', hint: 'Chai, almonds, pre-workout' },
    { id: 'breakfast', label: 'Breakfast', hint: 'Oats, poha, idli, upma' },
    { id: 'lunch', label: 'Lunch', hint: 'Chapati, dal, sabzi, rice, curd' },
    { id: 'snack', label: 'Evening Snack', hint: 'Momos, burger, biscuits, namkeen' },
    { id: 'dinner', label: 'Dinner', hint: 'Light meal, eggs, protein shake' }
  ];

  function mountRoot() { return document.getElementById('wtAppRoot') || document.body; }
  function dateKeyFromDate(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function todayKey() { return dateKeyFromDate(new Date()); }

  function calcTargets(prof) {
    var h = Number(prof.heightCm) || 171, w = Number(prof.weightKg) || 78, age = Number(prof.age) || 34;
    var act = Number(prof.activity) || 1.55;
    var bmr = (10 * w) + (6.25 * h) - (5 * age) + (prof.gender === 'female' ? -161 : 5);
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
    return {
      profile: { heightCm: 171, weightKg: 78, age: 34, gender: 'male', activity: 1.55, goal: 'recomp', kcal: 2100, protein: 155, carbs: 210, fat: 60, fiber: 32 },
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
      var p = JSON.parse(raw);
      return Object.assign(defaultState(), p, {
        profile: Object.assign(defaultState().profile, p.profile || {}),
        customFoods: Array.isArray(p.customFoods) ? p.customFoods : []
      });
    } catch (e) { return defaultState(); }
  }
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }
  function allFoods() { return state.customFoods.concat(FOOD_DB); }

  function getBMI(p) {
    var h = (Number(p.heightCm) || 171) / 100, v = (Number(p.weightKg) || 78) / (h * h);
    if (v < 18.5) return { value: v.toFixed(1), status: 'Underweight', tone: 'watch', focus: 'Calorie-dense whole foods, protein, nuts', avoid: 'Skipping meals' };
    if (v >= 25) return { value: v.toFixed(1), status: 'High BMI', tone: 'over', focus: 'High protein & fiber (soya, sprouts, oats)', avoid: 'Fast food, fried namkeen, soft drinks, extra oil' };
    if (v >= 23) return { value: v.toFixed(1), status: 'Slightly Elevated', tone: 'watch', focus: 'Protein (soya, dal, eggs), oats, buttermilk', avoid: 'Burgers/fries, sugary drinks, heavy ghee tadka' };
    return { value: v.toFixed(1), status: 'Ideal', tone: 'good', focus: 'Lean protein, high fiber, steady hydration', avoid: 'Excess sugary drinks' };
  }

  function evalBadge(e, prof) {
    var ratio = e.p > 0 ? e.kcal / e.p : 999;
    if ((e.tag === 'Street' || e.tag === 'Fast Food' || e.tag === 'Namkeen' || e.tag === 'Biscuit' || e.tag === 'Chinese') && (e.f >= 10 || e.kcal >= 240)) return { tone: 'over', label: 'Over Limit' };
    if (e.f / Math.max(prof.fat, 1) > 0.28 || e.kcal / Math.max(prof.kcal, 1) > 0.34) return { tone: 'over', label: 'High Load' };
    if (ratio <= 14 || e.fib >= 4 || e.p >= 12) return { tone: 'good', label: 'Good Fit' };
    return { tone: 'watch', label: 'Watch Portion' };
  }

  function dayTotals(k) {
    var day = state.logs[k], t = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, count: 0, overItems: [] };
    if (!day) return t;
    Object.keys(day).forEach(function (sl) {
      (day[sl] || []).forEach(function (e) {
        t.kcal += e.kcal; t.p += e.p; t.c += e.c; t.f += e.f; t.fib += e.fib; t.count += 1;
        if (evalBadge(e, state.profile).tone === 'over') t.overItems.push(e.name);
      });
    });
    return t;
  }

  var state = loadState(), hooks = {}, rootEl = null;
  var activeView = 'today', activeSlot = 'breakfast', activeFilter = 'All', searchQuery = '';
  var selectedFood = null, selectedQty = 1, selectedOil = 'none', toastTimer = null;
  var drawerMode = 'search';
  var recName = '', recServings = 1, recUnit = 'bowl', recIngs = [], recSearch = '';

  function awardXP(amount, reason) {
    var today = todayKey();
    state.xp += amount;
    if (state.lastLogDate !== today) {
      var y = new Date(); y.setDate(y.getDate() - 1);
      state.streak = state.lastLogDate === dateKeyFromDate(y) ? state.streak + 1 : 1;
      state.lastLogDate = today;
    }
    var need = 150 + state.level * 75;
    while (state.xp >= need) { state.xp -= need; state.level += 1; need = 150 + state.level * 75; }
    saveState(); showToast('+' + amount + ' XP • ' + reason);
    try { window.dispatchEvent(new CustomEvent('wt:xp', { detail: { amount: amount, reason: reason, totalXP: state.xp, level: state.level, streak: state.streak } })); } catch (e) {}
    if (typeof hooks.onXP === 'function') { try { hooks.onXP({ amount: amount, reason: reason, totalXP: state.xp, level: state.level, streak: state.streak }); } catch (e) {} }
  }

  function injectStyles() {
    if (document.getElementById('ft-styles')) return;
    var s = document.createElement('style'); s.id = 'ft-styles';
    s.textContent = [
      '.ft-wrap{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--text,#e5e7eb);max-width:560px;margin:0 auto;padding:6px 4px 88px}',
      '.ft-card{background:var(--card,#111827);border:1px solid var(--border,#1f2937);border-radius:16px;padding:14px;margin-bottom:12px}',
      '.ft-subnav{display:flex;gap:6px;background:var(--bg2,#0f172a);border:1px solid var(--border,#1f2937);border-radius:12px;padding:4px;margin-bottom:12px}',
      '.ft-subbtn{flex:1;padding:7px 6px;border:none;border-radius:9px;background:transparent;color:var(--muted,#9ca3af);font-size:12px;font-weight:700;cursor:pointer}',
      '.ft-subbtn.active{background:var(--green,#10b981);color:var(--btn-ink,#052e16)}',
      '.ft-toprow{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;gap:8px}',
      '.ft-pill-lvl{color:var(--green,#10b981);font-weight:800}',
      '.ft-ring-row{display:flex;align-items:center;gap:14px}',
      '.ft-ring{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;flex-shrink:0}',
      '.ft-ring-inner{width:76px;height:76px;border-radius:50%;background:var(--card,#111827);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}',
      '.ft-ring-num{font-size:18px;font-weight:800;line-height:1.05}.ft-ring-sub{font-size:10px;color:var(--muted,#9ca3af)}',
      '.ft-macros{flex:1;display:grid;gap:7px}.ft-macro-line{display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px}',
      '.ft-bar{height:6px;background:var(--bg2,#1f2937);border-radius:999px;overflow:hidden}.ft-bar>i{display:block;height:100%;border-radius:999px}',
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
      '.ft-drawer{width:100%;max-width:560px;max-height:86vh;background:var(--bg,#0b1020);border-top-left-radius:20px;border-top-right-radius:20px;border:1px solid var(--border,#1e293b);padding:14px 14px 28px;overflow-y:auto}',
      '.ft-search,.ft-in{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid var(--border,#334155);background:var(--card,#111827);color:var(--text,#f8fafc);font-size:13.5px;margin-bottom:8px}',
      '.ft-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}',
      '.ft-chip{padding:5px 10px;border-radius:999px;font-size:11px;border:1px solid var(--border,#334155);background:var(--card,#111827);color:var(--text,#cbd5e1);cursor:pointer;font-weight:600}',
      '.ft-chip.active{background:var(--green,#10b981);color:var(--btn-ink,#052e16);border-color:var(--green,#10b981)}',
      '.ft-food-row{display:flex;justify-content:space-between;align-items:center;padding:10px;border:1px solid var(--border,#1f2937);border-radius:10px;margin-bottom:7px;cursor:pointer;background:var(--card,#111827)}',
      '.ft-save-btn{width:100%;padding:12px;border-radius:12px;border:none;background:var(--green,#10b981);color:var(--btn-ink,#052e16);font-size:14px;font-weight:800;cursor:pointer;margin-top:10px}',
      '.ft-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '.ft-qty-sm{width:54px;padding:4px 6px;border-radius:7px;border:1px solid var(--border,#334155);background:var(--bg2,#0f172a);color:var(--text,#f8fafc);font-size:12px;text-align:center}',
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
    if (!t) { t = document.createElement('div'); t.id = 'ft-toast'; t.className = 'ft-toast'; mountRoot().appendChild(t); }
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
    awardXP(totalItems <= 4 ? (food.tag === 'Thali' || food.tag === 'Recipe' ? 35 : 25) : 10, 'Logged ' + food.name);
    render();
  }

  function removeEntry(slotId, uid) {
    var day = ensureDayLog(todayKey());
    day[slotId] = day[slotId].filter(function (e) { return e.uid !== uid; });
    saveState(); render();
  }

  function openDrawer(slotId, mode) {
    activeSlot = slotId || activeSlot; drawerMode = mode || 'search';
    selectedFood = null; selectedQty = 1; selectedOil = 'none';
    if (drawerMode === 'recipe' && !recName) { recIngs = []; recServings = 1; recUnit = 'bowl'; recSearch = ''; }
    renderDrawer();
    document.getElementById('ft-overlay').classList.add('open');
  }
  function closeDrawer() { var o = document.getElementById('ft-overlay'); if (o) o.classList.remove('open'); }

  function recipeTotals() {
    var t = { grams: 0, kcal: 0, p: 0, c: 0, f: 0, fib: 0 };
    recIngs.forEach(function (ri) {
      t.grams += ri.food.grams * ri.qty;
      t.kcal += ri.food.kcal * ri.qty;
      t.p += ri.food.p * ri.qty; t.c += ri.food.c * ri.qty;
      t.f += ri.food.f * ri.qty; t.fib += ri.food.fib * ri.qty;
    });
    return t;
  }

  function renderDrawer() {
    var ov = document.getElementById('ft-overlay');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'ft-overlay'; ov.className = 'ft-overlay';
      ov.onclick = function (e) { if (e.target === ov) closeDrawer(); };
      mountRoot().appendChild(ov);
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
        '<select class="ft-in" id="fg-act"><option value="1.2"' + (p.activity == 1.2 ? ' selected' : '') + '>Sedentary</option><option value="1.375"' + (p.activity == 1.375 ? ' selected' : '') + '>Light (1-3d/wk)</option><option value="1.55"' + (!p.activity || p.activity == 1.55 ? ' selected' : '') + '>Moderate / Gym 5-6x</option><option value="1.725"' + (p.activity == 1.725 ? ' selected' : '') + '>Very Active</option></select>' +
        '<button class="ft-save-btn" id="fg-save">Auto-Calculate &amp; Save Targets</button></div>';
      ov.querySelector('#ft-close').onclick = closeDrawer;
      ov.querySelector('#fg-save').onclick = function () {
        var np = { heightCm: +ov.querySelector('#fg-h').value || 171, weightKg: +ov.querySelector('#fg-w').value || 78, age: +ov.querySelector('#fg-a').value || 34, goal: ov.querySelector('#fg-g').value, activity: +ov.querySelector('#fg-act').value || 1.55 };
        state.profile = Object.assign(state.profile, np, calcTargets(np));
        saveState(); closeDrawer(); render();
        showToast('Targets updated: ' + state.profile.kcal + ' kcal • ' + state.profile.protein + 'g P');
      };
      return;
    }

    if (drawerMode === 'recipe') {
      var rt = recipeTotals(), srv = Math.max(1, Number(recServings) || 1);
      var rq = recSearch.trim().toLowerCase();
      var matches = rq ? allFoods().filter(function (f) { return f.tag !== 'Recipe' && (f.name.toLowerCase().indexOf(rq) !== -1 || (f.aliases || '').toLowerCase().indexOf(rq) !== -1); }).slice(0, 8) : [];
      ov.innerHTML = '<div class="ft-drawer">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><button class="ft-chip" id="ft-back">&larr; Search</button><strong style="font-size:14px;">Recipe Builder</strong><button class="ft-del" id="ft-close">&times;</button></div>' +
        '<input class="ft-in" id="fr-name" placeholder="Recipe name (e.g. My Overnight Oats / Protein Shake)" value="' + recName.replace(/"/g, '&quot;') + '">' +
        '<div class="ft-grid2">' +
        '<div><label style="font-size:10px;color:var(--muted);">Servings (yield)</label><input class="ft-in" id="fr-srv" type="number" min="1" value="' + srv + '"></div>' +
        '<div><label style="font-size:10px;color:var(--muted);">Unit name</label><input class="ft-in" id="fr-unit" value="' + recUnit + '" placeholder="bowl / glass"></div>' +
        '</div>' +
        '<div class="ft-card" style="padding:10px;margin-bottom:10px;background:var(--bg2,#0f172a);">' +
        '<div style="font-size:11px;font-weight:700;color:var(--green,#10b981);margin-bottom:4px;">Per ' + recUnit + ' (' + Math.round(rt.grams / srv) + 'g) — Live Total</div>' +
        '<div style="display:flex;justify-content:space-between;font-size:12px;"><strong>' + Math.round(rt.kcal / srv) + ' kcal</strong><span>P ' + (rt.p / srv).toFixed(1) + 'g</span><span>C ' + (rt.c / srv).toFixed(1) + 'g</span><span>F ' + (rt.f / srv).toFixed(1) + 'g</span><span>Fib ' + (rt.fib / srv).toFixed(1) + 'g</span></div></div>' +
        (recIngs.length ? '<div style="margin-bottom:10px;">' + recIngs.map(function (ri, idx) {
          return '<div class="ft-entry"><div><strong style="font-size:12px;">' + ri.food.name.split(' (')[0] + '</strong><div style="font-size:10px;color:var(--muted);">' + Math.round(ri.food.kcal * ri.qty) + ' kcal • P ' + (ri.food.p * ri.qty).toFixed(1) + 'g</div></div>' +
            '<div style="display:flex;align-items:center;gap:4px;"><input class="ft-qty-sm" data-ri="' + idx + '" type="number" step="0.5" min="0.5" value="' + ri.qty + '"><span style="font-size:10px;color:var(--muted);">' + ri.food.unit + '</span><button class="ft-del" data-rdel="' + idx + '">&times;</button></div></div>';
        }).join('') + '</div>' : '<div style="font-size:11.5px;color:var(--muted);margin-bottom:8px;">Search below to add ingredients (oats, milk, chia, protein, banana, peanut butter...).</div>') +
        '<input class="ft-search" id="fr-q" placeholder="Add ingredient (type oats, milk, chia, banana...)" value="' + recSearch.replace(/"/g, '&quot;') + '">' +
        matches.map(function (m) {
          return '<div class="ft-food-row" data-radd="' + m.id + '"><div><div style="font-size:12.5px;font-weight:600;">' + m.name + '</div><div style="font-size:10.5px;color:var(--muted);">1 ' + m.unit + ' • ' + m.kcal + ' kcal • P ' + m.p + 'g</div></div><strong style="color:var(--green);">+ Add</strong></div>';
        }).join('') +
        '<button class="ft-save-btn" id="fr-save">Save Recipe, Favorite &amp; Log (+35 XP)</button></div>';

      ov.querySelector('#ft-back').onclick = function () { drawerMode = 'search'; renderDrawer(); };
      ov.querySelector('#ft-close').onclick = closeDrawer;
      ov.querySelector('#fr-name').oninput = function (e) { recName = e.target.value; };
      ov.querySelector('#fr-unit').oninput = function (e) { recUnit = e.target.value || 'serving'; };
      ov.querySelector('#fr-srv').onchange = function (e) { recServings = Math.max(1, +e.target.value || 1); renderDrawer(); };
      ov.querySelector('#fr-q').oninput = function (e) { recSearch = e.target.value; renderDrawer(); var el = document.getElementById('fr-q'); el.focus(); el.setSelectionRange(recSearch.length, recSearch.length); };
      ov.querySelectorAll('[data-radd]').forEach(function (r) { r.onclick = function () {
        var f = allFoods().find(function (x) { return x.id === r.dataset.radd; });
        if (f) { recIngs.push({ food: f, qty: 1 }); recSearch = ''; renderDrawer(); }
      }; });
      ov.querySelectorAll('[data-ri]').forEach(function (inp) { inp.onchange = function () {
        recIngs[+inp.dataset.ri].qty = Math.max(0.25, +inp.value || 1); renderDrawer();
      }; });
      ov.querySelectorAll('[data-rdel]').forEach(function (b) { b.onclick = function () {
        recIngs.splice(+b.dataset.rdel, 1); renderDrawer();
      }; });
      ov.querySelector('#fr-save').onclick = function () {
        var nm = recName.trim();
        if (!nm || !recIngs.length) { showToast('Enter a recipe name & at least 1 ingredient'); return; }
        var tot = recipeTotals(), s = Math.max(1, Number(recServings) || 1);
        var nf = {
          id: 'rec_' + Date.now(), name: nm, aliases: 'recipe custom ' + recIngs.map(function (i) { return i.food.name; }).join(' '),
          region: 'Recipe', tag: 'Recipe', unit: recUnit || 'serving',
          grams: Math.round(tot.grams / s), kcal: Math.round(tot.kcal / s),
          p: +(tot.p / s).toFixed(1), c: +(tot.c / s).toFixed(1),
          f: +(tot.f / s).toFixed(1), fib: +(tot.fib / s).toFixed(1), oilOpt: false,
          ingredients: recIngs.map(function (i) { return i.qty + ' ' + i.food.unit + ' ' + i.food.name.split(' (')[0]; })
        };
        state.customFoods.unshift(nf);
        if (state.favorites.indexOf(nf.id) === -1) state.favorites.unshift(nf.id);
        saveState();
        recName = ''; recIngs = []; recServings = 1; recSearch = '';
        addEntry(activeSlot, nf, 1, 'none');
        closeDrawer();
      };
      return;
    }

    if (drawerMode === 'custom') {
      ov.innerHTML = '<div class="ft-drawer">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><button class="ft-chip" id="ft-back">&larr; Search</button><strong style="font-size:14px;">Quick Custom Food</strong><button class="ft-del" id="ft-close">&times;</button></div>' +
        '<input class="ft-in" id="fc-name" placeholder="Food name (e.g. Packaged Snack)">' +
        '<div class="ft-grid2"><input class="ft-in" id="fc-unit" placeholder="Unit" value="serving"><input class="ft-in" id="fc-g" type="number" placeholder="Grams" value="100">' +
        '<input class="ft-in" id="fc-kcal" type="number" placeholder="Calories (kcal)"><input class="ft-in" id="fc-p" type="number" step="0.1" placeholder="Protein (g)">' +
        '<input class="ft-in" id="fc-c" type="number" step="0.1" placeholder="Carbs (g)"><input class="ft-in" id="fc-f" type="number" step="0.1" placeholder="Fat (g)">' +
        '<input class="ft-in" id="fc-fib" type="number" step="0.1" placeholder="Fiber (g)" value="1"></div>' +
        '<button class="ft-save-btn" id="fc-save">Save &amp; Log Food (+35 XP)</button></div>';
      ov.querySelector('#ft-back').onclick = function () { drawerMode = 'search'; renderDrawer(); };
      ov.querySelector('#ft-close').onclick = closeDrawer;
      ov.querySelector('#fc-save').onclick = function () {
        var name = (ov.querySelector('#fc-name').value || '').trim(), kcal = +ov.querySelector('#fc-kcal').value || 0;
        if (!name || kcal <= 0) { showToast('Enter food name & calories'); return; }
        var nf = { id: 'cust_' + Date.now(), name: name, aliases: 'custom', region: 'Custom', tag: 'Custom', unit: (ov.querySelector('#fc-unit').value || 'serving').trim(), grams: +ov.querySelector('#fc-g').value || 100, kcal: kcal, p: +ov.querySelector('#fc-p').value || 0, c: +ov.querySelector('#fc-c').value || 0, f: +ov.querySelector('#fc-f').value || 0, fib: +ov.querySelector('#fc-fib').value || 0, oilOpt: true };
        state.customFoods.unshift(nf); saveState(); addEntry(activeSlot, nf, 1, 'none'); closeDrawer();
      };
      return;
    }

    if (selectedFood) {
      var oil = OIL_MODIFIERS.find(function (o) { return o.id === selectedOil; }) || OIL_MODIFIERS[0];
      var kcal = Math.round(selectedFood.kcal * selectedQty + oil.kcal);
      var isFav = state.favorites.indexOf(selectedFood.id) !== -1;
      ov.innerHTML = '<div class="ft-drawer">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><button class="ft-chip" id="ft-back">&larr; Back</button><strong style="font-size:14px;">Customize Portion</strong><button class="ft-del" id="ft-close">&times;</button></div>' +
        '<div class="ft-card"><div style="display:flex;justify-content:space-between;align-items:flex-start;"><div style="font-size:15px;font-weight:700;">' + selectedFood.name + '</div><button class="ft-chip ' + (isFav ? 'active' : '') + '" id="ft-fav-tog">' + (isFav ? '★ Saved' : '☆ Fav') + '</button></div>' +
        '<div style="font-size:11px;color:var(--muted);margin-top:2px;">' + selectedFood.region + ' • ' + Math.round(selectedFood.grams * selectedQty) + ' g' + (selectedFood.ingredients ? '<br>' + selectedFood.ingredients.join(', ') : '') + '</div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:10px;font-size:12px;"><span><strong style="color:var(--green);">' + kcal + '</strong> kcal</span><span>P ' + (selectedFood.p * selectedQty).toFixed(1) + 'g</span><span>C ' + (selectedFood.c * selectedQty).toFixed(1) + 'g</span><span>F ' + (selectedFood.f * selectedQty + oil.fat).toFixed(1) + 'g</span><span>Fib ' + (selectedFood.fib * selectedQty).toFixed(1) + 'g</span></div></div>' +
        '<div style="font-size:12px;color:var(--muted);margin-bottom:6px;">Quantity:</div><div class="ft-chips">' +
        [0.5, 1, 1.5, 2, 3, 4].map(function (q) { return '<button class="ft-chip ' + (selectedQty === q ? 'active' : '') + '" data-q="' + q + '">' + q + ' ' + selectedFood.unit + '</button>'; }).join('') +
        '</div>' + (selectedFood.oilOpt ? '<div style="font-size:12px;color:var(--muted);margin:10px 0 6px;">Oil / Ghee Modifier:</div><div class="ft-chips">' + OIL_MODIFIERS.map(function (o) { return '<button class="ft-chip ' + (selectedOil === o.id ? 'active' : '') + '" data-o="' + o.id + '">' + o.label + '</button>'; }).join('') + '</div>' : '') +
        '<button class="ft-save-btn" id="ft-save">Add to ' + MEAL_SLOTS.find(function (s) { return s.id === activeSlot; }).label + ' (+25 XP)</button></div>';
      ov.querySelector('#ft-back').onclick = function () { selectedFood = null; renderDrawer(); };
      ov.querySelector('#ft-close').onclick = closeDrawer;
      ov.querySelector('#ft-fav-tog').onclick = function () {
        var i = state.favorites.indexOf(selectedFood.id);
        if (i === -1) state.favorites.unshift(selectedFood.id); else state.favorites.splice(i, 1);
        saveState(); renderDrawer(); render();
      };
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
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong style="font-size:15px;">Add to ' + MEAL_SLOTS.find(function (s) { return s.id === activeSlot; }).label + '</strong><div style="display:flex;gap:5px;align-items:center;"><button class="ft-chip" id="ft-new-rec">+ Recipe</button><button class="ft-chip" id="ft-new-custom">+ Food</button><button class="ft-del" id="ft-close">&times;</button></div></div>' +
      '<input class="ft-search" id="ft-q" placeholder="Search momos, mcd, dominos, kfc, subway, parle-g, haldiram..." value="' + searchQuery.replace(/"/g, '&quot;') + '">' +
      '<div class="ft-chips">' + ['All', 'Recipe', 'Fast Food', 'Street', 'Chinese', 'Maharashtrian', 'Biscuit', 'Namkeen', 'Packaged', 'Dairy', 'Drink', 'Sweet', 'Fruit', 'Fitness', 'Thali'].map(function (fl) { return '<button class="ft-chip ' + (activeFilter === fl ? 'active' : '') + '" data-fl="' + fl + '">' + fl + '</button>'; }).join('') + '</div>' +
      '<div>' + (list.map(function (f) { return '<div class="ft-food-row" data-fid="' + f.id + '"><div><div style="font-size:13px;font-weight:600;">' + f.name + '</div><div style="font-size:11px;color:var(--muted);">1 ' + f.unit + ' (' + f.grams + 'g) • P ' + f.p + 'g • C ' + f.c + 'g • F ' + f.f + 'g</div></div><strong style="color:var(--green);font-size:13px;">' + f.kcal + '</strong></div>'; }).join('') || '<div style="text-align:center;color:var(--muted);padding:20px;font-size:13px;">No match. Tap <b>+ Recipe</b> or <b>+ Food</b> above.</div>') + '</div></div>';
    ov.querySelector('#ft-close').onclick = closeDrawer;
    ov.querySelector('#ft-new-rec').onclick = function () { drawerMode = 'recipe'; renderDrawer(); };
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
      var k = dateKeyFromDate(d), t = dayTotals(k), lbl = names[d.getDay()] + ' ' + d.getDate();
      days.push({ lbl: lbl, k: k, t: t });
      if (t.count > 0) {
        loggedDays++; sumK += t.kcal; sumP += t.p;
        var score = (t.kcal <= prof.kcal * 1.05 ? 1 : 0) + (t.p >= prof.protein * 0.8 ? 1 : 0);
        if (!bestDay || score > bestDay.score || (score === bestDay.score && t.p > bestDay.t.p)) bestDay = { lbl: lbl, t: t, score: score };
        if (!worstDay || t.kcal > worstDay.t.kcal) worstDay = { lbl: lbl, t: t };
      }
    }
    return '<div class="ft-kpi-grid">' +
      '<div class="ft-kpi"><small>7-Day Avg Calories</small><strong>' + (loggedDays ? Math.round(sumK / loggedDays) : 0) + ' kcal</strong></div>' +
      '<div class="ft-kpi"><small>7-Day Avg Protein</small><strong style="color:var(--green);">' + (loggedDays ? Math.round(sumP / loggedDays) : 0) + ' g</strong></div>' +
      '<div class="ft-kpi"><small>Days Logged</small><strong>' + loggedDays + ' / 7</strong></div>' +
      '<div class="ft-kpi"><small>Best Day</small><strong style="font-size:14px;">' + (bestDay ? bestDay.lbl : '—') + '</strong></div></div>' +
      '<div class="ft-card"><div style="font-size:13px;font-weight:800;margin-bottom:10px;">Daily Calories vs Target (' + prof.kcal + ' kcal)</div>' +
      days.map(function (x) {
        var pct = Math.min(100, Math.round((x.t.kcal / Math.max(prof.kcal, 1)) * 100));
        var col = x.t.count === 0 ? '#334155' : x.t.kcal > prof.kcal * 1.08 ? '#ef4444' : x.t.p >= prof.protein * 0.75 ? '#10b981' : '#f59e0b';
        return '<div class="ft-wbar-row"><span class="ft-wbar-lbl">' + x.lbl + '</span><div class="ft-wbar-track"><div class="ft-wbar-fill" style="width:' + pct + '%;background:' + col + ';"></div></div><span class="ft-wbar-val">' + (x.t.count ? x.t.kcal + ' / ' + Math.round(x.t.p) + 'gP' : 'No log') + '</span></div>';
      }).join('') + '<div style="font-size:11px;color:var(--muted);margin-top:8px;">🟢 On target &amp; high protein • 🟡 Watch protein • 🔴 Over calorie limit</div></div>' +
      (worstDay && worstDay.t.kcal > prof.kcal ? '<div class="ft-card" style="border-left:3px solid #ef4444;"><strong style="font-size:12.5px;">Highest Calorie Day: ' + worstDay.lbl + ' (' + worstDay.t.kcal + ' kcal)</strong><div style="font-size:11.5px;color:var(--muted);margin-top:3px;">Over-limit items: ' + (worstDay.t.overItems.join(', ') || 'Combined portions exceeded budget') + '</div></div>' : '');
  }

  function renderMonthView(prof) {
    var logged = 0, onTarget = 0, overDays = 0, itemStats = {};
    for (var i = 29; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var k = dateKeyFromDate(d), t = dayTotals(k);
      if (t.count > 0) {
        logged++; if (t.kcal <= prof.kcal * 1.05) onTarget++; else overDays++;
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
    return '<div class="ft-kpi-grid">' +
      '<div class="ft-kpi"><small>30-Day Adherence</small><strong style="color:var(--green);">' + (logged ? Math.round((onTarget / logged) * 100) : 0) + '%</strong></div>' +
      '<div class="ft-kpi"><small>Logged Days</small><strong>' + logged + ' / 30</strong></div>' +
      '<div class="ft-kpi"><small>Productive Days</small><strong style="color:var(--green);">' + onTarget + '</strong></div>' +
      '<div class="ft-kpi"><small>Over-Limit Days</small><strong style="color:#f87171;">' + overDays + '</strong></div></div>' +
      '<div class="ft-card"><div style="font-size:13px;font-weight:800;margin-bottom:8px;">Top Protein Contributors (30d)</div>' +
      (topPro.map(function (x) { return '<div class="ft-entry"><span>' + x.name + ' <small style="color:var(--muted);">(' + x.count + 'x)</small></span><strong style="color:var(--green);">' + Math.round(x.p) + 'g P</strong></div>'; }).join('') || '<div style="font-size:12px;color:var(--muted);">Log meals to see your monthly protein leaders.</div>') + '</div>' +
      '<div class="ft-card"><div style="font-size:13px;font-weight:800;margin-bottom:8px;">Top Calorie Sources (30d)</div>' +
      (topCal.map(function (x) { return '<div class="ft-entry"><span>' + x.name + ' <small style="color:var(--muted);">(' + x.count + 'x)</small></span><strong>' + Math.round(x.kcal) + ' kcal</strong></div>'; }).join('') || '<div style="font-size:12px;color:var(--muted);">Log meals to see your top calorie contributors.</div>') + '</div>';
  }

  function render() {
    if (!rootEl) return;
    var prof = state.profile;
    var subNav = '<div class="ft-subnav">' +
      '<button class="ft-subbtn ' + (activeView === 'today' ? 'active' : '') + '" data-v="today">Today</button>' +
      '<button class="ft-subbtn ' + (activeView === 'week' ? 'active' : '') + '" data-v="week">Week</button>' +
      '<button class="ft-subbtn ' + (activeView === 'month' ? 'active' : '') + '" data-v="month">Month</button></div>';

    var body = '';
    if (activeView === 'week') body = renderWeekView(prof);
    else if (activeView === 'month') body = renderMonthView(prof);
    else {
      var day = ensureDayLog(todayKey()), tot = dayTotals(todayKey());
      var rem = prof.kcal - tot.kcal, isOver = rem < 0;
      var pct = Math.min(100, Math.round((tot.kcal / Math.max(prof.kcal, 1)) * 100));
      var rc = isOver ? '#ef4444' : '#10b981', bmi = getBMI(prof);
      var mRow = function (lbl, v, g, col) {
        return '<div><div class="ft-macro-line"><span>' + lbl + '</span><span style="color:' + (v > g ? '#f87171' : 'var(--text)') + ';">' + Math.round(v) + '/' + g + 'g' + (v > g ? ' (+' + Math.round(v - g) + ')' : '') + '</span></div><div class="ft-bar"><i style="width:' + Math.min(100, Math.round((v / Math.max(g, 1)) * 100)) + '%;background:' + (v > g ? '#ef4444' : col) + ';"></i></div></div>';
      };

      body = '<div class="ft-card">' +
        '<div class="ft-toprow"><span class="ft-pill-lvl">🔥 ' + state.streak + 'd Fuel Streak • LVL ' + state.level + '</span><div style="display:flex;gap:5px;"><button class="ft-chip" id="ft-open-rec">+ Recipe</button><button class="ft-chip" id="ft-open-goals">⚙ Goals</button></div></div>' +
        '<div class="ft-ring-row"><div class="ft-ring" style="background:conic-gradient(' + rc + ' ' + (pct * 3.6) + 'deg, var(--bg2,#1f2937) 0deg);"><div class="ft-ring-inner"><div class="ft-ring-num" style="color:' + rc + ';">' + (isOver ? '+' + Math.abs(Math.round(rem)) : Math.round(rem)) + '</div><div class="ft-ring-sub">' + (isOver ? 'Excess kcal' : 'Left kcal') + '</div></div></div>' +
        '<div class="ft-macros">' + mRow('Protein', tot.p, prof.protein, '#10b981') + mRow('Carbs', tot.c, prof.carbs, '#38bdf8') + mRow('Fat', tot.f, prof.fat, '#f59e0b') + mRow('Fiber', tot.fib, prof.fiber, '#a78bfa') + '</div></div>' +
        '<div class="ft-bmi-chip ' + bmi.tone + '"><strong>BMI ' + bmi.value + ' (' + bmi.status + ')</strong> • Target: ' + prof.kcal + ' kcal<br><span style="color:#34d399;">Focus:</span> ' + bmi.focus + '<br><span style="color:#f87171;">Limit:</span> ' + bmi.avoid + '</div></div>' +
        '<div style="font-size:11px;color:var(--muted);margin:0 0 6px 2px;">1-Tap Favorites &amp; Recipes</div>' +
        '<div class="ft-favs">' + state.favorites.map(function (id) { var f = allFoods().find(function (x) { return x.id === id; }); return f ? '<button class="ft-fav-btn" data-fav="' + f.id + '">+ ' + f.name.split(' (')[0] + ' (' + f.kcal + ')</button>' : ''; }).join('') + '</div>' +
        '<div style="margin-top:12px;">' + MEAL_SLOTS.map(function (s) {
          var items = day[s.id] || [], sk = items.reduce(function (a, b) { return a + b.kcal; }, 0);
          return '<div class="ft-slot ' + (items.length ? 'open' : '') + '"><div class="ft-slot-head"><div><div class="ft-slot-title">' + s.label + '</div><div class="ft-slot-hint">' + (items.length ? items.length + ' item(s)' : s.hint) + '</div></div><div class="ft-slot-right"><span class="ft-slot-kcal">' + sk + ' kcal</span><button class="ft-add-btn" data-add="' + s.id + '">+</button></div></div><div class="ft-slot-body">' +
            items.map(function (e) {
              var b = evalBadge(e, prof);
              return '<div class="ft-entry"><div><strong>' + e.name + '</strong><span class="ft-badge ' + b.tone + '">' + b.label + '</span><div style="font-size:10px;color:var(--muted);">' + e.qty + ' ' + e.unit + ' (' + e.grams + 'g)' + (e.oilLabel ? ' • ' + e.oilLabel : '') + ' • P ' + e.p + 'g C ' + e.c + 'g F ' + e.f + 'g</div></div><div style="display:flex;align-items:center;gap:4px;"><strong>' + e.kcal + '</strong><button class="ft-del" data-del="' + s.id + '|' + e.uid + '">&times;</button></div></div>';
            }).join('') + '</div></div>';
        }).join('') + '</div>';
    }

    rootEl.innerHTML = '<div class="ft-wrap">' + subNav + body + '</div>';
    rootEl.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { activeView = b.dataset.v; render(); }; });
    var gb = rootEl.querySelector('#ft-open-goals'); if (gb) gb.onclick = function () { openDrawer(activeSlot, 'goals'); };
    var rb = rootEl.querySelector('#ft-open-rec'); if (rb) rb.onclick = function () { openDrawer(activeSlot, 'recipe'); };
    rootEl.querySelectorAll('[data-fav]').forEach(function (b) { b.onclick = function () { var f = allFoods().find(function (x) { return x.id === b.dataset.fav; }); if (f) addEntry(activeSlot, f, 1, 'none'); }; });
    rootEl.querySelectorAll('.ft-slot-head').forEach(function (h) { h.onclick = function (e) { if (!e.target.closest('[data-add]')) h.parentElement.classList.toggle('open'); }; });
    rootEl.querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); openDrawer(b.dataset.add, 'search'); }; });
    rootEl.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { var p = b.dataset.del.split('|'); removeEntry(p[0], p[1]); }; });
  }

  global.FuelTracker = {
    init: function (opts) {
      opts = opts || {}; injectStyles(); hooks = opts;
      rootEl = document.getElementById(opts.containerId || 'fuel-tracker-root');
      if (opts.profile && !localStorage.getItem(STORAGE_KEY)) { state.profile = Object.assign(state.profile, opts.profile); saveState(); }
      render();
    },
    setProfile: function (u) { state.profile = Object.assign(state.profile, u); saveState(); render(); },
    getState: function () { return state; }
  };
})(window);
