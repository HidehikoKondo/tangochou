// Game State Variables
let selectedWords = [];
let poolWords = []; // The pool from which dummy options are pulled
let currentQuestionIndex = 0;
let score = 0;
let quizMode = 'en-ja'; // 'en-ja', 'ja-en', 'spelling'
let difficulty = '最重要単語'; // '最重要単語', '標準単語', 'すべて'
let isAnswered = false;
let incorrectWordsList = []; // Array of { word: wordObject, userResponse: string, isCorrect: boolean }
let isReviewMode = false;

// DOM Elements
const screenStart = document.getElementById('screen-start');
const screenQuiz = document.getElementById('screen-quiz');
const screenResults = document.getElementById('screen-results');

const selectDifficulty = document.getElementById('select-difficulty');
const selectMode = document.getElementById('select-mode');
const count10 = document.getElementById('count-10');

const quizProgressText = document.getElementById('quiz-progress-text');
const quizProgressBar = document.getElementById('quiz-progress-bar');
const quizBadgeCategory = document.getElementById('quiz-badge-category');
const quizPromptLabel = document.getElementById('quiz-prompt-label');
const questionDisplay = document.getElementById('question-display');

const optionsContainer = document.getElementById('options-container');
const typingContainer = document.getElementById('typing-container');
const inputSpelling = document.getElementById('input-spelling');
const btnSubmitTyping = document.getElementById('btn-submit-typing');

const quizFeedbackContainer = document.getElementById('quiz-feedback-container');
const quizFeedbackText = document.getElementById('quiz-feedback-text');

const btnStart = document.getElementById('btn-start');
const btnNext = document.getElementById('btn-next');
const btnRestart = document.getElementById('btn-restart');
const btnReview = document.getElementById('btn-review');

const resultsScore = document.getElementById('results-score');
const resultsAccuracy = document.getElementById('results-accuracy');
const resultsMessage = document.getElementById('results-message');
const resultTableBody = document.getElementById('result-table-body');
const wrongCountBadge = document.getElementById('wrong-count-badge');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  btnStart.addEventListener('click', () => startQuiz(false));
  btnNext.addEventListener('click', handleNextQuestion);
  btnSubmitTyping.addEventListener('click', checkTypingAnswer);
  btnRestart.addEventListener('click', resetToTitle);
  btnReview.addEventListener('click', () => startQuiz(true));
  
  inputSpelling.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      checkTypingAnswer();
    }
  });
});

// Helper: Shuffle Array (Fisher-Yates)
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Start Quiz Game
function startQuiz(reviewMode = false) {
  isReviewMode = reviewMode;

  if (isReviewMode) {
    // Review Mode: Filter and use only the wrong answers from previous run
    const wrongWords = incorrectWordsList
      .filter(item => !item.isCorrect)
      .map(item => item.word);
    
    selectedWords = shuffleArray(wrongWords);
  } else {
    // Normal Mode: Configure based on user selections
    difficulty = selectDifficulty.value;
    quizMode = selectMode.value;
    const limit10 = count10.checked;

    // Filter words by difficulty
    if (difficulty === 'すべて') {
      poolWords = [...WORD_LIST];
    } else {
      poolWords = WORD_LIST.filter(w => w.category === difficulty);
    }

    // Shuffle and pick word list size
    const shuffled = shuffleArray(poolWords);
    const limit = limit10 ? Math.min(10, shuffled.length) : shuffled.length;
    selectedWords = shuffled.slice(0, limit);
  }

  // Reset Game States
  currentQuestionIndex = 0;
  score = 0;
  incorrectWordsList = [];
  isAnswered = false;

  // Toggle Screen Views
  screenStart.classList.add('d-none');
  screenResults.classList.add('d-none');
  screenQuiz.classList.remove('d-none');

  showQuestion();
}

// Render the Current Question
function showQuestion() {
  isAnswered = false;
  
  // Clear layout feedback
  quizFeedbackContainer.classList.add('d-none');
  quizFeedbackText.className = 'fw-bold mb-3';
  quizFeedbackText.innerText = '';
  optionsContainer.innerHTML = '';
  inputSpelling.value = '';
  
  // Progress indicators
  const total = selectedWords.length;
  const progressPercent = (currentQuestionIndex / total) * 100;
  quizProgressBar.style.width = `${progressPercent}%`;
  quizProgressText.innerText = `問題 ${currentQuestionIndex + 1} / ${total}`;
  
  const currentWord = selectedWords[currentQuestionIndex];
  quizBadgeCategory.innerText = currentWord.category;
  
  // Switch layout based on mode
  if (quizMode === 'en-ja') {
    optionsContainer.classList.remove('d-none');
    typingContainer.classList.add('d-none');
    
    quizPromptLabel.innerText = '次の英単語の正しい日本語訳を選んでください：';
    questionDisplay.innerText = currentWord.word;
    
    generateFourChoices(currentWord.meaning, 'meaning');
  } else if (quizMode === 'ja-en') {
    optionsContainer.classList.remove('d-none');
    typingContainer.classList.add('d-none');
    
    quizPromptLabel.innerText = '次の日本語訳が表す正しい英単語を選んでください：';
    questionDisplay.innerText = currentWord.meaning;
    
    generateFourChoices(currentWord.word, 'word');
  } else if (quizMode === 'spelling') {
    optionsContainer.classList.add('d-none');
    typingContainer.classList.remove('d-none');
    
    quizPromptLabel.innerText = '次の日本語訳を表す英単語を正しく入力してください：';
    questionDisplay.innerText = currentWord.meaning;
    
    // Focus typing input
    setTimeout(() => inputSpelling.focus(), 100);
  }
}

// Generate Choices for Multiple-choice mode
function generateFourChoices(correctVal, key) {
  // Get all unique potential dummy options
  const otherOptions = poolWords
    .filter(item => item[key] !== correctVal)
    .map(item => item[key]);
  
  // Deduplicate and shuffle
  const uniqueOthers = Array.from(new Set(otherOptions));
  const shuffledOthers = shuffleArray(uniqueOthers);
  
  // Take 3 dummy choices and combine with correct answer
  const choices = [correctVal, ...shuffledOthers.slice(0, 3)];
  const shuffledChoices = shuffleArray(choices);
  
  // Render options as buttons
  shuffledChoices.forEach(choice => {
    const btn = document.createElement('button');
    btn.className = 'btn-choice';
    btn.innerText = choice;
    btn.addEventListener('click', () => checkChoiceAnswer(btn, choice, correctVal));
    optionsContainer.appendChild(btn);
  });
}

// Validate Choice Selection
function checkChoiceAnswer(clickedBtn, selectedVal, correctVal) {
  if (isAnswered) return;
  isAnswered = true;
  
  const currentWord = selectedWords[currentQuestionIndex];
  const isCorrect = (selectedVal === correctVal);
  
  // Mark clicked button
  if (isCorrect) {
    clickedBtn.classList.add('correct');
    score++;
    showFeedback(true, '正解です！ 🎉');
  } else {
    clickedBtn.classList.add('incorrect');
    showFeedback(false, `残念！正解は「 ${correctVal} 」です。`);
  }
  
  // Highlight correct choice for user
  const choiceButtons = optionsContainer.querySelectorAll('.btn-choice');
  choiceButtons.forEach(btn => {
    btn.disabled = true;
    if (btn.innerText === correctVal && !isCorrect) {
      btn.classList.add('correct');
    }
  });

  // Track results
  incorrectWordsList.push({
    word: currentWord,
    userResponse: selectedVal,
    isCorrect: isCorrect
  });
}

// Validate spelling input
function checkTypingAnswer() {
  if (isAnswered) return;
  
  const userInput = inputSpelling.value.trim();
  if (userInput === '') return; // Don't submit empty values
  
  isAnswered = true;
  inputSpelling.disabled = true;
  btnSubmitTyping.disabled = true;
  
  const currentWord = selectedWords[currentQuestionIndex];
  const correctVal = currentWord.word.trim();
  const isCorrect = (userInput.toLowerCase() === correctVal.toLowerCase());
  
  if (isCorrect) {
    score++;
    showFeedback(true, '正解です！ 🎉');
  } else {
    showFeedback(false, `残念！正解は「 ${correctVal} 」です。`);
  }
  
  // Track results
  incorrectWordsList.push({
    word: currentWord,
    userResponse: userInput,
    isCorrect: isCorrect
  });
}

// Show visual feedback panel
function showFeedback(isCorrect, message) {
  quizFeedbackText.innerText = message;
  quizFeedbackText.classList.add(isCorrect ? 'text-success' : 'text-danger');
  quizFeedbackContainer.classList.remove('d-none');
}

// Move to next question or show results
function handleNextQuestion() {
  inputSpelling.disabled = false;
  btnSubmitTyping.disabled = false;

  currentQuestionIndex++;
  if (currentQuestionIndex < selectedWords.length) {
    showQuestion();
  } else {
    showResults();
  }
}

// Show Game Over and Score details
function showResults() {
  screenQuiz.classList.add('d-none');
  screenResults.classList.remove('d-none');

  const total = selectedWords.length;
  resultsScore.innerText = `${score} / ${total}`;
  
  const accuracy = Math.round((score / total) * 100);
  resultsAccuracy.innerText = accuracy;
  
  // Message based on accuracy
  if (accuracy === 100) {
    resultsMessage.innerText = '素晴らしい！パーフェクト達成です！ 🏆🎉';
  } else if (accuracy >= 80) {
    resultsMessage.innerText = '実力十分です！よく頑張りました！ 👍✨';
  } else if (accuracy >= 50) {
    resultsMessage.innerText = 'あともう一息！復習して満点を目指そう！ 💪⚡';
  } else {
    resultsMessage.innerText = '少し難しかったかもしれません。復習から始めましょう！ 📖';
  }
  
  // Populate results table
  resultTableBody.innerHTML = '';
  incorrectWordsList.forEach(item => {
    const tr = document.createElement('tr');
    
    // Status Badge
    const tdStatus = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `status-badge ${item.isCorrect ? 'badge-correct' : 'badge-incorrect'}`;
    badge.innerText = item.isCorrect ? '正解' : '不正解';
    tdStatus.appendChild(badge);
    
    // Word Display
    const tdWord = document.createElement('td');
    tdWord.className = 'fw-semibold';
    tdWord.innerText = item.word.word;
    
    // Answer detail comparison
    const tdAnswer = document.createElement('td');
    if (item.isCorrect) {
      tdAnswer.innerHTML = `<span class="text-success small">${item.word.meaning}</span>`;
    } else {
      if (quizMode === 'spelling') {
        tdAnswer.innerHTML = `
          <span class="text-decoration-line-through text-danger small">${item.userResponse || '(未入力)'}</span><br>
          <span class="text-success fw-bold">${item.word.word}</span> <span class="text-secondary small">(${item.word.meaning})</span>
        `;
      } else {
        tdAnswer.innerHTML = `
          <span class="text-decoration-line-through text-danger small">${item.userResponse}</span><br>
          <span class="text-success fw-bold">${quizMode === 'en-ja' ? item.word.meaning : item.word.word}</span>
        `;
      }
    }
    
    tr.appendChild(tdStatus);
    tr.appendChild(tdWord);
    tr.appendChild(tdAnswer);
    
    resultTableBody.appendChild(tr);
  });
  
  // Setup review button if any wrong answers exist
  const wrongCount = total - score;
  if (wrongCount > 0) {
    wrongCountBadge.innerText = wrongCount;
    btnReview.classList.remove('d-none');
  } else {
    btnReview.classList.add('d-none');
  }
}

// Reset entire state back to start screen
function resetToTitle() {
  screenResults.classList.add('d-none');
  screenStart.classList.remove('d-none');
}
