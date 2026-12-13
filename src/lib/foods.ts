// Built-in food database. Values are per 100 g (or 100 ml for drinks).
// Single foods come from USDA FoodData Central (SR Legacy / Foundation, public domain).
// Mixed dishes (marked `est`) are recipe estimates and are labeled as such in the app.

export type FoodKind = 'coffee' | 'tea' | 'salad' | 'oil' | 'other';

export type Food = {
  id: string;
  name: string;
  aliases: string[];
  kcal: number;
  p: number;
  c: number;
  f: number;
  units: Record<string, number>; // unit name -> grams
  def: string; // default unit when the user gives none
  kind?: FoodKind;
  est?: boolean; // recipe estimate, not a single USDA food
};

type Macros = [kcal: number, p: number, c: number, f: number];

function food(
  id: string,
  name: string,
  aliases: string[],
  [kcal, p, c, f]: Macros,
  units: Record<string, number>,
  def: string,
  opts: { kind?: FoodKind; est?: boolean } = {},
): Food {
  return { id, name, aliases: [name.toLowerCase(), ...aliases], kcal, p, c, f, units, def, ...opts };
}

export const FOODS: Food[] = [
  // Eggs, meat, fish, plant protein
  food('egg', 'Egg', ['eggs', 'boiled egg', 'fried egg', 'scrambled eggs', 'omelette', 'omelet'], [143, 12.6, 0.7, 9.5], { piece: 50 }, 'piece'),
  food('egg_white', 'Egg white', ['egg whites'], [52, 10.9, 0.7, 0.2], { piece: 33 }, 'piece'),
  food('chicken_breast', 'Chicken breast', ['chicken', 'grilled chicken', 'chicken fillet'], [165, 31, 0, 3.6], { piece: 170, serving: 120 }, 'serving'),
  food('chicken_thigh', 'Chicken thigh', ['chicken thighs'], [209, 26, 0, 10.9], { piece: 100 }, 'piece'),
  food('ground_beef', 'Ground beef (85% lean)', ['ground beef', 'minced beef', 'mince', 'beef patty'], [250, 26, 0, 15], { serving: 100, patty: 113 }, 'serving'),
  food('steak', 'Beef steak (sirloin)', ['steak', 'beef', 'sirloin'], [201, 30, 0, 8], { piece: 200, serving: 150 }, 'serving'),
  food('salmon', 'Salmon', ['salmon fillet'], [206, 22, 0, 12.4], { piece: 150, fillet: 150 }, 'piece'),
  food('tuna', 'Tuna (canned in water)', ['tuna', 'canned tuna'], [116, 25.5, 0, 0.8], { can: 120, serving: 85 }, 'can'),
  food('shrimp', 'Shrimp', ['prawns', 'prawn'], [99, 24, 0.2, 0.3], { serving: 100, piece: 7 }, 'serving'),
  food('white_fish', 'White fish (cod)', ['cod', 'fish', 'white fish', 'tilapia'], [105, 23, 0, 0.9], { piece: 150, fillet: 150 }, 'piece'),
  food('turkey_slices', 'Turkey breast slices', ['turkey', 'turkey slices', 'deli turkey'], [104, 17.1, 4.2, 1.7], { slice: 28 }, 'slice'),
  food('tofu', 'Tofu (firm)', ['tofu'], [144, 17.3, 2.8, 8.7], { serving: 100, cup: 250 }, 'serving'),
  food('lentils', 'Lentils (cooked)', ['lentils', 'lentil soup', 'adas'], [116, 9, 20, 0.4], { cup: 198, bowl: 250 }, 'cup'),
  food('chickpeas', 'Chickpeas (cooked)', ['chickpeas', 'garbanzo'], [164, 8.9, 27.4, 2.6], { cup: 164 }, 'cup'),
  food('black_beans', 'Black beans (cooked)', ['beans', 'black beans', 'kidney beans'], [132, 8.9, 23.7, 0.5], { cup: 172 }, 'cup'),
  food('foul', 'Foul medames (fava beans)', ['foul', 'ful', 'fava beans'], [110, 7.6, 19.6, 0.4], { cup: 170, bowl: 250 }, 'cup'),

  // Dairy
  food('milk_whole', 'Whole milk', ['milk', 'full fat milk'], [61, 3.2, 4.8, 3.3], { cup: 244, glass: 250 }, 'glass'),
  food('milk_2', 'Milk (2%)', ['low fat milk', '2% milk', 'semi skimmed milk'], [50, 3.3, 4.8, 2], { cup: 244, glass: 250 }, 'glass'),
  food('milk_skim', 'Skim milk', ['skim milk', 'skimmed milk', 'fat free milk'], [34, 3.4, 5, 0.1], { cup: 244, glass: 250 }, 'glass'),
  food('oat_milk', 'Oat milk', ['oat milk'], [46, 1, 6.6, 1.5], { cup: 240, glass: 250 }, 'glass'),
  food('almond_milk', 'Almond milk (unsweetened)', ['almond milk'], [15, 0.6, 0.6, 1.2], { cup: 240, glass: 250 }, 'glass'),
  food('greek_yogurt', 'Greek yogurt (nonfat, plain)', ['greek yogurt', 'greek yoghurt'], [59, 10.2, 3.6, 0.4], { cup: 170, serving: 170, tbsp: 15 }, 'serving'),
  food('yogurt', 'Plain yogurt (whole milk)', ['yogurt', 'yoghurt', 'laban'], [61, 3.5, 4.7, 3.3], { cup: 245, serving: 150 }, 'serving'),
  food('labneh', 'Labneh', ['labne', 'labneh'], [154, 6, 4, 13], { tbsp: 20, serving: 60 }, 'tbsp', { est: true }),
  food('cheddar', 'Cheddar cheese', ['cheese', 'cheddar'], [403, 24.9, 1.3, 33.1], { slice: 28, serving: 28 }, 'slice'),
  food('mozzarella', 'Mozzarella (part-skim)', ['mozzarella'], [254, 24.3, 2.8, 15.9], { slice: 28, serving: 28 }, 'slice'),
  food('feta', 'Feta cheese', ['feta', 'white cheese'], [264, 14.2, 4.1, 21.3], { serving: 30, slice: 30 }, 'serving'),
  food('cottage', 'Cottage cheese (2%)', ['cottage cheese'], [84, 11, 4.3, 2.3], { cup: 226, serving: 113 }, 'serving'),
  food('halloumi', 'Halloumi', ['halloumi'], [316, 22, 2.6, 25], { slice: 30 }, 'slice', { est: true }),
  food('butter', 'Butter', ['butter'], [717, 0.9, 0.1, 81], { tsp: 5, tbsp: 14 }, 'tsp'),
  food('cream_cheese', 'Cream cheese', ['cream cheese'], [342, 6, 4, 34], { tbsp: 15 }, 'tbsp'),

  // Bread, grains, starches
  food('white_bread', 'White bread', ['bread', 'toast', 'white toast', 'sandwich bread'], [266, 7.6, 49, 3.3], { slice: 28, piece: 28 }, 'slice'),
  food('ww_bread', 'Whole wheat bread', ['whole wheat toast', 'brown bread', 'whole grain bread', 'whole wheat'], [252, 12.4, 42.7, 3.5], { slice: 32, piece: 32 }, 'slice'),
  food('pita', 'Pita bread', ['pita', 'arabic bread', 'khubz', 'pitta'], [275, 9.1, 55.7, 1.2], { piece: 60, loaf: 60 }, 'piece'),
  food('tortilla', 'Flour tortilla', ['tortilla', 'wrap'], [304, 8.2, 50, 7.9], { piece: 45 }, 'piece'),
  food('rice_white', 'White rice (cooked)', ['rice', 'white rice'], [130, 2.7, 28.2, 0.3], { cup: 158, bowl: 240, serving: 158 }, 'cup'),
  food('rice_brown', 'Brown rice (cooked)', ['brown rice'], [123, 2.7, 25.6, 1], { cup: 195, bowl: 240 }, 'cup'),
  food('pasta', 'Pasta (cooked)', ['pasta', 'spaghetti', 'penne', 'macaroni', 'noodles'], [158, 5.8, 30.9, 0.9], { cup: 140, bowl: 250, plate: 250 }, 'cup'),
  food('oats', 'Rolled oats (dry)', ['oats', 'rolled oats', 'dry oats'], [379, 13.2, 67.7, 6.5], { cup: 80, tbsp: 5 }, 'cup'),
  food('oatmeal', 'Oatmeal (cooked with water)', ['oatmeal', 'porridge'], [71, 2.5, 12, 1.5], { cup: 234, bowl: 300 }, 'bowl'),
  food('quinoa', 'Quinoa (cooked)', ['quinoa'], [120, 4.4, 21.3, 1.9], { cup: 185 }, 'cup'),
  food('bagel', 'Bagel (plain)', ['bagel'], [257, 10, 50.5, 1.6], { piece: 105 }, 'piece'),
  food('croissant', 'Croissant', ['croissant'], [406, 8.2, 45.8, 21], { piece: 57 }, 'piece'),
  food('cereal', 'Corn flakes', ['cereal', 'cornflakes', 'corn flakes'], [357, 7.5, 84, 0.4], { cup: 30, bowl: 40 }, 'bowl'),
  food('granola', 'Granola', ['granola', 'muesli'], [471, 10, 64, 20], { cup: 120, serving: 60 }, 'serving'),
  food('potato', 'Potato (boiled)', ['potato', 'potatoes', 'boiled potato'], [87, 1.9, 20.1, 0.1], { piece: 170 }, 'piece'),
  food('sweet_potato', 'Sweet potato (baked)', ['sweet potato', 'sweet potatoes'], [90, 2, 20.7, 0.2], { piece: 150 }, 'piece'),
  food('fries', 'French fries', ['fries', 'french fries', 'chips'], [312, 3.4, 41, 15], { serving: 117, small: 71, large: 150 }, 'serving'),

  // Fruit
  food('banana', 'Banana', ['bananas'], [89, 1.1, 22.8, 0.3], { piece: 118 }, 'piece'),
  food('apple', 'Apple', ['apples'], [52, 0.3, 13.8, 0.2], { piece: 182 }, 'piece'),
  food('orange', 'Orange', ['oranges'], [47, 0.9, 11.8, 0.1], { piece: 131 }, 'piece'),
  food('strawberries', 'Strawberries', ['strawberry'], [32, 0.7, 7.7, 0.3], { cup: 152, piece: 12 }, 'cup'),
  food('blueberries', 'Blueberries', ['blueberry', 'berries'], [57, 0.7, 14.5, 0.3], { cup: 148, handful: 40 }, 'cup'),
  food('grapes', 'Grapes', ['grape'], [69, 0.7, 18.1, 0.2], { cup: 151, piece: 5 }, 'cup'),
  food('dates', 'Dates (medjool)', ['date', 'dates', 'tamr'], [277, 1.8, 75, 0.2], { piece: 24 }, 'piece'),
  food('avocado', 'Avocado', ['avocados'], [160, 2, 8.5, 14.7], { piece: 150 }, 'piece'),
  food('mango', 'Mango', ['mangoes', 'mangos'], [60, 0.8, 15, 0.4], { piece: 200, cup: 165 }, 'piece'),
  food('watermelon', 'Watermelon', ['watermelon'], [30, 0.6, 7.6, 0.2], { cup: 152, slice: 280 }, 'cup'),

  // Vegetables and salads
  food('broccoli', 'Broccoli', ['broccoli'], [35, 2.4, 7.2, 0.4], { cup: 156 }, 'cup'),
  food('spinach', 'Spinach', ['spinach'], [23, 2.9, 3.6, 0.4], { cup: 30 }, 'cup'),
  food('salad', 'Green salad', ['salad', 'green salad', 'lettuce', 'mixed greens'], [15, 1.4, 2.9, 0.2], { bowl: 150, cup: 47, plate: 150 }, 'bowl', { kind: 'salad' }),
  food('tomato', 'Tomato', ['tomatoes'], [18, 0.9, 3.9, 0.2], { piece: 123 }, 'piece'),
  food('cucumber', 'Cucumber', ['cucumbers'], [15, 0.7, 3.6, 0.1], { piece: 200 }, 'piece'),
  food('carrot', 'Carrot', ['carrots'], [41, 0.9, 9.6, 0.2], { piece: 61 }, 'piece'),
  food('tabbouleh', 'Tabbouleh', ['tabbouleh', 'tabouleh', 'tabouli'], [140, 2.5, 11, 10], { serving: 150, cup: 160, bowl: 200 }, 'serving', { est: true }),
  food('hummus', 'Hummus', ['hummus', 'houmous', 'hommos'], [166, 7.9, 14.3, 9.6], { tbsp: 15, serving: 60, cup: 246 }, 'serving'),
  food('falafel', 'Falafel', ['falafel', 'falafels'], [333, 13.3, 31.8, 17.8], { piece: 17 }, 'piece'),

  // Fats, nuts, sweeteners
  food('olive_oil', 'Olive oil', ['olive oil', 'oil', 'vegetable oil'], [884, 0, 0, 100], { tsp: 4.5, tbsp: 13.5 }, 'tbsp', { kind: 'oil' }),
  food('peanut_butter', 'Peanut butter', ['peanut butter', 'pb'], [588, 25, 20, 50], { tbsp: 16, tsp: 5 }, 'tbsp'),
  food('almonds', 'Almonds', ['almond', 'almonds'], [579, 21.2, 21.6, 49.9], { piece: 1.2, handful: 28, serving: 28, cup: 143 }, 'handful'),
  food('walnuts', 'Walnuts', ['walnut', 'walnuts'], [654, 15.2, 13.7, 65.2], { piece: 4, handful: 28 }, 'handful'),
  food('honey', 'Honey', ['honey'], [304, 0.3, 82.4, 0], { tsp: 7, tbsp: 21 }, 'tsp'),
  food('sugar', 'Sugar', ['sugar'], [387, 0, 100, 0], { tsp: 4, tbsp: 12, cube: 4 }, 'tsp'),

  // Drinks
  food('coffee', 'Black coffee', ['coffee', 'black coffee', 'americano', 'espresso'], [2, 0.3, 0, 0], { cup: 240, shot: 30 }, 'cup', { kind: 'coffee' }),
  food('latte', 'Latte (2% milk)', ['latte', 'caffe latte', 'coffee with milk', 'flat white'], [42, 2.7, 4.1, 1.6], { cup: 350, small: 240, medium: 350, large: 470 }, 'cup', { kind: 'coffee', est: true }),
  food('oat_latte', 'Oat milk latte', ['oat latte', 'oat milk latte', 'latte with oat milk'], [45, 0.9, 6, 1.8], { cup: 350, small: 240, medium: 350, large: 470 }, 'cup', { kind: 'coffee', est: true }),
  food('cappuccino', 'Cappuccino', ['cappuccino'], [35, 2.1, 3.3, 1.3], { cup: 240 }, 'cup', { kind: 'coffee', est: true }),
  food('tea', 'Tea', ['tea', 'green tea', 'black tea'], [1, 0, 0.3, 0], { cup: 240 }, 'cup', { kind: 'tea' }),
  food('orange_juice', 'Orange juice', ['orange juice', 'oj', 'juice'], [45, 0.7, 10.4, 0.2], { glass: 250, cup: 248 }, 'glass'),
  food('soda', 'Cola', ['cola', 'soda', 'coke', 'soft drink'], [39, 0, 10.6, 0], { can: 355, glass: 250 }, 'can'),
  food('water', 'Water', ['water'], [0, 0, 0, 0], { glass: 250, bottle: 500 }, 'glass'),

  // Protein products
  food('whey', 'Whey protein powder', ['whey', 'protein powder', 'protein shake', 'protein scoop'], [400, 80, 8, 6], { scoop: 30 }, 'scoop'),
  food('protein_bar', 'Protein bar', ['protein bar'], [333, 33, 37, 12], { piece: 60, bar: 60 }, 'bar', { est: true }),

  // Mixed dishes and treats
  food('shawarma', 'Chicken shawarma sandwich', ['shawarma', 'chicken shawarma'], [220, 12, 20, 10], { piece: 250, sandwich: 250 }, 'sandwich', { est: true }),
  food('manakish', "Za'atar manakish", ['manakish', 'manousheh', 'zaatar manakish'], [350, 8, 45, 15], { piece: 120 }, 'piece', { est: true }),
  food('pizza', 'Cheese pizza', ['pizza'], [266, 11.4, 33.3, 9.7], { slice: 107 }, 'slice'),
  food('burger', 'Cheeseburger', ['burger', 'cheeseburger', 'hamburger'], [252, 13.5, 27, 10.7], { piece: 120 }, 'piece', { est: true }),
  food('ice_cream', 'Vanilla ice cream', ['ice cream'], [207, 3.5, 23.6, 11], { scoop: 66, cup: 132 }, 'scoop'),
  food('cookie', 'Chocolate chip cookie', ['cookie', 'cookies'], [488, 5.4, 64, 24], { piece: 16 }, 'piece'),
  food('cake', 'Chocolate cake', ['cake'], [367, 4.1, 54.6, 16.4], { slice: 95 }, 'slice'),
  food('donut', 'Glazed donut', ['donut', 'doughnut'], [421, 5.7, 51, 22.9], { piece: 52 }, 'piece'),
  food('dark_chocolate', 'Dark chocolate (70-85%)', ['dark chocolate'], [598, 7.8, 45.9, 42.6], { square: 10, piece: 10, bar: 100 }, 'square'),
  food('milk_chocolate', 'Milk chocolate', ['chocolate', 'milk chocolate', 'chocolate bar'], [535, 7.6, 59.4, 29.7], { bar: 45, square: 7, piece: 7 }, 'bar'),
  food('popcorn', 'Popcorn (air-popped)', ['popcorn'], [387, 12.9, 77.8, 4.5], { cup: 8, bowl: 30 }, 'cup'),
  food('potato_chips', 'Potato chips', ['crisps', 'potato chips'], [536, 7, 53, 35], { bag: 28, handful: 15 }, 'bag'),
];

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((x) => [x.id, x]));

export type Nutrients = { kcal: number; protein: number; carbs: number; fat: number };

export function nutrientsFor(f: Pick<Food, 'kcal' | 'p' | 'c' | 'f'>, grams: number): Nutrients {
  const k = grams / 100;
  return { kcal: f.kcal * k, protein: f.p * k, carbs: f.c * k, fat: f.f * k };
}

// Simple search for the manual "add food" picker.
export function searchFoods(query: string, limit = 8): Food[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored = FOODS.map((fd) => {
    let score = 0;
    for (const a of fd.aliases) {
      if (a === q) score = Math.max(score, 100);
      else if (a.startsWith(q)) score = Math.max(score, 60);
      else if (a.includes(q)) score = Math.max(score, 30);
    }
    return { fd, score };
  }).filter((x) => x.score > 0);
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.fd);
}
