// backend/lib/prompts.js

const BASE_STYLE = "professional studio photography, 8k, highly detailed, sharp focus, soft cinematic lighting, photorealistic, bokeh background, shot on 85mm lens";

const BOY_THEMES = [
  { name: "Little Astronaut", prompt: `baby boy wearing a tiny white astronaut suit, floating in space, stars and nebula background, ${BASE_STYLE}` },
  { name: "Future CEO", prompt: `baby boy wearing a miniature armani business suit and tie, sitting at a tiny mahogany desk, office skyline background, ${BASE_STYLE}` },
  { name: "Cozy Bear", prompt: `baby boy wearing a knitted brown bear costume with ears, sitting in an autumn forest, falling leaves, warm lighting, ${BASE_STYLE}` },
  { name: "Super Hero", prompt: `baby boy wearing a red superhero cape and mask, standing heroically on a rooftop at sunset, golden hour lighting, ${BASE_STYLE}` },
  { name: "Jungle Explorer", prompt: `baby boy wearing safari khaki outfit and pith helmet, surrounded by tropical plants, soft sunlight filtering through leaves, ${BASE_STYLE}` },
  { name: "Royal Prince", prompt: `baby boy wearing a royal blue velvet robe and a tiny gold crown, sitting on a plush red throne, castle interior background, ${BASE_STYLE}` },
  { name: "Vintage Pilot", prompt: `baby boy wearing a vintage leather aviator hat and goggles, sitting in a cardboard airplane, clouds background, ${BASE_STYLE}` },
  { name: "Rockstar", prompt: `baby boy wearing a tiny leather jacket and holding a toy guitar, stage lights background, concert atmosphere, ${BASE_STYLE}` },
  { name: "Master Chef", prompt: `baby boy wearing a white chef hat and apron, surrounded by fresh vegetables and flour, bright kitchen setting, ${BASE_STYLE}` },
  { name: "Viking Warrior", prompt: `baby boy wearing a soft faux fur viking costume with soft horns, snowy mountain background, cool lighting, ${BASE_STYLE}` },
  { name: "Sherlock Holmes", prompt: `baby boy wearing a detective trench coat and deerstalker hat, holding a magnifying glass, vintage london street background, ${BASE_STYLE}` },
  { name: "Little Lion", prompt: `baby boy wearing a fluffy lion mane costume, sitting on a savannah rock, sunset background, ${BASE_STYLE}` },
  { name: "Harry Potter", prompt: `baby boy wearing round glasses and a gryffindor scarf, holding a wand, magical library background, floating candles, ${BASE_STYLE}` },
  { name: "Race Car Driver", prompt: `baby boy wearing a red racing suit, sitting in a tiny f1 car, race track background, ${BASE_STYLE}` },
  { name: "Cowboy", prompt: `baby boy wearing a plaid shirt, bandana and cowboy hat, sitting on a hay bale, ranch background, ${BASE_STYLE}` },
  { name: "Doctor", prompt: `baby boy wearing a tiny white lab coat and stethoscope, clean hospital background, bright lighting, ${BASE_STYLE}` },
  { name: "Firefighter", prompt: `baby boy wearing a fireman outfit and helmet, standing next to a red fire truck, dramatic lighting, ${BASE_STYLE}` },
  { name: "Pirate Captain", prompt: `baby boy wearing a pirate hat and eyepatch, sitting on a treasure chest, caribbean beach background, ${BASE_STYLE}` },
  { name: "Soccer Star", prompt: `baby boy wearing a soccer jersey, sitting on a green field with a soccer ball, stadium lights background, ${BASE_STYLE}` },
  { name: "Jedi Master", prompt: `baby boy wearing jedi robes, holding a glowing toy lightsaber, futuristic sci-fi background, ${BASE_STYLE}` },
  { name: "Ninja", prompt: `baby boy wearing a black ninja gi, japanese dojo background, paper lanterns, ${BASE_STYLE}` },
  { name: "Dinosaur Trainer", prompt: `baby boy wearing jurassic park ranger outfit, surrounded by cute baby dinosaurs, jungle background, ${BASE_STYLE}` },
  { name: "Builder", prompt: `baby boy wearing a yellow hard hat and reflective vest, holding a toy hammer, construction site background, ${BASE_STYLE}` },
  { name: "Gentleman", prompt: `baby boy wearing a tuxedo and bow tie, holding a rose, elegant ballroom background, ${BASE_STYLE}` },
  { name: "Hipster", prompt: `baby boy wearing thick rimmed glasses, suspenders and a beanie, sitting in a coffee shop, ${BASE_STYLE}` },
  { name: "Elf", prompt: `baby boy wearing a green elf costume, sitting on a mushroom, fantasy forest background, ${BASE_STYLE}` },
  { name: "Baby Yoda", prompt: `baby boy wearing mandalorian robes with yoda ears, space background, ${BASE_STYLE}` },
  { name: "Boxer", prompt: `baby boy wearing boxing shorts and gloves, boxing ring background, ${BASE_STYLE}` },
  { name: "Artist", prompt: `baby boy wearing a paint-splattered smock and beret, holding a palette, art studio background, ${BASE_STYLE}` },
  { name: "Scientist", prompt: `baby boy wearing lab coat and safety goggles, surrounded by colorful beakers, laboratory background, ${BASE_STYLE}` },
  { name: "Gardener", prompt: `baby boy wearing overalls and a straw hat, holding a watering can, blooming garden background, ${BASE_STYLE}` },
  { name: "Sailor", prompt: `baby boy wearing a white and blue sailor suit, on a boat deck, ocean background, ${BASE_STYLE}` },
  { name: "Musician", prompt: `baby boy wearing a suit, sitting at a grand piano, concert hall background, ${BASE_STYLE}` },
  { name: "King of the North", prompt: `baby boy wearing faux fur cape, sitting on the iron throne, dramatic lighting, ${BASE_STYLE}` },
  { name: "Police Officer", prompt: `baby boy wearing a police uniform and hat, city street background, ${BASE_STYLE}` },
  { name: "Lumberjack", prompt: `baby boy wearing a red plaid shirt and beanie, holding a toy axe, pine forest background, ${BASE_STYLE}` },
  { name: "Surfer", prompt: `baby boy wearing board shorts, sitting on a surfboard, beach waves background, ${BASE_STYLE}` },
  { name: "Skater", prompt: `baby boy wearing a hoodie and backwards cap, sitting on a skateboard, urban graffiti background, ${BASE_STYLE}` },
  { name: "Monk", prompt: `baby boy wearing orange robes, sitting in meditation pose, temple background, ${BASE_STYLE}` },
  { name: "Arabian Prince", prompt: `baby boy wearing traditional arabian thawb and ghutra, desert sunset background, ${BASE_STYLE}` },
  { name: "Samurai", prompt: `baby boy wearing samurai armor, cherry blossom background, ${BASE_STYLE}` },
  { name: "Vampire", prompt: `baby boy wearing a dracula cape, gothic castle background, moody lighting, ${BASE_STYLE}` },
  { name: "Robot", prompt: `baby boy wearing a cute silver robot costume, futuristic city background, ${BASE_STYLE}` },
  { name: "Santa", prompt: `baby boy wearing a santa claus suit, sitting in a sleigh, christmas background, ${BASE_STYLE}` },
  { name: "Pumpkin", prompt: `baby boy wearing a pumpkin costume, sitting in a pumpkin patch, halloween background, ${BASE_STYLE}` },
  { name: "Tiger", prompt: `baby boy wearing a tiger onesie, jungle background, ${BASE_STYLE}` },
  { name: "Panda", prompt: `baby boy wearing a panda costume, bamboo forest background, ${BASE_STYLE}` },
  { name: "Fox", prompt: `baby boy wearing a fox costume, winter forest background, ${BASE_STYLE}` },
  { name: "Dragon", prompt: `baby boy wearing a green dragon costume with wings, castle background, ${BASE_STYLE}` },
  { name: "Wizard", prompt: `baby boy wearing a blue wizard hat with stars, holding a wand, magical sparkles, ${BASE_STYLE}` }
];

const GIRL_THEMES = [
  { name: "Garden Fairy", prompt: `baby girl wearing a tulle dress and translucent fairy wings, sitting on a giant mushroom, magical forest, glowing fireflies, ${BASE_STYLE}` },
  { name: "Floral Princess", prompt: `baby girl wearing a flower crown and pastel dress, surrounded by blooming roses and peonies, soft spring lighting, ${BASE_STYLE}` },
  { name: "Little Mermaid", prompt: `baby girl wearing a knitted mermaid tail, sitting on a pearl shell, underwater bubbles background, teal and coral colors, ${BASE_STYLE}` },
  { name: "Ballerina", prompt: `baby girl wearing a pink tutu and ballet slippers, wooden dance floor, spotlight, elegant atmosphere, ${BASE_STYLE}` },
  { name: "Vintage Parisian", prompt: `baby girl wearing a french beret and striped shirt, sitting at a tiny cafe table, paris street background, ${BASE_STYLE}` },
  { name: "Wonder Baby", prompt: `baby girl wearing a gold tiara and red armor costume, heroic pose, dramatic sky background, ${BASE_STYLE}` },
  { name: "Snow White", prompt: `baby girl wearing a blue and yellow dress with a red bow, holding a red apple, forest background, ${BASE_STYLE}` },
  { name: "Boho Chic", prompt: `baby girl wearing a lace romper and flower headband, sitting in a teepee tent, warm beige tones, ${BASE_STYLE}` },
  { name: "Space Girl", prompt: `baby girl wearing a white space suit with pink accents, floating in galaxy, starry background, ${BASE_STYLE}` },
  { name: "Cozy Bunny", prompt: `baby girl wearing a fluffy white bunny costume with floppy ears, sitting in a basket, easter pastel colors, ${BASE_STYLE}` },
  { name: "Queen Bee", prompt: `baby girl wearing a yellow and black bumblebee dress with wings, flower garden background, ${BASE_STYLE}` },
  { name: "Unicorn", prompt: `baby girl wearing a unicorn onesie with a rainbow horn, clouds and rainbow background, ${BASE_STYLE}` },
  { name: "Doctor", prompt: `baby girl wearing a tiny white lab coat and stethoscope, pink hospital background, ${BASE_STYLE}` },
  { name: "Chef", prompt: `baby girl wearing a chef hat and apron, baking cupcakes, pastel kitchen background, ${BASE_STYLE}` },
  { name: "Witch", prompt: `baby girl wearing a cute purple witch hat and dress, holding a broom, magical night background, ${BASE_STYLE}` },
  { name: "Hula Dancer", prompt: `baby girl wearing a grass skirt and lei, beach background, sunset, ${BASE_STYLE}` },
  { name: "Cowgirl", prompt: `baby girl wearing a cowgirl hat and boots, wooden fence background, rustic style, ${BASE_STYLE}` },
  { name: "Red Riding Hood", prompt: `baby girl wearing a red hooded cloak, holding a basket, forest background, ${BASE_STYLE}` },
  { name: "Alice", prompt: `baby girl wearing a blue dress and white apron, tea party background, wonderland style, ${BASE_STYLE}` },
  { name: "Tinkerbell", prompt: `baby girl wearing a green leaf dress and fairy wings, magical glow, ${BASE_STYLE}` },
  { name: "Cinderella", prompt: `baby girl wearing a blue ballgown, standing on palace steps, magical sparkles, ${BASE_STYLE}` },
  { name: "Artist", prompt: `baby girl wearing a beret and smock, painting on a canvas, art studio background, ${BASE_STYLE}` },
  { name: "Gymnast", prompt: `baby girl wearing a sparkly leotard, holding a ribbon, olympic stadium background, ${BASE_STYLE}` },
  { name: "Tennis Player", prompt: `baby girl wearing a white tennis skirt and visor, holding a racket, tennis court background, ${BASE_STYLE}` },
  { name: "Rockstar", prompt: `baby girl wearing a denim jacket and sunglasses, holding a pink microphone, stage lights, ${BASE_STYLE}` },
  { name: "Teacher", prompt: `baby girl wearing glasses and a cardigan, standing in front of a chalkboard, ${BASE_STYLE}` },
  { name: "Pilot", prompt: `baby girl wearing an aviator cap and goggles, vintage airplane background, ${BASE_STYLE}` },
  { name: "Safari Guide", prompt: `baby girl wearing khaki outfit, looking through binoculars, jungle background, ${BASE_STYLE}` },
  { name: "Flamenco Dancer", prompt: `baby girl wearing a red ruffled dress, holding a fan, spanish architecture background, ${BASE_STYLE}` },
  { name: "Geisha", prompt: `baby girl wearing a floral kimono, holding an umbrella, japanese garden background, ${BASE_STYLE}` },
  { name: "Frozen Queen", prompt: `baby girl wearing an ice blue dress, creating snow magic, winter castle background, ${BASE_STYLE}` },
  { name: "Moana", prompt: `baby girl wearing island tribal outfit, ocean background, ${BASE_STYLE}` },
  { name: "Cleopatra", prompt: `baby girl wearing egyptian gold jewelry and white dress, pyramid background, ${BASE_STYLE}` },
  { name: "Sunflower", prompt: `baby girl wearing a sunflower costume, sitting in a sunflower field, bright sunny lighting, ${BASE_STYLE}` },
  { name: "Ladybug", prompt: `baby girl wearing a red and black polka dot dress, sitting on a leaf, macro photography style, ${BASE_STYLE}` },
  { name: "Butterfly", prompt: `baby girl wearing giant colorful butterfly wings, garden background, ${BASE_STYLE}` },
  { name: "Peacock", prompt: `baby girl wearing a peacock feather dress, vibrant colors, ${BASE_STYLE}` },
  { name: "Flamingo", prompt: `baby girl wearing a pink flamingo costume, tropical background, ${BASE_STYLE}` },
  { name: "Strawberry", prompt: `baby girl wearing a strawberry costume, picnic background, ${BASE_STYLE}` },
  { name: "Angel", prompt: `baby girl wearing white dress and feather wings, clouds background, heavenly lighting, ${BASE_STYLE}` },
  { name: "Devil", prompt: `baby girl wearing a cute red devil costume with horns, playful background, ${BASE_STYLE}` },
  { name: "Nurse", prompt: `baby girl wearing a vintage nurse cap and uniform, medical background, ${BASE_STYLE}` },
  { name: "Librarian", prompt: `baby girl wearing glasses, surrounded by stacks of books, cozy library background, ${BASE_STYLE}` },
  { name: "Yoga", prompt: `baby girl wearing yoga clothes, sitting in lotus position, zen garden background, ${BASE_STYLE}` },
  { name: "Surfer", prompt: `baby girl wearing a wetsuit, holding a surfboard, beach background, ${BASE_STYLE}` },
  { name: "Goth", prompt: `baby girl wearing all black lace dress, moody background, ${BASE_STYLE}` },
  { name: "Rainbow", prompt: `baby girl wearing a rainbow dress, sky background, ${BASE_STYLE}` },
  { name: "Candy", prompt: `baby girl wearing a candy-themed dress, lollipop land background, ${BASE_STYLE}` },
  { name: "Mermaid Princess", prompt: `baby girl wearing a crown and mermaid tail, underwater castle background, ${BASE_STYLE}` },
  { name: "Sleeping Beauty", prompt: `baby girl sleeping on a bed of roses, fantasy background, ${BASE_STYLE}` }
];

// Helper to get random unique prompts
function getRandomPrompts(gender, count = 30) {
  // Default to boy if gender is weird, or create a mixed bag if you want 'neutral'
  const source = gender === 'girl' ? GIRL_THEMES : BOY_THEMES;
  
  // Shuffle array (Fisher-Yates algorithm)
  const shuffled = [...source];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, count);
}

module.exports = { getRandomPrompts };