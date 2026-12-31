import type { Category } from './schema'

const WORDS: Record<Category, string> = {
  produce: 'tomato,potato,onion,garlic,cucumber,lettuce,carrot,pepper,lemon,lime,apple,banana,orange,grape,mango,date,berry,strawberry,melon,watermelon,avocado,spinach,parsley,mint,coriander,mushroom,eggplant,zucchini,ginger,fruit,vegetable,salad,herb,طماطم,بطاطس,بصل,ثوم,خيار,خس,جزر,ليمون,تفاح,موز,برتقال,عنب,مانجو,تمر,فراولة,بطيخ,أفوكادو,سبانخ,بقدونس,نعناع,كزبرة,باذنجان,كوسا,فواكه,خضار',
  meat: 'chicken,beef,lamb,mince,steak,fish,salmon,tuna steak,shrimp,meat,turkey,sausage,دجاج,لحم,سمك,سلمون,روبيان,ديك رومي,نقانق',
  dairy: 'milk,laban,yogurt,yoghurt,cheese,butter,cream,egg,labneh,halloumi,feta,حليب,لبن,زبادي,جبن,جبنة,زبدة,قشطة,بيض,لبنة,حلوم',
  bakery: 'bread,bun,toast,croissant,cake,tortilla,pita,bagel,samoli,خبز,توست,كرواسون,كيك,صامولي,تورتيلا',
  grains: 'rice,pasta,spaghetti,noodle,oat,flour,cereal,lentil,bulgur,quinoa,cornflakes,أرز,رز,مكرونة,معكرونة,نودلز,شوفان,طحين,دقيق,عدس,برغل',
  pantry: 'oil,olive oil,salt,sugar,spice,sauce,ketchup,mayonnaise,tuna,beans,chickpea,tomato paste,vinegar,honey,jam,tahini,black pepper,stock,peanut butter,hummus,زيت,ملح,سكر,بهارات,صلصة,كاتشب,مايونيز,تونة,فول,حمص,معجون طماطم,خل,عسل,مربى,طحينة,فلفل أسود',
  frozen: 'frozen,ice cream,fries,مجمد,مجمدة,آيس كريم',
  drinks: 'water,juice,cola,soda,coffee,tea,drink,orange juice,apple juice,ماء,مياه,عصير,قهوة,شاي,مشروب,كولا',
  snacks: 'chips,crisps,chocolate,biscuit,cookie,nuts,popcorn,candy,cracker,almond,شيبس,شوكولاتة,بسكويت,مكسرات,فشار,حلوى,لوز',
  household: 'detergent,dish soap,tissue,toilet paper,paper towel,bleach,foil,bin bag,trash bag,sponge,cleaner,battery,bulb,laundry,منظف,مناديل,كلوركس,قصدير,أكياس,إسفنج,صابون صحون',
  personal: 'shampoo,soap,toothpaste,toothbrush,deodorant,razor,conditioner,lotion,شامبو,صابون,معجون أسنان,فرشاة أسنان,مزيل عرق,لوشن',
  baby: 'diaper,nappy,baby,wipes,formula,حفاضات,أطفال,مناديل مبللة,حليب أطفال',
  other: '',
}

/** Longest first, so "ice cream" wins over "cream". */
const ENTRIES = Object.entries(WORDS)
  .flatMap(([category, words]) => words.split(',').filter(Boolean).map((word) => ({ category: category as Category, word })))
  .sort((a, b) => b.word.length - a.word.length)

export function guessCategory(name: string): Category {
  // Spaces around words let us match whole words. English plurals are tried too.
  const text = ` ${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `
  const found = ENTRIES.find(({ word }) =>
    ['', 's', 'es'].some((end) => text.includes(` ${word}${end} `)) ||
    text.includes(` ${word.replace(/y$/, 'ies')} `) ||
    text.includes(` ال${word} `),
  )
  return found?.category ?? 'other'
}
