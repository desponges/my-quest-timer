let quizData = [];
let currentQuestionIndex = 0;
let score = 0;
let timer;
let timeLeft;
let totalTime = 0;
let userAnswers = [];
let quizRunning = false;

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    const content = e.target.result;
    parseQuestions(content);
  };
  reader.readAsText(file);

  // Show file info
  document.getElementById('fileName').textContent = file.name;
  document.getElementById('fileInfo').style.display = 'block';
  document.getElementById('errorMessage').style.display = 'none';
}

function parseQuestions(content) {
  const lines = content.split('\n');
  quizData = [];
  let currentQuestion = null;
  let questionCount = 0;

  for (let line of lines) {
    line = line.trim();

    if (line.length === 0) continue;

    // Detect question (not indented and ending with ? or :)
    if (!line.startsWith(' ') && !line.startsWith('\t') && (line.endsWith('?') || line.endsWith(':'))) {
      if (currentQuestion) {
        quizData.push(currentQuestion);
        questionCount++;
      }
      currentQuestion = {
        question: line,
        options: [],
        answer: ""
      };
    }
    // Detect answer option (indented or after question)
    else if (currentQuestion && (line.startsWith(' ') || line.startsWith('\t') || currentQuestion.options.length < 4)) {
      const option = line.trim();
      const isCorrect = option.includes('(correct)');

      if (isCorrect) {
        currentQuestion.answer = option.replace('(correct)', '').trim();
      }

      currentQuestion.options.push(option.replace('(correct)', '').trim());
    }
  }

  if (currentQuestion) {
    quizData.push(currentQuestion);
    questionCount++;
  }

  // Update UI
  document.getElementById('questionCount').textContent = questionCount;

  // Enable start button if valid questions found
  if (quizData.length > 0 && quizData.every(q => q.options.length > 0 && q.answer)) {
    document.getElementById('errorMessage').style.display = 'none';
    document.getElementById('startBtn').disabled = false;

    // Show success message (replace previous content)
    const fileInfo = document.getElementById('fileInfo');
    const fileName = document.getElementById('fileName').textContent;
    fileInfo.innerHTML = `
      <strong>File uploaded:</strong> ${fileName}
      <br><strong>Questions found:</strong> ${questionCount}
      <br><strong>✅ Valid questions found! Click "Start Quiz" to begin.</strong>
    `;
  } else {
    showError('Invalid question format. Please check your file format.');
  }
}

function showError(message) {
  const errorDiv = document.getElementById('errorMessage');
  errorDiv.textContent = message;
  errorDiv.style.display = 'block';
}

function adjustTime(change) {
  const timeInput = document.getElementById('quizTime');
  let newTime = parseInt(timeInput.value) + change;
  newTime = Math.max(1, Math.min(120, newTime));
  timeInput.value = newTime;
  if (quizRunning) resetTimer(newTime * 60);
}

function resetTimer(newTime) {
  timeLeft = totalTime = newTime;
  updateTimerDisplay();
}

function startQuiz() {
  const minutes = parseInt(document.getElementById('quizTime').value) || 10;
  timeLeft = totalTime = minutes * 60;

  document.getElementById('upload-section').style.display = 'none';
  document.getElementById('quiz-section').style.display = 'block';
  document.getElementById('results-section').style.display = 'none';

  // Initialize quiz state BEFORE showing question
  userAnswers = new Array(quizData.length).fill(null);
  quizRunning = true;

  updateTimerDisplay();
  startTimer();
  showQuestion();
}

function startTimer() {
  clearInterval(timer);
  timer = setInterval(function () {
    timeLeft--;
    updateTimerDisplay();

    if (timeLeft <= 0) {
      clearInterval(timer);
      if (quizRunning) {
        submitQuiz();
      }
    }
  }, 1000);
}

function updateTimerDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const display = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  document.querySelector('.timer-text').textContent = display;

  if (totalTime > 0) {
    const percentage = timeLeft / totalTime;
    const circumference = 283;
    const offset = circumference * (1 - percentage);
    document.querySelector('.timer-progress').style.strokeDashoffset = offset;

    if (percentage < 0.25) {
      document.querySelector('.timer-progress').style.stroke = '#dc3545';
    } else if (percentage < 0.5) {
      document.querySelector('.timer-progress').style.stroke = '#ffc107';
    } else {
      document.querySelector('.timer-progress').style.stroke = '#28a745';
    }
  }
}

function showQuestion() {
  console.log('=== showQuestion called ===');
  console.log('quizRunning:', quizRunning);
  console.log('quizData:', quizData);
  console.log('currentQuestionIndex:', currentQuestionIndex);
  console.log('quizData.length:', quizData ? quizData.length : 'undefined');

  if (!quizRunning) {
    console.log('❌ Quiz not running, returning');
    return;
  }

  if (!quizData || quizData.length === 0) {
    console.error('❌ No quiz data available');
    return;
  }

  if (currentQuestionIndex >= quizData.length) {
    console.error('❌ Question index out of bounds');
    return;
  }

  console.log('✅ All checks passed, showing question...');

  document.querySelector('.question-counter').textContent =
    `Question ${currentQuestionIndex + 1}/${quizData.length}`;

  const q = quizData[currentQuestionIndex];
  console.log('Current question:', q);

  let optionsHtml = q.options.map((opt, i) => {
    const isSelected = userAnswers[currentQuestionIndex] === opt;
    return `<div class="option ${isSelected ? 'selected' : ''}" onclick="selectOption(this, '${opt.replace(/'/g, "\\'")}')">
            ${opt}
        </div>`;
  }).join('');

  const quizHtml = `
        <div class="question">
            <h3>${q.question}</h3>
            <div class="options">${optionsHtml}</div>
        </div>
    `;

  console.log('Quiz HTML:', quizHtml);

  const quizElement = document.getElementById('quiz');
  console.log('Quiz element found:', quizElement);

  if (quizElement) {
    quizElement.innerHTML = quizHtml;
    console.log('✅ Question HTML set successfully');
  } else {
    console.error('❌ Quiz element not found!');
  }

  updateNavigationButtons();
}

function selectOption(element, optionValue) {
  document.querySelectorAll('.option').forEach(opt => {
    opt.classList.remove('selected');
  });

  element.classList.add('selected');
  userAnswers[currentQuestionIndex] = optionValue;
  updateNavigationButtons();
}

function updateNavigationButtons() {
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');

  prevBtn.disabled = currentQuestionIndex === 0;
  nextBtn.disabled = userAnswers[currentQuestionIndex] === null;

  if (currentQuestionIndex === quizData.length - 1) {
    nextBtn.style.display = 'none';
    submitBtn.style.display = 'inline-block';
  } else {
    nextBtn.style.display = 'inline-block';
    submitBtn.style.display = 'none';
  }
}

function previousQuestion() {
  if (currentQuestionIndex > 0) {
    currentQuestionIndex--;
    showQuestion();
  }
}

function nextQuestion() {
  if (currentQuestionIndex < quizData.length - 1) {
    currentQuestionIndex++;
    showQuestion();
  }
}

function submitQuiz() {
  clearInterval(timer);
  quizRunning = false;

  score = 0;
  for (let i = 0; i < quizData.length; i++) {
    if (userAnswers[i] === quizData[i].answer) {
      score++;
    }
  }

  document.getElementById('quiz-section').style.display = 'none';
  document.getElementById('results-section').style.display = 'block';
  document.getElementById('score-display').textContent = `Your score: ${score}/${quizData.length}`;
}

function showAnswers() {
  let reviewHtml = '';

  for (let i = 0; i < quizData.length; i++) {
    const q = quizData[i];
    const userAnswer = userAnswers[i];
    const isCorrect = userAnswer === q.answer;

    // Create options list with correct answer highlighted
    let optionsList = '';
    q.options.forEach(option => {
      const isCorrectOption = option === q.answer;
      const isUserChoice = option === userAnswer;
      let optionClass = '';
      let optionText = option;

      if (isCorrectOption) {
        optionClass = 'correct-option';
        optionText += ' ✓';
      } else if (isUserChoice && !isCorrect) {
        optionClass = 'wrong-option';
        optionText += ' ✗';
      }

      optionsList += `<li class="${optionClass}">${optionText}</li>`;
    });

    reviewHtml += `
      <div class="question-review ${isCorrect ? 'correct-answer' : 'wrong-answer'}">
        <h4>Question ${i + 1}: ${q.question}</h4>
        <p><strong>Your answer:</strong> ${userAnswer || 'Not answered'}</p>
        <p><strong>All options:</strong></p>
        <ul class="options-list">
          ${optionsList}
        </ul>
        ${!isCorrect ? `<p><strong>Correct answer:</strong> ${q.answer}</p>` : ''}
      </div>
    `;
  }

  document.getElementById('answers-review').innerHTML = reviewHtml;
  document.getElementById('answers-review').classList.remove('hidden');
}

function resetQuiz() {
  clearInterval(timer);
  quizRunning = false;
  currentQuestionIndex = 0;
  score = 0;
  userAnswers = [];

  document.getElementById('upload-section').style.display = 'block';
  document.getElementById('quiz-section').style.display = 'none';
  document.getElementById('results-section').style.display = 'none';
  document.getElementById('fileInput').value = '';
  document.getElementById('fileInfo').style.display = 'none';
  document.getElementById('errorMessage').style.display = 'none';
  document.getElementById('startBtn').disabled = true;
}

function retakeQuiz() {
  clearInterval(timer);
  quizRunning = false;
  currentQuestionIndex = 0;
  score = 0;
  userAnswers = [];

  // Hide results and show quiz section
  document.getElementById('results-section').style.display = 'none';
  document.getElementById('quiz-section').style.display = 'block';

  // Restart the quiz with the same questions
  const minutes = parseInt(document.getElementById('quizTime').value) || 10;
  timeLeft = totalTime = minutes * 60;

  // Initialize quiz state
  userAnswers = new Array(quizData.length).fill(null);
  quizRunning = true;

  updateTimerDisplay();
  startTimer();
  showQuestion();
}

function goBackToMain() {
  // Clear timer and stop quiz
  clearInterval(timer);
  quizRunning = false;

  // Reset all quiz state
  currentQuestionIndex = 0;
  score = 0;
  userAnswers = [];

  // Show upload section and hide others
  document.getElementById('upload-section').style.display = 'block';
  document.getElementById('quiz-section').style.display = 'none';
  document.getElementById('results-section').style.display = 'none';

  // Clear file input and info
  document.getElementById('fileInput').value = '';
  document.getElementById('fileInfo').style.display = 'none';
  document.getElementById('errorMessage').style.display = 'none';
  document.getElementById('startBtn').disabled = true;

  // Clear quiz data to allow new file upload
  quizData = [];
}

// Drag and drop functionality
document.addEventListener('DOMContentLoaded', function () {
  const uploadArea = document.querySelector('.upload-area');

  uploadArea.addEventListener('dragover', function (e) {
    e.preventDefault();
    uploadArea.style.background = '#e8f5e8';
  });

  uploadArea.addEventListener('dragleave', function (e) {
    e.preventDefault();
    uploadArea.style.background = 'white';
  });

  uploadArea.addEventListener('drop', function (e) {
    e.preventDefault();
    uploadArea.style.background = 'white';

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type === 'text/plain' || file.name.endsWith('.csv')) {
        document.getElementById('fileInput').files = files;
        handleFileUpload({ target: { files: files } });
      } else {
        showError('Please upload a .txt or .csv file.');
      }
    }
  });

}); 