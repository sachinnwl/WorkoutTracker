/* Workout Tracker — Exercise Library, Splits & Presets (plan-data.js) */
const DEFAULT_UPDATE_URL = 'https://raw.githubusercontent.com/sachinnwl/WorkoutTracker/refs/heads/main/index.html';
const OTA_MANIFEST_URL = 'https://raw.githubusercontent.com/sachinnwl/Workout-Tracker-Beta/refs/heads/main/ota-manifest.json';
const APP_CHANGELOG = [
  'Official New Year 2027 Release (Android APK + iOS/Android PWA): Dual-repo ready (Beta repo for Android OTA, Main repo for universal iOS & Android PWA)',
  'Android 15/16 & iOS Safe-Area Polish: Syncs Capacitor 8 SystemBars + StatusBar, supports --safe-area-inset-* + env() + iOS date inputs & persistent storage',
  'Deep Audit Fixes: Fixed Android 14/15 rest notification icon crash, wired native file share/export for JSON & CSV in APK, and guarded Flex Card canvas gradients'
];

function isIsometricExercise(name) {
  var n = String(name || '').toLowerCase();
  if (
    n.includes('leg raise') || n.includes('knee raise') ||
    n.includes('toes-to-bar') || n.includes('toes to bar') ||
    n.includes('glute bridge') || n.includes('calf raise') ||
    n.includes('lunge') || n.includes('squat') || n.includes('row')
  ) return false;
  return (
    n.includes('plank') || n.includes('wall sit') || n.includes('hold') ||
    n.includes('dead hang') || n.includes('isometric') || n.includes('stretch') ||
    n.includes('mobility') || n.includes('foam roll') || n.includes("farmer's walk")
  );
}

function isDurationCardio(name) {
  var n = String(name || '').toLowerCase();
  return (
    n.includes('treadmill') || n.includes('stairmaster') ||
    n.includes('cycling') || n.includes('elliptical') ||
    n.includes('rowing machine') || n.includes('battle ropes')
  );
}

const EXERCISE_LIBRARY = [
  {"name": "Flat Barbell Bench Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps", "shoulders"]},
  {"name": "Incline Barbell Bench Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders", "triceps"]},
  {"name": "Decline Barbell Bench Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps"]},
  {"name": "Flat Dumbbell Chest Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps", "shoulders"]},
  {"name": "Incline Dumbbell Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders", "triceps"]},
  {"name": "Decline Dumbbell Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps"]},
  {"name": "Machine Chest Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps", "shoulders"]},
  {"name": "Incline Machine Chest Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders", "triceps"]},
  {"name": "Smith Machine Bench Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps", "shoulders"]},
  {"name": "Smith Machine Incline Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders", "triceps"]},
  {"name": "Pec Deck Machine", "cat": "Chest", "group": "Chest", "zones": ["chest"]},
  {"name": "Cable Fly (Mid)", "cat": "Chest", "group": "Chest", "zones": ["chest"]},
  {"name": "Low-to-High Cable Fly", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders"]},
  {"name": "High-to-Low Cable Fly", "cat": "Chest", "group": "Chest", "zones": ["chest"]},
  {"name": "Dumbbell Chest Fly", "cat": "Chest", "group": "Chest", "zones": ["chest"]},
  {"name": "Incline Dumbbell Fly", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders"]},
  {"name": "Chest Dips (Weighted)", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps", "shoulders"]},
  {"name": "Dumbbell Pullover", "cat": "Chest", "group": "Chest", "zones": ["chest", "back"]},
  {"name": "Svend Press", "cat": "Chest", "group": "Chest", "zones": ["chest"]},
  {"name": "Landmine Chest Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders", "triceps"]},
  {"name": "Lat Pulldown (Wide Grip)", "cat": "Back", "group": "Back", "zones": ["back", "biceps"]},
  {"name": "Close-Grip Lat Pulldown", "cat": "Back", "group": "Back", "zones": ["back", "biceps"]},
  {"name": "Reverse-Grip Lat Pulldown", "cat": "Back", "group": "Back", "zones": ["back", "biceps"]},
  {"name": "Single-Arm Lat Pulldown", "cat": "Back", "group": "Back", "zones": ["back", "biceps"]},
  {"name": "Seated Cable Row", "cat": "Back", "group": "Back", "zones": ["back", "biceps", "reardelts"]},
  {"name": "Wide-Grip Seated Cable Row", "cat": "Back", "group": "Back", "zones": ["back", "reardelts", "traps"]},
  {"name": "Chest-Supported Row", "cat": "Back", "group": "Back", "zones": ["back", "reardelts", "biceps"]},
  {"name": "One-Arm Dumbbell Row", "cat": "Back", "group": "Back", "zones": ["back", "biceps", "reardelts"]},
  {"name": "Bent-Over Barbell Row", "cat": "Back", "group": "Back", "zones": ["back", "lowerback", "biceps", "reardelts"]},
  {"name": "T-Bar Row", "cat": "Back", "group": "Back", "zones": ["back", "reardelts", "biceps", "lowerback"]},
  {"name": "Pendlay Row", "cat": "Back", "group": "Back", "zones": ["back", "lowerback", "reardelts", "biceps"]},
  {"name": "Meadows Row", "cat": "Back", "group": "Back", "zones": ["back", "reardelts", "biceps"]},
  {"name": "Machine High Row", "cat": "Back", "group": "Back", "zones": ["back", "reardelts", "biceps"]},
  {"name": "Machine Low Row", "cat": "Back", "group": "Back", "zones": ["back", "biceps"]},
  {"name": "Straight-Arm Cable Pulldown", "cat": "Back", "group": "Back", "zones": ["back"]},
  {"name": "Assisted Pull-Ups", "cat": "Back", "group": "Back", "zones": ["back", "biceps"]},
  {"name": "Weighted Pull-Ups", "cat": "Back", "group": "Back", "zones": ["back", "biceps", "forearms"]},
  {"name": "Rack Pulls", "cat": "Back", "group": "Back", "zones": ["back", "traps", "lowerback", "glutes", "forearms"]},
  {"name": "Conventional Deadlift", "cat": "Back", "group": "Back", "zones": ["lowerback", "back", "glutes", "hamstrings", "traps", "forearms"]},
  {"name": "Sumo Deadlift", "cat": "Back", "group": "Back", "zones": ["glutes", "hamstrings", "quads", "lowerback", "back"]},
  {"name": "45° Back Extensions", "cat": "Back", "group": "Lower Back & Glutes", "zones": ["lowerback", "glutes", "hamstrings"]},
  {"name": "Weighted Back Extensions", "cat": "Back", "group": "Lower Back & Glutes", "zones": ["lowerback", "glutes", "hamstrings"]},
  {"name": "Good Mornings", "cat": "Back", "group": "Lower Back & Glutes", "zones": ["lowerback", "hamstrings", "glutes"]},
  {"name": "Dumbbell Shrugs", "cat": "Back", "group": "Traps", "zones": ["traps", "forearms"]},
  {"name": "Barbell Shrugs", "cat": "Back", "group": "Traps", "zones": ["traps", "forearms"]},
  {"name": "Smith Machine Shrugs", "cat": "Back", "group": "Traps", "zones": ["traps", "forearms"]},
  {"name": "Cable Shrugs", "cat": "Back", "group": "Traps", "zones": ["traps"]},
  {"name": "Farmer's Walk", "cat": "Back", "group": "Traps & Forearms", "zones": ["traps", "forearms", "abs"]},
  {"name": "Dead Hang", "cat": "Back", "group": "Forearms & Back", "zones": ["forearms", "back"]},
  {"name": "Dumbbell Shoulder Press", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "triceps"]},
  {"name": "Overhead Barbell Press", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "triceps", "abs"]},
  {"name": "Arnold Press", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "triceps"]},
  {"name": "Machine Shoulder Press", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "triceps"]},
  {"name": "Smith Machine Overhead Press", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "triceps"]},
  {"name": "Landmine Shoulder Press", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "triceps", "abs"]},
  {"name": "Dumbbell Lateral Raises", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders"]},
  {"name": "Cable Lateral Raise", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders"]},
  {"name": "Machine Lateral Raise", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders"]},
  {"name": "Leaning Dumbbell Lateral Raise", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders"]},
  {"name": "Dumbbell Front Raises", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders"]},
  {"name": "Plate Front Raise", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders"]},
  {"name": "Cable Front Raise", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders"]},
  {"name": "Rear Delt Fly (Dumbbell)", "cat": "Shoulders", "group": "Rear Delts", "zones": ["reardelts", "traps"]},
  {"name": "Reverse Pec Deck", "cat": "Shoulders", "group": "Rear Delts", "zones": ["reardelts", "traps"]},
  {"name": "Cable Rear Delt Fly", "cat": "Shoulders", "group": "Rear Delts", "zones": ["reardelts", "traps"]},
  {"name": "Face Pull", "cat": "Shoulders", "group": "Rear Delts", "zones": ["reardelts", "traps"]},
  {"name": "Upright Row (Cable)", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "traps"]},
  {"name": "Upright Row (Barbell)", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "traps"]},
  {"name": "Egyptian Cable Lateral Raise", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders"]},
  {"name": "Dumbbell Biceps Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "Barbell Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "EZ-Bar Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "Hammer Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "Cross-Body Hammer Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "Incline Dumbbell Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps"]},
  {"name": "Preacher Curl (EZ-Bar)", "cat": "Arms", "group": "Biceps", "zones": ["biceps"]},
  {"name": "Machine Preacher Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps"]},
  {"name": "Concentration Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps"]},
  {"name": "Spider Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps"]},
  {"name": "Cable Biceps Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps"]},
  {"name": "Bayesian Cable Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps"]},
  {"name": "Rope Hammer Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "Reverse Barbell Curl", "cat": "Arms", "group": "Forearms", "zones": ["forearms", "biceps"]},
  {"name": "Zottman Curl", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "Triceps Rope Pushdown", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Straight-Bar Pushdown", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "V-Bar Pushdown", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Single-Arm Cable Pushdown", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Reverse-Grip Pushdown", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Overhead Cable Extension", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Overhead Dumbbell Extension", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Skull Crushers (EZ-Bar)", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Dumbbell Skull Crushers", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Close-Grip Bench Press", "cat": "Arms", "group": "Triceps", "zones": ["triceps", "chest"]},
  {"name": "Triceps Kickback (Cable)", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Triceps Kickback (Dumbbell)", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Machine Triceps Dip", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "JM Press", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Wrist Curls (Dumbbell)", "cat": "Arms", "group": "Forearms", "zones": ["forearms"]},
  {"name": "Reverse Wrist Curls", "cat": "Arms", "group": "Forearms", "zones": ["forearms"]},
  {"name": "Behind-the-Back Barbell Wrist Curl", "cat": "Arms", "group": "Forearms", "zones": ["forearms"]},
  {"name": "Barbell Back Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Front Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes", "abs"]},
  {"name": "Hack Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Leg Press", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Pendulum Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Smith Machine Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Goblet Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Sissy Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads"]},
  {"name": "Bulgarian Split Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Walking Lunges (Dumbbell)", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Barbell Walking Lunges", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Stationary Lunges", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Reverse Lunges", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Step-Ups", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Leg Extension", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads"]},
  {"name": "Seated Leg Curl", "cat": "Legs", "group": "Hamstrings", "zones": ["hamstrings"]},
  {"name": "Lying Leg Curl", "cat": "Legs", "group": "Hamstrings", "zones": ["hamstrings"]},
  {"name": "Standing Leg Curl", "cat": "Legs", "group": "Hamstrings", "zones": ["hamstrings"]},
  {"name": "Romanian Deadlift (Dumbbell)", "cat": "Legs", "group": "Hamstrings", "zones": ["hamstrings", "glutes", "lowerback"]},
  {"name": "Romanian Deadlift (Barbell)", "cat": "Legs", "group": "Hamstrings", "zones": ["hamstrings", "glutes", "lowerback"]},
  {"name": "Stiff-Leg Deadlift", "cat": "Legs", "group": "Hamstrings", "zones": ["hamstrings", "glutes", "lowerback"]},
  {"name": "Nordic Hamstring Curl", "cat": "Legs", "group": "Hamstrings", "zones": ["hamstrings"]},
  {"name": "Barbell Hip Thrust", "cat": "Legs", "group": "Glutes", "zones": ["glutes", "hamstrings"]},
  {"name": "Machine Hip Thrust", "cat": "Legs", "group": "Glutes", "zones": ["glutes", "hamstrings"]},
  {"name": "Cable Pull-Through", "cat": "Legs", "group": "Glutes", "zones": ["glutes", "hamstrings"]},
  {"name": "Cable Glute Kickback", "cat": "Legs", "group": "Glutes", "zones": ["glutes"]},
  {"name": "Hip Abductor Machine", "cat": "Legs", "group": "Glutes", "zones": ["glutes"]},
  {"name": "Hip Adductor Machine", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Standing Calf Raises", "cat": "Legs", "group": "Calves", "zones": ["calves"]},
  {"name": "Seated Calf Raises", "cat": "Legs", "group": "Calves", "zones": ["calves"]},
  {"name": "Leg Press Calf Raise", "cat": "Legs", "group": "Calves", "zones": ["calves"]},
  {"name": "Donkey Calf Raise", "cat": "Legs", "group": "Calves", "zones": ["calves"]},
  {"name": "Tibialis Raise", "cat": "Legs", "group": "Calves", "zones": ["calves"]},
  {"name": "Hanging Leg Raise", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Hanging Knee Raise", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Captain's Chair Leg Raise", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Cable Crunch", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Machine Crunch", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Decline Crunch", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Floor Crunches", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Reverse Crunch", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Lying Leg Raises", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Bicycle Crunches", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Russian Twists", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Cable Woodchoppers", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Pallof Press", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Ab Wheel Rollout", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Dead Bugs", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Dragon Flag", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Toes-to-Bar", "cat": "Core", "group": "Abs & Core", "zones": ["abs", "forearms"]},
  {"name": "V-Ups", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Flutter Kicks", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Plank", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Weighted Plank", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Side Plank", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "Hollow Body Hold", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]},
  {"name": "L-Sit Hold", "cat": "Core", "group": "Abs & Core", "zones": ["abs", "quads"]},
  {"name": "Superman Hold", "cat": "Core", "group": "Lower Back & Glutes", "zones": ["lowerback", "glutes"]},
  {"name": "Push-Ups", "cat": "Bodyweight", "group": "Chest", "zones": ["chest", "triceps", "shoulders"]},
  {"name": "Incline Push-Ups", "cat": "Bodyweight", "group": "Chest", "zones": ["chest", "triceps"]},
  {"name": "Decline Push-Ups", "cat": "Bodyweight", "group": "Chest", "zones": ["chest", "shoulders", "triceps"]},
  {"name": "Diamond Push-Ups", "cat": "Bodyweight", "group": "Triceps", "zones": ["triceps", "chest"]},
  {"name": "Pike Push-Ups", "cat": "Bodyweight", "group": "Shoulders", "zones": ["shoulders", "triceps"]},
  {"name": "Pull-Ups", "cat": "Bodyweight", "group": "Back", "zones": ["back", "biceps", "forearms"]},
  {"name": "Chin-Ups", "cat": "Bodyweight", "group": "Back", "zones": ["back", "biceps", "forearms"]},
  {"name": "Inverted Rows", "cat": "Bodyweight", "group": "Back", "zones": ["back", "reardelts", "biceps"]},
  {"name": "Parallel Bar Dips", "cat": "Bodyweight", "group": "Chest", "zones": ["chest", "triceps", "shoulders"]},
  {"name": "Bench Dips", "cat": "Bodyweight", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Bodyweight Squats", "cat": "Bodyweight", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Bodyweight Lunges", "cat": "Bodyweight", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Glute Bridge", "cat": "Bodyweight", "group": "Glutes", "zones": ["glutes", "hamstrings"]},
  {"name": "Wall Sit", "cat": "Bodyweight", "group": "Quads & Legs", "zones": ["quads"]},
  {"name": "Burpees", "cat": "Bodyweight", "group": "Conditioning", "zones": ["quads", "chest", "shoulders", "abs", "calves"]},
  {"name": "Jumping Jacks", "cat": "Bodyweight", "group": "Conditioning", "zones": ["calves", "shoulders", "quads"]},
  {"name": "Mountain Climbers", "cat": "Bodyweight", "group": "Abs & Core", "zones": ["abs", "shoulders", "quads"]},
  {"name": "Box Jumps", "cat": "Bodyweight", "group": "Quads & Legs", "zones": ["quads", "glutes", "calves"]},
  {"name": "Stretching / Mobility Flow", "cat": "Bodyweight", "group": "Mobility", "zones": ["back", "shoulders", "hamstrings", "quads"]},
  {"name": "Foam Rolling", "cat": "Bodyweight", "group": "Mobility", "zones": ["back", "quads", "hamstrings", "calves"]},
  {"name": "Treadmill Incline Walk", "cat": "Cardio", "group": "Cardio", "zones": ["calves", "glutes", "hamstrings", "quads"]},
  {"name": "Treadmill Run", "cat": "Cardio", "group": "Cardio", "zones": ["calves", "quads", "hamstrings"]},
  {"name": "StairMaster", "cat": "Cardio", "group": "Cardio", "zones": ["glutes", "quads", "calves"]},
  {"name": "Stationary Cycling", "cat": "Cardio", "group": "Cardio", "zones": ["quads", "calves", "hamstrings"]},
  {"name": "Rowing Machine", "cat": "Cardio", "group": "Cardio", "zones": ["back", "quads", "biceps", "abs"]},
  {"name": "Elliptical Trainer", "cat": "Cardio", "group": "Cardio", "zones": ["quads", "glutes", "calves", "shoulders"]},
  {"name": "Jump Rope", "cat": "Cardio", "group": "Cardio", "zones": ["calves", "shoulders", "forearms"]},
  {"name": "Battle Ropes", "cat": "Cardio", "group": "Conditioning", "zones": ["shoulders", "abs", "forearms", "back"]},
  {"name": "Sled Push", "cat": "Cardio", "group": "Conditioning", "zones": ["quads", "glutes", "calves", "abs"]},
  {"name": "Kettlebell Swings", "cat": "Cardio", "group": "Glutes & Hamstrings", "zones": ["glutes", "hamstrings", "lowerback", "shoulders"]},
  {"name": "Cable Crossover (High-to-Low)", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders"]},
  {"name": "Cable Crossover (Low-to-High)", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders"]},
  {"name": "Plate-Loaded Incline Chest Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "shoulders", "triceps"]},
  {"name": "Plate-Loaded Decline Chest Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps"]},
  {"name": "Barbell Floor Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps"]},
  {"name": "Dumbbell Floor Press", "cat": "Chest", "group": "Chest", "zones": ["chest", "triceps"]},
  {"name": "Close-Grip Push-Ups", "cat": "Bodyweight", "group": "Triceps", "zones": ["triceps", "chest"]},
  {"name": "Seal Row (Dumbbell)", "cat": "Back", "group": "Back", "zones": ["back", "biceps", "reardelts"]},
  {"name": "Pullover Machine", "cat": "Back", "group": "Back", "zones": ["back", "chest"]},
  {"name": "Lat Prayer (Cable)", "cat": "Back", "group": "Back", "zones": ["back"]},
  {"name": "Hyperextension (Glute Focus)", "cat": "Back", "group": "Lower Back & Glutes", "zones": ["lowerback", "glutes", "hamstrings"]},
  {"name": "Lu Raises", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "traps"]},
  {"name": "Bus Drivers (Plate)", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "abs"]},
  {"name": "Cuban Press", "cat": "Shoulders", "group": "Rear Delts", "zones": ["reardelts", "shoulders"]},
  {"name": "Bradford Press", "cat": "Shoulders", "group": "Shoulders", "zones": ["shoulders", "triceps"]},
  {"name": "Drag Curl (Dumbbell)", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "Cable Curl (Straight Bar)", "cat": "Arms", "group": "Biceps", "zones": ["biceps", "forearms"]},
  {"name": "Cross-Body Triceps Extension", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Cable Overhead Triceps Extension (Rope)", "cat": "Arms", "group": "Triceps", "zones": ["triceps"]},
  {"name": "Belt Squat", "cat": "Legs", "group": "Quads & Legs", "zones": ["quads", "glutes"]},
  {"name": "Slider Hamstring Curl", "cat": "Legs", "group": "Hamstrings", "zones": ["hamstrings", "glutes"]},
  {"name": "Copenhagen Plank", "cat": "Core", "group": "Abs & Core", "zones": ["abs", "quads"]},
  {"name": "Cable Anti-Rotation Hold", "cat": "Core", "group": "Abs & Core", "zones": ["abs"]}
];

const PLAN = {
  1: { dayName: 'Day 1 – Push A', short: 'Push A', split: 'push', muscles: 'Chest, Shoulders, Triceps', exercises: [
    { id: 'd1_1', name: 'Dumbbell Chest Press', alt: 'Incline DB Press', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd1_2', name: 'Incline DB Press', alt: 'Flat DB Press', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd1_3', name: 'Lateral Raises', alt: 'Cable Lateral Raise', target: '3×12–15', sets: 3, reps: 12 },
    { id: 'd1_4', name: 'Rear Delt Fly', alt: 'Face Pull', target: '2×12–15', sets: 2, reps: 15 },
    { id: 'd1_5', name: 'Triceps Pushdown', alt: 'Overhead Ext.', target: '3×10–15', sets: 3, reps: 12 },
    { id: 'd1_6', name: 'Overhead Extension', alt: 'Rope Pushdown', target: '2×10–12', sets: 2, reps: 12 }
  ]},
  2: { dayName: 'Day 2 – Pull A', short: 'Pull A', split: 'pull', muscles: 'Back, Biceps', exercises: [
    { id: 'd2_1', name: 'Pull-Ups', alt: 'Lat Pulldown', target: '3×5–8', sets: 3, reps: 6 },
    { id: 'd2_2', name: 'Chest-Supported Row', alt: 'Seated Row', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd2_3', name: 'Lat Pulldown', alt: 'Single Arm Pulldown', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd2_4', name: 'Face Pull', alt: 'Reverse Fly', target: '2×12–15', sets: 2, reps: 15 },
    { id: 'd2_5', name: 'Biceps Curl', alt: 'Hammer Curl', target: '3×10–12', sets: 3, reps: 12 },
    { id: 'd2_6', name: 'Incline Curl', alt: 'Preacher Curl', target: '2×10–12', sets: 2, reps: 12 }
  ]},
  3: { dayName: 'Day 3 – Legs A', short: 'Legs A', split: 'legs', muscles: 'Quads, Hamstrings, Calves', exercises: [
    { id: 'd3_1', name: 'Leg Press', alt: 'Hack Squat', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd3_2', name: 'Walking Lunges', alt: 'Stationary Lunge', target: '3×10/leg', sets: 3, reps: 10 },
    { id: 'd3_3', name: 'Leg Extension', alt: 'Step-Up', target: '3×12–15', sets: 3, reps: 12 },
    { id: 'd3_4', name: 'Seated Leg Curl', alt: 'Lying Leg Curl', target: '3×10–15', sets: 3, reps: 12 },
    { id: 'd3_5', name: 'Calf Raises', alt: 'Seated Calf Raise', target: '4×12–20', sets: 4, reps: 15 },
    { id: 'd3_6', name: 'Decline Crunch', alt: 'Crunch', target: '3×15–20', sets: 3, reps: 15 }
  ]},
  4: { dayName: 'Day 4 – Push B', short: 'Push B', split: 'push', muscles: 'Chest, Shoulders, Triceps', exercises: [
    { id: 'd5_1', name: 'Incline DB Press', alt: 'Flat DB Press', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd5_2', name: 'Cable Fly', alt: 'Pec Deck', target: '3×12–15', sets: 3, reps: 12 },
    { id: 'd5_3', name: 'Dumbbell Shoulder Press', alt: 'Arnold Press', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd5_4', name: 'Lateral Raises', alt: 'Cable Raise', target: '3×12–15', sets: 3, reps: 12 },
    { id: 'd5_5', name: 'Triceps Pushdown', alt: 'Overhead Ext.', target: '3×10–15', sets: 3, reps: 12 },
    { id: 'd5_6', name: 'Dips (if pain-free)', alt: 'Close-Grip Pushdown', target: '2×8–12', sets: 2, reps: 10 }
  ]},
  5: { dayName: 'Day 5 – Pull B', short: 'Pull B', split: 'pull', muscles: 'Back, Biceps', exercises: [
    { id: 'd4_1', name: 'Seated Cable Row', alt: 'Chest-Supported Row', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd4_2', name: 'Lat Pulldown', alt: 'Single Arm Pulldown', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd4_3', name: 'Reverse Pec Deck', alt: 'Face Pull', target: '3×12–15', sets: 3, reps: 12 },
    { id: 'd4_4', name: 'Shrugs', alt: "Farmer's Walk", target: '3×12–15', sets: 3, reps: 15 },
    { id: 'd4_5', name: 'Biceps Curl', alt: 'Hammer Curl', target: '3×10–12', sets: 3, reps: 12 },
    { id: 'd4_6', name: 'Concentration Curl', alt: 'Preacher Curl', target: '2×10–12', sets: 2, reps: 12 }
  ]},
  6: { dayName: 'Day 6 – Legs B', short: 'Legs B', split: 'legs', muscles: 'Glutes, Hamstrings, Calves, Core', exercises: [
    { id: 'd6_1', name: '45° Back Extensions', alt: 'Glute Bridge', target: '3×10–15', sets: 3, reps: 12 },
    { id: 'd6_2', name: 'Leg Press', alt: 'Hack Squat', target: '3×8–12', sets: 3, reps: 10 },
    { id: 'd6_3', name: 'Lying Leg Curl', alt: 'Seated Curl', target: '3×10–15', sets: 3, reps: 12 },
    { id: 'd6_4', name: 'Stationary Lunges', alt: 'Walking Lunge', target: '3×10/leg', sets: 3, reps: 10 },
    { id: 'd6_5', name: 'Calf Raises', alt: 'Seated Calf Raise', target: '4×12–20', sets: 4, reps: 15 },
    { id: 'd6_6', name: 'Lying Leg Raises', alt: 'Floor Crunches', target: '3×10–15', sets: 3, reps: 12 }
  ]},
  7: { dayName: 'Day 7 – Sunday Active Recovery', short: 'Sun', split: 'rest', muscles: 'Body Measurements, Bodyweight, Cardio & Stretching', exercises: [
    { id: 'd7_1', name: 'Push-Ups', alt: 'Incline Push-Ups', target: '3×12–20', sets: 3, reps: 15 },
    { id: 'd7_2', name: 'Bodyweight Squats', alt: 'Bodyweight Lunges', target: '3×15–20', sets: 3, reps: 15 },
    { id: 'd7_3', name: 'Pull-Ups', alt: 'Inverted Rows', target: '3×5–8', sets: 3, reps: 6 },
    { id: 'd7_4', name: 'Plank', alt: 'Dead Bugs', target: '3×45s', sets: 3, reps: 45 },
    { id: 'd7_5', name: 'Stretching / Mobility Flow', alt: 'Foam Rolling', target: '15–20 min', sets: 1, reps: 15 }
  ]}
};

const REST_LIGHT_PLAN = {
  dayName: 'Rest / Light Recovery Day', short: 'Rest', split: 'rest', muscles: 'Light Bodyweight, Cardio & Stretching',
  exercises: [
    { id: 'rl_1', name: 'Push-Ups', alt: 'Incline Push-Ups', target: '3×12–20', sets: 3, reps: 15 },
    { id: 'rl_2', name: 'Bodyweight Squats', alt: 'Bodyweight Lunges', target: '3×15–20', sets: 3, reps: 15 },
    { id: 'rl_3', name: 'Pull-Ups', alt: 'Inverted Rows', target: '3×5–8', sets: 3, reps: 6 },
    { id: 'rl_4', name: 'Plank', alt: 'Dead Bugs', target: '3×45s', sets: 3, reps: 45 },
    { id: 'rl_5', name: 'Stretching / Mobility Flow', alt: 'Foam Rolling', target: '15–20 min', sets: 1, reps: 15 }
  ]
};

const EXERCISE_META_MAP = {};
EXERCISE_LIBRARY.forEach(function(item) {
  EXERCISE_META_MAP[item.name.toLowerCase()] = { group: item.group, zones: item.zones };
});

function classifyExercise(name) {
  var raw = String(name || '').trim().toLowerCase();
  if (EXERCISE_META_MAP[raw]) return EXERCISE_META_MAP[raw];
  var n = raw;
  if (n.includes('calf') || n.includes('tibialis')) return { group: 'Calves', zones: ['calves'] };
  if (n.includes('leg curl') || n.includes('seated curl') || n.includes('romanian') || n.includes('rdl') || n.includes('hamstring') || n.includes('stiff-leg')) return { group: 'Hamstrings', zones: ['hamstrings', 'glutes'] };
  if (n.includes('glute') || n.includes('hip thrust') || n.includes('pull-through') || n.includes('abductor')) return { group: 'Glutes', zones: ['glutes', 'hamstrings'] };
  if (n.includes('back extension') || n.includes('good morning') || n.includes('superman')) return { group: 'Lower Back & Glutes', zones: ['lowerback', 'glutes', 'hamstrings'] };
  if (n.includes('deadlift')) return { group: 'Back', zones: ['lowerback', 'back', 'glutes', 'hamstrings', 'traps'] };
  if (n.includes('squat') || n.includes('leg press') || n.includes('lunge') || n.includes('leg extension') || n.includes('step-up') || n.includes('wall sit') || n.includes('adductor') || n.includes('box jump')) return { group: 'Quads & Legs', zones: ['quads', 'glutes'] };
  if (n.includes('crunch') || n.includes('plank') || n.includes('leg raise') || n.includes('knee raise') || n.includes('dead bug') || n.includes('pallof') || n.includes('ab wheel') || n.includes('twist') || n.includes('woodchop') || n.includes('hollow') || n.includes('l-sit') || n.includes('dragon flag') || n.includes('toes-to-bar') || n.includes('v-up') || n.includes('flutter') || n.includes('mountain climber')) return { group: 'Abs & Core', zones: ['abs'] };
  if (n.includes('close-grip bench') || n.includes('tricep') || n.includes('pushdown') || n.includes('skull crusher') || n.includes('overhead ext') || n.includes('overhead cable') || n.includes('overhead db') || n.includes('overhead dumbbell') || n.includes('kickback') || n.includes('jm press') || n.includes('bench dip') || n.includes('diamond push')) return { group: 'Triceps', zones: ['triceps'] };
  if (n.includes('wrist curl') || n.includes('reverse barbell curl') || n.includes('dead hang')) return { group: 'Forearms', zones: ['forearms'] };
  if (n.includes('bicep') || n.includes('hammer curl') || n.includes('preacher') || n.includes('incline curl') || n.includes('concentration curl') || n.includes('spider curl') || n.includes('bayesian') || n.includes('zottman') || n.includes('ez-bar') || n.includes('barbell curl')) return { group: 'Biceps', zones: ['biceps', 'forearms'] };
  if (n.includes('shrug') || n.includes('farmer')) return { group: 'Traps', zones: ['traps', 'forearms'] };
  if (n.includes('face pull') || n.includes('rear delt') || n.includes('reverse pec') || n.includes('reverse fly')) return { group: 'Rear Delts', zones: ['reardelts', 'traps'] };
  if (n.includes('shoulder') || n.includes('arnold') || n.includes('lateral raise') || n.includes('cable raise') || n.includes('front raise') || n.includes('overhead barbell') || n.includes('overhead press') || n.includes('upright row') || n.includes('pike push')) return { group: 'Shoulders', zones: ['shoulders'] };
  if (n.includes('dip')) return { group: 'Chest', zones: ['chest', 'triceps', 'shoulders'] };
  if (n.includes('bench') || n.includes('chest') || n.includes('db press') || n.includes('fly') || n.includes('pec deck') || n.includes('push-up') || n.includes('pullover') || n.includes('svend')) return { group: 'Chest', zones: ['chest', 'triceps', 'shoulders'] };
  if (n.includes('pull-up') || n.includes('chin-up') || n.includes('pulldown') || n.includes('row') || n.includes('rack pull')) return { group: 'Back', zones: ['back', 'biceps', 'reardelts'] };
  if (n.includes('treadmill') || n.includes('stairmaster') || n.includes('cycling') || n.includes('elliptical') || n.includes('jump rope')) return { group: 'Cardio', zones: ['quads', 'calves', 'hamstrings'] };
  if (n.includes('burpee') || n.includes('jumping jack') || n.includes('battle rope') || n.includes('sled') || n.includes('stretch') || n.includes('mobility') || n.includes('foam')) return { group: 'Mobility / Full Body', zones: ['quads', 'calves', 'shoulders', 'abs', 'back'] };
  return { group: 'General', zones: ['abs'] };
}

const THEME_META_COLORS = {
  dark: '#0b1020', light: '#f1f5f9', iron: '#09090b', neon: '#050811', earth: '#141210',
  monarch: '#07070f', crimson: '#0c0a0a', glacier: '#07131a', sunset: '#130d18'
};

const INFO_DOCS = {
  bodycomp: { title: '📏 BMI & Body Fat % Guide', body: '• BMI uses your height & weight for a quick screening range.\n• Est. Body Fat % uses the U.S. Navy tape formula (Waist & Neck in your active unit) to separate lean mass from fat mass.' },
  livepr: { title: '🏆 Live PRs, Tags & Rest Timer', body: '• 🏆 NEW PR lights up when your estimated 1RM (or hold score) beats your past best.\n• Tap S1/S2 to tag Warm-up (W, excluded from working sets), Drop Set (D), or Failure (F).\n• Toggle ⏱ Rest OFF when logging post-workout.' },
  e1rm: { title: '💪 Estimated 1RM (e1RM)', body: '• Calculated via Epley formula: Weight × (1 + Reps ÷ 30).\n• Lets you compare a heavy 6-rep set against a 12-rep set fairly across months.' },
  mev: { title: '📊 MEV & MAV Volume Landmarks', body: '• MEV (Minimum Effective Volume): rough weekly sets needed to maintain/spark growth.\n• MAV (Maximum Adaptive Volume): sweet-spot range before recovery degrades.' },
  plateau: { title: '⚠️ Plateau Watch', body: '• Flags lifts whose estimated 1RM hasn\'t progressed across 3 consecutive logged sessions—a cue to tweak reps, swap variations, or deload.' },
  themes: { title: '🎨 Gym Themes', body: '• Slate: default navy & emerald.\n• Light: crisp daylight high-contrast.\n• Iron: matte charcoal & gold.\n• Neon: deep midnight cyan/emerald.\n• Earth: warm stone & olive.\n• Monarch: obsidian RPG violet & ice cyan.\n• Crimson: matte carbon & high-focus red.\n• Glacier: arctic slate & teal.\n• Sunset: dusk plum, coral & gold.' }
};

const PRESET_CATALOG = {
  ppl_6day: { id: 'ppl_6day', name: 'Default 6-Day PPL (Your Build)', days: PLAN },
  upper_lower: { id: 'upper_lower', name: 'Upper / Lower (4-Day + Buffer)', days: {
    1: { dayName: 'Day 1 – Upper A', short: 'Upper A', split: 'push', muscles: 'Chest, Back, Shoulders, Arms', exercises: [
      { id: 'ul1_1', name: 'Flat Dumbbell Chest Press', alt: 'Incline DB Press', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'ul1_2', name: 'Chest-Supported Row', alt: 'Seated Cable Row', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'ul1_3', name: 'Lateral Raises', alt: 'Cable Lateral Raise', target: '3×12–15', sets: 3, reps: 12 },
      { id: 'ul1_4', name: 'Triceps Rope Pushdown', alt: 'Overhead Cable Extension', target: '3×10–12', sets: 3, reps: 12 },
      { id: 'ul1_5', name: 'Dumbbell Biceps Curl', alt: 'Hammer Curl', target: '2×10–12', sets: 2, reps: 12 }
    ]},
    2: { dayName: 'Day 2 – Lower A', short: 'Lower A', split: 'legs', muscles: 'Quads, Glutes, Hamstrings, Core', exercises: [
      { id: 'ul2_1', name: 'Leg Press', alt: 'Hack Squat', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'ul2_2', name: 'Walking Lunges (Dumbbell)', alt: 'Stationary Lunges', target: '3×10/leg', sets: 3, reps: 10 },
      { id: 'ul2_3', name: 'Lying Leg Curl', alt: 'Seated Leg Curl', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'ul2_4', name: '45° Back Extensions', alt: 'Weighted Back Extensions', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'ul2_5', name: 'Standing Calf Raises', alt: 'Seated Calf Raises', target: '4×12–20', sets: 4, reps: 15 }
    ]},
    3: { dayName: 'Day 3 – Mobility & Walk', short: 'Walk', split: 'rest', muscles: 'Active Recovery', exercises: [
      { id: 'ul3_1', name: 'Stretching / Mobility Flow', alt: 'Foam Rolling', target: '15–20 min', sets: 1, reps: 15 },
      { id: 'ul3_2', name: 'Dead Bugs', alt: 'Plank', target: '3×12', sets: 3, reps: 12 }
    ]},
    4: { dayName: 'Day 4 – Upper B', short: 'Upper B', split: 'pull', muscles: 'Back, Chest, Shoulders, Arms', exercises: [
      { id: 'ul4_1', name: 'Seated Cable Row', alt: 'Chest-Supported Row', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'ul4_2', name: 'Pull-Ups', alt: 'Lat Pulldown (Wide Grip)', target: '3×5–8', sets: 3, reps: 6 },
      { id: 'ul4_3', name: 'Incline DB Press', alt: 'Cable Fly (Mid)', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'ul4_4', name: 'Rear Delt Fly (Dumbbell)', alt: 'Face Pull', target: '3×12–15', sets: 3, reps: 15 },
      { id: 'ul4_5', name: 'Incline Dumbbell Curl', alt: 'Hammer Curl', target: '2×10–12', sets: 2, reps: 12 }
    ]},
    5: { dayName: 'Day 5 – Lower B', short: 'Lower B', split: 'legs', muscles: 'Hamstrings, Quads, Calves', exercises: [
      { id: 'ul5_1', name: 'Seated Leg Curl', alt: 'Lying Leg Curl', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'ul5_2', name: 'Leg Extension', alt: 'Step-Ups', target: '3×12–15', sets: 3, reps: 12 },
      { id: 'ul5_3', name: 'Weighted Back Extensions', alt: 'Glute Bridge', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'ul5_4', name: 'Seated Calf Raises', alt: 'Standing Calf Raises', target: '4×12–20', sets: 4, reps: 15 },
      { id: 'ul5_5', name: 'Lying Leg Raises', alt: 'Decline Crunch', target: '3×10–15', sets: 3, reps: 12 }
    ]},
    6: { dayName: 'Day 6 – Conditioning & Arms', short: 'Cond', split: 'push', muscles: 'Cardio & Accessories', exercises: [
      { id: 'ul6_1', name: 'Hammer Curl', alt: 'Dumbbell Biceps Curl', target: '3×10–12', sets: 3, reps: 12 },
      { id: 'ul6_2', name: 'Triceps Rope Pushdown', alt: 'Overhead Dumbbell Extension', target: '3×10–12', sets: 3, reps: 12 },
      { id: 'ul6_3', name: 'Pallof Press', alt: 'Dead Bugs', target: '3×12', sets: 3, reps: 12 }
    ]},
    7: PLAN[7]
  }},
  bro_split: { id: 'bro_split', name: 'Bro Split (5-Day Classic)', days: {
    1: { dayName: 'Day 1 – Chest', short: 'Chest', split: 'push', muscles: 'Chest', exercises: [
      { id: 'bs1_1', name: 'Flat Dumbbell Chest Press', alt: 'Incline DB Press', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'bs1_2', name: 'Incline DB Press', alt: 'Incline Machine Chest Press', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'bs1_3', name: 'Cable Fly (Mid)', alt: 'Pec Deck Machine', target: '3×12–15', sets: 3, reps: 12 },
      { id: 'bs1_4', name: 'Parallel Bar Dips', alt: 'Chest Dips (Weighted)', target: '2×8–12', sets: 2, reps: 10 }
    ]},
    2: { dayName: 'Day 2 – Back', short: 'Back', split: 'pull', muscles: 'Back & Lower Back', exercises: [
      { id: 'bs2_1', name: 'Pull-Ups', alt: 'Lat Pulldown (Wide Grip)', target: '3×5–8', sets: 3, reps: 6 },
      { id: 'bs2_2', name: 'Chest-Supported Row', alt: 'Seated Cable Row', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'bs2_3', name: 'Lat Pulldown (Wide Grip)', alt: 'Single-Arm Lat Pulldown', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'bs2_4', name: 'Weighted Back Extensions', alt: '45° Back Extensions', target: '3×10–15', sets: 3, reps: 12 }
    ]},
    3: { dayName: 'Day 3 – Shoulders & Traps', short: 'Delts', split: 'push', muscles: 'Shoulders & Traps', exercises: [
      { id: 'bs3_1', name: 'Dumbbell Shoulder Press', alt: 'Arnold Press', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'bs3_2', name: 'Dumbbell Lateral Raises', alt: 'Cable Lateral Raise', target: '3×12–15', sets: 3, reps: 15 },
      { id: 'bs3_3', name: 'Rear Delt Fly (Dumbbell)', alt: 'Face Pull', target: '3×12–15', sets: 3, reps: 15 },
      { id: 'bs3_4', name: 'Dumbbell Shrugs', alt: 'Barbell Shrugs', target: '3×12–15', sets: 3, reps: 15 }
    ]},
    4: { dayName: 'Day 4 – Legs & Core', short: 'Legs', split: 'legs', muscles: 'Quads, Hamstrings, Calves, Core', exercises: [
      { id: 'bs4_1', name: 'Leg Press', alt: 'Hack Squat', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'bs4_2', name: 'Leg Extension', alt: 'Walking Lunges (Dumbbell)', target: '3×12–15', sets: 3, reps: 12 },
      { id: 'bs4_3', name: 'Lying Leg Curl', alt: 'Seated Leg Curl', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'bs4_4', name: 'Standing Calf Raises', alt: 'Seated Calf Raises', target: '4×12–20', sets: 4, reps: 15 },
      { id: 'bs4_5', name: 'Decline Crunch', alt: 'Lying Leg Raises', target: '3×15–20', sets: 3, reps: 15 }
    ]},
    5: { dayName: 'Day 5 – Arms', short: 'Arms', split: 'pull', muscles: 'Biceps, Triceps, Forearms', exercises: [
      { id: 'bs5_1', name: 'EZ-Bar Curl', alt: 'Dumbbell Biceps Curl', target: '3×10–12', sets: 3, reps: 12 },
      { id: 'bs5_2', name: 'Incline Dumbbell Curl', alt: 'Hammer Curl', target: '3×10–12', sets: 3, reps: 12 },
      { id: 'bs5_3', name: 'Triceps Rope Pushdown', alt: 'Overhead Cable Extension', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'bs5_4', name: 'Overhead Dumbbell Extension', alt: 'Skull Crushers (EZ-Bar)', target: '2×10–12', sets: 2, reps: 12 }
    ]},
    6: { dayName: 'Day 6 – Cardio & Core', short: 'Cardio', split: 'rest', muscles: 'Core & Walking', exercises: [
      { id: 'bs6_1', name: 'Pallof Press', alt: 'Dead Bugs', target: '3×12', sets: 3, reps: 12 },
      { id: 'bs6_2', name: 'Stretching / Mobility Flow', alt: 'Foam Rolling', target: '15 min', sets: 1, reps: 15 }
    ]},
    7: PLAN[7]
  }},
  double_muscle_agonist: { id: 'double_muscle_agonist', name: 'Double Muscle Daily (Agonist)', days: {
    1: { dayName: 'Day 1 – Chest & Triceps A', short: 'Ch+Tri A', split: 'push', muscles: 'Chest, Triceps', exercises: [
      { id: 'dm1_1', name: 'Flat Dumbbell Chest Press', alt: 'Incline DB Press', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'dm1_2', name: 'Incline DB Press', alt: 'Cable Fly (Mid)', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'dm1_3', name: 'Triceps Rope Pushdown', alt: 'Overhead Cable Extension', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'dm1_4', name: 'Overhead Dumbbell Extension', alt: 'Bench Dips', target: '2×10–12', sets: 2, reps: 12 }
    ]},
    2: { dayName: 'Day 2 – Back & Biceps A', short: 'Bk+Bi A', split: 'pull', muscles: 'Back, Biceps', exercises: [
      { id: 'dm2_1', name: 'Pull-Ups', alt: 'Lat Pulldown (Wide Grip)', target: '3×5–8', sets: 3, reps: 6 },
      { id: 'dm2_2', name: 'Chest-Supported Row', alt: 'Seated Cable Row', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'dm2_3', name: 'Dumbbell Biceps Curl', alt: 'EZ-Bar Curl', target: '3×10–12', sets: 3, reps: 12 },
      { id: 'dm2_4', name: 'Incline Dumbbell Curl', alt: 'Hammer Curl', target: '2×10–12', sets: 2, reps: 12 }
    ]},
    3: { dayName: 'Day 3 – Legs, Calves & Core A', short: 'Lg+Cr A', split: 'legs', muscles: 'Quads, Hamstrings, Calves, Core', exercises: [
      { id: 'dm3_1', name: 'Leg Press', alt: 'Hack Squat', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'dm3_2', name: 'Walking Lunges (Dumbbell)', alt: 'Leg Extension', target: '3×10/leg', sets: 3, reps: 10 },
      { id: 'dm3_3', name: 'Standing Calf Raises', alt: 'Seated Calf Raises', target: '4×12–20', sets: 4, reps: 15 },
      { id: 'dm3_4', name: 'Decline Crunch', alt: 'Dead Bugs', target: '3×15–20', sets: 3, reps: 15 }
    ]},
    4: { dayName: 'Day 4 – Chest & Triceps B', short: 'Ch+Tri B', split: 'push', muscles: 'Chest, Triceps', exercises: [
      { id: 'dm4_1', name: 'Incline DB Press', alt: 'Flat Dumbbell Chest Press', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'dm4_2', name: 'Pec Deck Machine', alt: 'Cable Fly (Mid)', target: '3×12–15', sets: 3, reps: 12 },
      { id: 'dm4_3', name: 'Parallel Bar Dips', alt: 'Triceps Rope Pushdown', target: '2×8–12', sets: 2, reps: 10 },
      { id: 'dm4_4', name: 'Skull Crushers (EZ-Bar)', alt: 'Overhead Cable Extension', target: '3×10–12', sets: 3, reps: 12 }
    ]},
    5: { dayName: 'Day 5 – Back & Biceps B', short: 'Bk+Bi B', split: 'pull', muscles: 'Back, Biceps', exercises: [
      { id: 'dm5_1', name: 'Seated Cable Row', alt: 'Chest-Supported Row', target: '3×8–12', sets: 3, reps: 10 },
      { id: 'dm5_2', name: 'Single-Arm Lat Pulldown', alt: 'Face Pull', target: '3×10–12', sets: 3, reps: 12 },
      { id: 'dm5_3', name: 'Hammer Curl', alt: 'Concentration Curl', target: '3×10–12', sets: 3, reps: 12 },
      { id: 'dm5_4', name: 'Concentration Curl', alt: 'Preacher Curl (EZ-Bar)', target: '2×10–12', sets: 2, reps: 12 }
    ]},
    6: { dayName: 'Day 6 – Legs, Calves & Core B', short: 'Lg+Cr B', split: 'legs', muscles: 'Hamstrings, Glutes, Calves, Core', exercises: [
      { id: 'dm6_1', name: '45° Back Extensions', alt: 'Weighted Back Extensions', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'dm6_2', name: 'Lying Leg Curl', alt: 'Seated Leg Curl', target: '3×10–15', sets: 3, reps: 12 },
      { id: 'dm6_3', name: 'Seated Calf Raises', alt: 'Standing Calf Raises', target: '4×12–20', sets: 4, reps: 15 },
      { id: 'dm6_4', name: 'Lying Leg Raises', alt: 'Pallof Press', target: '3×10–15', sets: 3, reps: 12 }
    ]},
    7: PLAN[7]
  }},
  cardio_cond: { id: 'cardio_cond', name: 'Cardio & Conditioning (Cut)', days: {
    1: { dayName: 'Day 1 – Conditioning A', short: 'Cardio A', split: 'rest', muscles: 'Cardio & Core', exercises: [
      { id: 'cc1_1', name: 'Push-Ups', alt: 'Incline Push-Ups', target: '3×12–15', sets: 3, reps: 12 },
      { id: 'cc1_2', name: 'Dead Bugs', alt: 'Plank', target: '3×12', sets: 3, reps: 12 }
    ]},
    2: { dayName: 'Day 2 – Low-Impact Circuit', short: 'Circuit', split: 'pull', muscles: 'Back & Core', exercises: [
      { id: 'cc2_1', name: 'Lat Pulldown (Wide Grip)', alt: 'Seated Cable Row', target: '2×12–15', sets: 2, reps: 12 },
      { id: 'cc2_2', name: 'Plank', alt: 'Dead Bugs', target: '3×45s', sets: 3, reps: 45 }
    ]},
    3: { dayName: 'Day 3 – Tempo Core', short: 'Core', split: 'rest', muscles: 'Abs & Mobility', exercises: [
      { id: 'cc3_1', name: 'Decline Crunch', alt: 'Lying Leg Raises', target: '3×15–20', sets: 3, reps: 15 },
      { id: 'cc3_2', name: 'Stretching / Mobility Flow', alt: 'Foam Rolling', target: '10 min', sets: 1, reps: 10 }
    ]},
    4: { dayName: 'Day 4 – Conditioning B', short: 'Cardio B', split: 'push', muscles: 'Chest & Core', exercises: [
      { id: 'cc4_1', name: 'Flat Dumbbell Chest Press', alt: 'Push-Ups', target: '2×12–15', sets: 2, reps: 12 },
      { id: 'cc4_2', name: 'Lying Leg Raises', alt: 'Pallof Press', target: '3×12–15', sets: 3, reps: 12 }
    ]},
    5: { dayName: 'Day 5 – Lower Recovery', short: 'Lower', split: 'legs', muscles: 'Glutes & Calves', exercises: [
      { id: 'cc5_1', name: 'Glute Bridge', alt: '45° Back Extensions', target: '3×15–20', sets: 3, reps: 15 },
      { id: 'cc5_2', name: 'Standing Calf Raises', alt: 'Seated Calf Raises', target: '3×15–20', sets: 3, reps: 15 }
    ]},
    6: { dayName: 'Day 6 – Mobility Ride', short: 'Mobility', split: 'rest', muscles: 'Mobility', exercises: [
      { id: 'cc6_1', name: 'Stretching / Mobility Flow', alt: 'Foam Rolling', target: '15 min', sets: 1, reps: 15 }
    ]},
    7: PLAN[7]
  }},
  deload_week: { id: 'deload_week', name: 'Recovery / Deload Week', days: {
    1: { dayName: 'Day 1 – Deload A', short: 'Deload A', split: 'rest', muscles: 'Light Recovery', exercises: [
      { id: 'dl1_1', name: 'Flat Dumbbell Chest Press', alt: 'Push-Ups', target: '2×10', sets: 2, reps: 10 },
      { id: 'dl1_2', name: 'Seated Cable Row', alt: 'Lat Pulldown (Wide Grip)', target: '2×10', sets: 2, reps: 10 }
    ]},
    2: { dayName: 'Day 2 – Deload B', short: 'Deload B', split: 'rest', muscles: 'Light Recovery', exercises: [
      { id: 'dl2_1', name: 'Leg Press', alt: 'Bodyweight Squats', target: '2×10', sets: 2, reps: 10 },
      { id: 'dl2_2', name: '45° Back Extensions', alt: 'Glute Bridge', target: '2×12', sets: 2, reps: 12 }
    ]},
    3: { dayName: 'Day 3 – Mobility', short: 'Mobility', split: 'rest', muscles: 'Recovery', exercises: [
      { id: 'dl3_1', name: 'Stretching / Mobility Flow', alt: 'Foam Rolling', target: '15 min', sets: 1, reps: 15 }
    ]},
    4: { dayName: 'Day 4 – Deload C', short: 'Deload C', split: 'rest', muscles: 'Light Recovery', exercises: [
      { id: 'dl4_1', name: 'Dumbbell Shoulder Press', alt: 'Lateral Raises', target: '2×10', sets: 2, reps: 10 },
      { id: 'dl4_2', name: 'Triceps Rope Pushdown', alt: 'Dumbbell Biceps Curl', target: '2×12', sets: 2, reps: 12 }
    ]},
    5: { dayName: 'Day 5 – Deload D', short: 'Deload D', split: 'rest', muscles: 'Light Recovery', exercises: [
      { id: 'dl5_1', name: 'Lying Leg Curl', alt: 'Seated Calf Raises', target: '2×12', sets: 2, reps: 12 },
      { id: 'dl5_2', name: 'Dead Bugs', alt: 'Plank', target: '2×12', sets: 2, reps: 12 }
    ]},
    6: { dayName: 'Day 6 – Light Walk', short: 'Walk', split: 'rest', muscles: 'Recovery', exercises: [
      { id: 'dl6_1', name: 'Stretching / Mobility Flow', alt: 'Foam Rolling', target: '15 min', sets: 1, reps: 15 }
    ]},
    7: PLAN[7]
  }}
};
