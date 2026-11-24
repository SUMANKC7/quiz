// BUZZER ROUND: 20 questions = 4 per category (same 5 categories as General).
// Shown to the host as numbers 1-20 in the order below (Tech 1-4, Science 5-8, ...).
// Each question: [question, answer] or [question, answer, "media/file"]
window.BUZZER_QUESTIONS = {
  "Tech": [
    ["Who is the CEO of Tesla?", "Elon Musk"],
    ["What does RAM stand for?", "Random Access Memory"],
    ["Which company owns YouTube?", "Google (Alphabet)"],
    ["What does SQL stand for?", "Structured Query Language"]
  ],
  "Science": [
    ["Which blood group is the universal donor?", "O negative"],
    ["What is the chemical formula of table salt?", "NaCl"],
    ["Which planet is famous for its rings?", "Saturn"],
    ["What is the SI unit of electric current?", "Ampere"]
  ],
  "Math": [
    ["What is 7 x 8?", "56"],
    ["What is 25 squared?", "625"],
    ["How many degrees are in a right angle?", "90"],
    ["What is the LCM of 4 and 6?", "12"]
  ],
  "GK": [
    ["Who was the first person to walk on the Moon?", "Neil Armstrong"],
    ["What is the capital of Australia?", "Canberra"],
    ["What is the national animal of Nepal?", "Cow"],
    ["How many days are in a leap year?", "366"]
  ],
  "Audio/Visual": [
    ["Sample: Identify the logo on screen.", "Replace with answer"],
    ["Sample: Identify the song played.", "Replace with answer"],
    ["Sample: Identify the landmark shown.", "Replace with answer"],
    ["Sample: Identify the sound.", "Replace with answer"]
  ]
};
