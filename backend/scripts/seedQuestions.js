const mongoose = require('mongoose');
const Question = require('../models/Question');
const dotenv = require('dotenv');

dotenv.config();

const questions = [
  {
    prompt: "Name something people do when they wake up",
    category: "Daily Life",
    answers: [
      { text: "Brush teeth", score: 35, variations: ["brushing teeth", "brush"] },
      { text: "Check phone", score: 28, variations: ["look at phone", "check messages"] },
      { text: "Stretch", score: 15, variations: ["stretching"] },
      { text: "Drink water", score: 10, variations: ["drink", "water"] },
      { text: "Go to bathroom", score: 8, variations: ["pee", "toilet", "bathroom"] },
      { text: "Turn off alarm", score: 4, variations: ["snooze", "alarm"] }
    ]
  },
  {
    prompt: "Name a fruit that is red",
    category: "Food",
    answers: [
      { text: "Apple", score: 45, variations: ["apples"] },
      { text: "Strawberry", score: 30, variations: ["strawberries"] },
      { text: "Cherry", score: 15, variations: ["cherries"] },
      { text: "Watermelon", score: 5, variations: [] },
      { text: "Raspberry", score: 5, variations: ["raspberries"] }
    ]
  },
  {
    prompt: "Name something you find in a toolbox",
    category: "Tools",
    answers: [
      { text: "Hammer", score: 40, variations: [] },
      { text: "Screwdriver", score: 35, variations: [] },
      { text: "Wrench", score: 15, variations: ["spanner"] },
      { text: "Nails", score: 5, variations: [] },
      { text: "Tape measure", score: 5, variations: ["measuring tape"] }
    ]
  }
];

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/survey-clash')
  .then(async () => {
    console.log('Connected to MongoDB');
    await Question.deleteMany({});
    await Question.insertMany(questions);
    console.log('Questions seeded successfully');
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
