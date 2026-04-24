export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Question {
  id: number;
  category: 'MATH' | 'SCIENCE' | 'ENGLISH' | 'HISTORY';
  difficulty: Difficulty;
  question: string;
  options: string[];
  correctIndex: number;
}

export const QUESTIONS: Question[] = [
  // MATH - EASY
  {
    id: 1,
    category: 'MATH',
    difficulty: 'easy',
    question: 'What is 5 + 3?',
    options: ['6', '7', '8', '9'],
    correctIndex: 2,
  },
  {
    id: 2,
    category: 'MATH',
    difficulty: 'easy',
    question: 'What is 10 - 4?',
    options: ['4', '5', '6', '7'],
    correctIndex: 2,
  },
  {
    id: 3,
    category: 'MATH',
    difficulty: 'easy',
    question: 'What is 2 × 4?',
    options: ['6', '8', '10', '12'],
    correctIndex: 1,
  },
  {
    id: 4,
    category: 'MATH',
    difficulty: 'easy',
    question: 'What is 15 ÷ 3?',
    options: ['3', '4', '5', '6'],
    correctIndex: 2,
  },

  // MATH - MEDIUM
  {
    id: 5,
    category: 'MATH',
    difficulty: 'medium',
    question: 'What is 15 + 27?',
    options: ['42', '45', '48', '51'],
    correctIndex: 0,
  },
  {
    id: 6,
    category: 'MATH',
    difficulty: 'medium',
    question: 'What is 144 ÷ 12?',
    options: ['10', '12', '14', '16'],
    correctIndex: 1,
  },
  {
    id: 7,
    category: 'MATH',
    difficulty: 'medium',
    question: 'What is 7 × 8?',
    options: ['54', '56', '58', '60'],
    correctIndex: 1,
  },
  {
    id: 8,
    category: 'MATH',
    difficulty: 'medium',
    question: 'What is 100 - 37?',
    options: ['63', '65', '67', '69'],
    correctIndex: 0,
  },

  // MATH - HARD
  {
    id: 9,
    category: 'MATH',
    difficulty: 'hard',
    question: 'What is the square root of 144?',
    options: ['10', '11', '12', '14'],
    correctIndex: 2,
  },
  {
    id: 10,
    category: 'MATH',
    difficulty: 'hard',
    question: 'What is 15% of 200?',
    options: ['25', '30', '35', '40'],
    correctIndex: 1,
  },

  // SCIENCE - EASY
  {
    id: 11,
    category: 'SCIENCE',
    difficulty: 'easy',
    question: 'What is H2O commonly known as?',
    options: ['Salt', 'Water', 'Oxygen', 'Hydrogen'],
    correctIndex: 1,
  },
  {
    id: 12,
    category: 'SCIENCE',
    difficulty: 'easy',
    question: 'What color is the sky?',
    options: ['Red', 'Blue', 'Green', 'Yellow'],
    correctIndex: 1,
  },
  {
    id: 13,
    category: 'SCIENCE',
    difficulty: 'easy',
    question: 'What do plants need to grow?',
    options: ['Candy', 'Water', 'Rocks', 'Sand'],
    correctIndex: 1,
  },
  {
    id: 14,
    category: 'SCIENCE',
    difficulty: 'easy',
    question: 'How many legs does a dog have?',
    options: ['2', '4', '6', '8'],
    correctIndex: 1,
  },

  // SCIENCE - MEDIUM
  {
    id: 15,
    category: 'SCIENCE',
    difficulty: 'medium',
    question: 'What planet is known as the Red Planet?',
    options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
    correctIndex: 1,
  },
  {
    id: 16,
    category: 'SCIENCE',
    difficulty: 'medium',
    question: 'What gas do plants absorb from the air?',
    options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'],
    correctIndex: 2,
  },
  {
    id: 17,
    category: 'SCIENCE',
    difficulty: 'medium',
    question: 'What is the hardest natural substance on Earth?',
    options: ['Gold', 'Iron', 'Diamond', 'Platinum'],
    correctIndex: 2,
  },
  {
    id: 18,
    category: 'SCIENCE',
    difficulty: 'medium',
    question: 'How many bones are in the adult human body?',
    options: ['186', '206', '226', '246'],
    correctIndex: 1,
  },

  // SCIENCE - HARD
  {
    id: 19,
    category: 'SCIENCE',
    difficulty: 'hard',
    question: 'What is the chemical symbol for gold?',
    options: ['Go', 'Gd', 'Au', 'Ag'],
    correctIndex: 2,
  },
  {
    id: 20,
    category: 'SCIENCE',
    difficulty: 'hard',
    question: 'What is the speed of light in vacuum (approx)?',
    options: ['300,000 km/s', '150,000 km/s', '500,000 km/s', '100,000 km/s'],
    correctIndex: 0,
  },

  // ENGLISH - EASY
  {
    id: 21,
    category: 'ENGLISH',
    difficulty: 'easy',
    question: 'What color is the sky on a sunny day?',
    options: ['Red', 'Blue', 'Green', 'Purple'],
    correctIndex: 1,
  },
  {
    id: 22,
    category: 'ENGLISH',
    difficulty: 'easy',
    question: 'How many letters are in the word "CAT"?',
    options: ['2', '3', '4', '5'],
    correctIndex: 1,
  },
  {
    id: 23,
    category: 'ENGLISH',
    difficulty: 'easy',
    question: 'What is the opposite of "hot"?',
    options: ['Warm', 'Cool', 'Cold', 'Fire'],
    correctIndex: 2,
  },
  {
    id: 24,
    category: 'ENGLISH',
    difficulty: 'easy',
    question: 'What sound does a dog make?',
    options: ['Meow', 'Moo', 'Bark', 'Roar'],
    correctIndex: 2,
  },

  // ENGLISH - MEDIUM
  {
    id: 25,
    category: 'ENGLISH',
    difficulty: 'medium',
    question: 'Which word is a synonym of "happy"?',
    options: ['Sad', 'Joyful', 'Angry', 'Tired'],
    correctIndex: 1,
  },
  {
    id: 26,
    category: 'ENGLISH',
    difficulty: 'medium',
    question: 'What is the opposite of "ancient"?',
    options: ['Old', 'Modern', 'Historic', 'Classic'],
    correctIndex: 1,
  },
  {
    id: 27,
    category: 'ENGLISH',
    difficulty: 'medium',
    question: 'Which is a correct spelling?',
    options: ['Recieve', 'Receive', 'Receeve', 'Recive'],
    correctIndex: 1,
  },
  {
    id: 28,
    category: 'ENGLISH',
    difficulty: 'medium',
    question: 'What type of noun is "happiness"?',
    options: ['Proper', 'Common', 'Abstract', 'Collective'],
    correctIndex: 2,
  },

  // ENGLISH - HARD
  {
    id: 29,
    category: 'ENGLISH',
    difficulty: 'hard',
    question: 'What is a "palindrome"?',
    options: ['A type of poem', 'Reads same forwards and backwards', 'A rhyming word', 'An antonym'],
    correctIndex: 1,
  },
  {
    id: 30,
    category: 'ENGLISH',
    difficulty: 'hard',
    question: 'What figure of speech is "The wind whispered"?',
    options: ['Metaphor', 'Simile', 'Personification', 'Hyperbole'],
    correctIndex: 2,
  },

  // HISTORY - EASY
  {
    id: 31,
    category: 'HISTORY',
    difficulty: 'easy',
    question: 'Who was the first President of the USA?',
    options: ['Lincoln', 'Washington', 'Jefferson', 'Adams'],
    correctIndex: 1,
  },
  {
    id: 32,
    category: 'HISTORY',
    difficulty: 'easy',
    question: 'In what year did the Titanic sink?',
    options: ['1910', '1911', '1912', '1913'],
    correctIndex: 2,
  },
  {
    id: 33,
    category: 'HISTORY',
    difficulty: 'easy',
    question: 'What shape were the pyramids of Egypt?',
    options: ['Square', 'Triangle', 'Round', 'Rectangle'],
    correctIndex: 1,
  },
  {
    id: 34,
    category: 'HISTORY',
    difficulty: 'easy',
    question: 'Who is Santa Claus based on?',
    options: ['King', 'Saint Nicholas', 'Wizard', 'Robot'],
    correctIndex: 1,
  },

  // HISTORY - MEDIUM
  {
    id: 35,
    category: 'HISTORY',
    difficulty: 'medium',
    question: 'In what year did World War II end?',
    options: ['1943', '1944', '1945', '1946'],
    correctIndex: 2,
  },
  {
    id: 36,
    category: 'HISTORY',
    difficulty: 'medium',
    question: 'Which empire built the Colosseum?',
    options: ['Greek', 'Roman', 'Egyptian', 'Persian'],
    correctIndex: 1,
  },
  {
    id: 37,
    category: 'HISTORY',
    difficulty: 'medium',
    question: 'Who discovered America in 1492?',
    options: ['Amerigo Vespucci', 'Christopher Columbus', 'Ferdinand Magellan', 'Vasco da Gama'],
    correctIndex: 1,
  },
  {
    id: 38,
    category: 'HISTORY',
    difficulty: 'medium',
    question: 'In what year did the French Revolution begin?',
    options: ['1689', '1789', '1889', '1989'],
    correctIndex: 1,
  },

  // HISTORY - HARD
  {
    id: 39,
    category: 'HISTORY',
    difficulty: 'hard',
    question: 'Who was the last Tsar of Russia?',
    options: ['Peter the Great', 'Ivan the Terrible', 'Nicholas II', 'Alexander II'],
    correctIndex: 2,
  },
  {
    id: 40,
    category: 'HISTORY',
    difficulty: 'hard',
    question: 'What treaty ended World War I?',
    options: ['Treaty of Paris', 'Treaty of Versailles', 'Treaty of Vienna', 'Treaty of Rome'],
    correctIndex: 1,
  },
];

export const CATEGORIES = ['MATH', 'SCIENCE', 'ENGLISH', 'HISTORY'] as const;
export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export function getRandomQuestions(count: number = 10): Question[] {
  const shuffled = [...QUESTIONS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function getQuestionsByCategory(category: string): Question[] {
  return QUESTIONS.filter(q => q.category === category);
}

export function getRandomCategory(): string {
  const randomIndex = Math.floor(Math.random() * CATEGORIES.length);
  return CATEGORIES[randomIndex];
}

export function getDifficultyMultiplier(difficulty: Difficulty): number {
  const multipliers = {
    easy: 1,
    medium: 1.5,
    hard: 2,
  };
  return multipliers[difficulty];
}
