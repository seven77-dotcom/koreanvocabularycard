document.addEventListener("DOMContentLoaded", () => {
  // --- DOM 元素選擇 (統一管理) ---
  const koreanWordEl = document.getElementById("korean-word");
  const romanizationEl = document.getElementById("romanization");
  const chineseWordEl = document.getElementById("chinese-word");
  const speakBtn = document.getElementById("speak-btn");
  const categorySelect = document.getElementById("category-select");

  // 模式切換
  const learnModeBtn = document.getElementById("learn-mode-btn");
  const quizModeBtn = document.getElementById("quiz-mode-btn");
  const cardView = document.getElementById("card-view");
  const navButtons = document.getElementById("nav-buttons");
  const quizView = document.getElementById("quiz-view");

  // 控制區元件
  const learnModeControls = document.getElementById("learn-mode-controls");
  const quizModeDescription = document.getElementById("quiz-mode-description");

  // 彈窗: 40音表
  const hangulBtn = document.getElementById("toggle-hangul");
  const hangulModal = document.getElementById("hangul-modal");
  const closeHangul = document.getElementById("close-hangul");

  // 彈窗: 單字總覽
  const wordlistBtn = document.getElementById("toggle-wordlist");
  const wordlistModal = document.getElementById("wordlist-modal");
  const closeWordlist = document.getElementById("close-wordlist");
  const wordlistBody = document.getElementById("wordlist-body");

  // 測驗區塊
  const questionEl = document.getElementById('question');
  const answerInput = document.getElementById('answer-input');
  const feedbackEl = document.getElementById('feedback');
  const scoreEl = document.getElementById('score');
  const submitBtn = document.getElementById('submit-btn');
  const nextQuestionBtn = document.getElementById('next-question-btn');
  const numberOfQuizEl = document.getElementById('number-of-quiz');

  // --- 狀態與資料 ---
  let currentIndex = 0;
  let synth = null;
  let koreanVoice = null;
    
  // ** NEW: 替換原本的單字庫 **
  let allWordDatabases = {}; // 用來存放從 JSON 載入的所有單字
  let words = []; // 用來存放當前選中分類的單字

  // Quiz State
  let quizLimit = 10;
  let quizCorrect = 0;
  let quizTotal = 0;
  let currentQuizWord = null;
  let quizType = '';


  // --- 函式 ---

  // ** NEW: 載入 JSON 資料並初始化應用的主函式 **
  async function loadDataAndInitialize() {
    try {
      const response = await fetch('words.json');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      allWordDatabases = await response.json();
      
      // 資料載入成功後，才設定預設單字並初始化
      words = allWordDatabases[categorySelect.value] || allWordDatabases['people'];
      
      initializeSpeech();
      updateWord();
      
    } catch (e) {
      console.error("無法載入單字庫 (Could not load word database):", e);
      // 在畫面上顯示錯誤
      koreanWordEl.textContent = "錯誤";
      chineseWordEl.textContent = "無法載入單字庫，請檢查 words.json 檔案是否存在。";
    }
  }

  // ✅ **更新後的語音初始化函式**
  function initializeSpeech() {
    if ('speechSynthesis' in window) {
      synth = window.speechSynthesis;
      
      const loadVoices = () => {
        const voices = synth.getVoices();
        koreanVoice = voices.find(voice => voice.lang === 'ko-KR');

        if (!koreanVoice) {
            // 再次嘗試尋找，某些瀏覽器需要延遲
             setTimeout(() => {
                const voices = synth.getVoices();
                koreanVoice = voices.find(voice => voice.lang === 'ko-KR');
                if(!koreanVoice) {
                    disableSpeakButton();
                }
            }, 200);
        }
      };

      loadVoices();
      if (synth.onvoiceschanged !== undefined) {
        synth.onvoiceschanged = loadVoices;
      }

    } else {
      disableSpeakButton();
    }
  }

  // ✅ **新的函式：禁用語音按鈕並提供提示**
  function disableSpeakButton() {
      speakBtn.disabled = true;
      speakBtn.style.opacity = '0.5';
      speakBtn.style.cursor = 'not-allowed';
      speakBtn.title = '您的瀏覽器不支援語音，建議使用 Chrome 或 Safari 開啟。';
  }


  function updateWord() {
    if (!words || words.length === 0) return;
    const word = words[currentIndex];
    koreanWordEl.textContent = word.word;
    romanizationEl.textContent = word.romanization;
    chineseWordEl.textContent = word.meaning;
  }

  function setupQuiz() {
    if (quizTotal >= quizLimit) {
      questionEl.textContent = "🎉 測驗完成！";
      answerInput.disabled = true;
      submitBtn.classList.add("hidden");
      nextQuestionBtn.classList.remove("hidden"); 
      nextQuestionBtn.textContent = "重新測驗";
      feedbackEl.textContent = "";
      numberOfQuizEl.textContent = `進度: ${quizLimit} / ${limit}`;
      scoreEl.textContent = `最終分數: ${quizCorrect}`;
      return;
    }

    nextQuestionBtn.textContent = "下一題";
    const selectedCategory = categorySelect.value;
    // ** UPDATED: 從 allWordDatabases 讀取資料 **
    words = allWordDatabases[selectedCategory] || allWordDatabases['people'];

    answerInput.value = '';
    feedbackEl.textContent = '';
    answerInput.disabled = false;
    answerInput.classList.remove('border-green-500', 'border-red-500');
    submitBtn.classList.remove('hidden');
    nextQuestionBtn.classList.add('hidden');

    currentQuizWord = words[Math.floor(Math.random() * words.length)];

    if (Math.random() > 0.5) {
      quizType = 'chinese';
      questionEl.textContent = currentQuizWord.word;
      answerInput.lang = 'zh-Hant';
    } else {
      quizType = 'korean';
      questionEl.textContent = currentQuizWord.meaning;
      answerInput.lang = 'ko';
    }
    numberOfQuizEl.textContent = `進度: ${quizTotal + 1} / ${quizLimit}`;
    scoreEl.textContent = `分數: ${quizCorrect}`;
  }
  
  function resetQuiz() {
      quizCorrect = 0;
      quizTotal = 0;
      setupQuiz();
  }

  function checkAnswer() {
    const userAnswer = answerInput.value.trim();
    if (!userAnswer) return;

    const correctAnswer = quizType === 'chinese' ? currentQuizWord.meaning : currentQuizWord.word;

    if (userAnswer === correctAnswer) {
      feedbackEl.textContent = '正確！';
      feedbackEl.className = 'mt-3 text-lg font-semibold text-green-500';
      answerInput.classList.add('border-green-500');
      quizCorrect++;
    } else {
      feedbackEl.innerHTML = `錯誤！正確答案是：<span class="font-bold text-indigo-600">${correctAnswer}</span>`;
      feedbackEl.className = 'mt-3 text-lg font-semibold text-red-500';
      answerInput.classList.add('border-red-500');
    }

    quizTotal++;
    numberOfQuizEl.textContent = `進度: ${quizTotal} / ${quizLimit}`;
    scoreEl.textContent = `分數: ${quizCorrect}`;
    answerInput.disabled = true;
    submitBtn.classList.add('hidden');
    nextQuestionBtn.classList.remove('hidden');
  }


  // --- 事件監聽器 ---
  
  // 上/下一字
  document.getElementById("next-btn").addEventListener("click", () => {
    if (!words || words.length === 0) return;
    currentIndex = (currentIndex + 1) % words.length;
    updateWord();
  });
  document.getElementById("prev-btn").addEventListener("click", () => {
    if (!words || words.length === 0) return;
    currentIndex = (currentIndex - 1 + words.length) % words.length;
    updateWord();
  });

  // 發音
  speakBtn.addEventListener("click", () => {
    if (!synth || !words || words.length === 0) return;
    const word = words[currentIndex].word;
    const utter = new SpeechSynthesisUtterance(word);
    
    utter.lang = "ko-KR";
    if (koreanVoice) {
      utter.voice = koreanVoice;
    }
    utter.pitch = 1;
    utter.rate = 0.9;
    synth.speak(utter);
  });

  // 分類切換
  categorySelect.addEventListener("change", (e) => {
    const category = e.target.value;
    // ** UPDATED: 從 allWordDatabases 讀取資料 **
    words = allWordDatabases[category];
    currentIndex = 0;
    updateWord();

    if (!quizView.classList.contains("hidden")) {
      resetQuiz();
    }
  });

  // 模式切換
  learnModeBtn.addEventListener("click", () => {
    quizView.classList.add("hidden");
    cardView.classList.remove("hidden");
    navButtons.classList.remove("hidden");
    
    learnModeControls.classList.remove("hidden");
    quizModeDescription.classList.add("hidden");

    learnModeBtn.classList.add("bg-indigo-500", "text-white");
    learnModeBtn.classList.remove("text-gray-700");
    quizModeBtn.classList.add("text-gray-700");
    quizModeBtn.classList.remove("bg-indigo-500", "text-white");
  });

  quizModeBtn.addEventListener("click", () => {
    cardView.classList.add("hidden");
    navButtons.classList.add("hidden");
    quizView.classList.remove("hidden");
    resetQuiz();
    
    learnModeControls.classList.add("hidden");
    quizModeDescription.classList.remove("hidden");

    quizModeBtn.classList.add("bg-indigo-500", "text-white");
    quizModeBtn.classList.remove("text-gray-700");
    learnModeBtn.classList.add("text-gray-700");
    learnModeBtn.classList.remove("bg-indigo-500", "text-white");
  });

  // 單字總覽
  wordlistBtn.addEventListener("click", () => {
    const selectedCategory = categorySelect.value;
    // ** UPDATED: 從 allWordDatabases 讀取資料 **
    const wordsToShow = allWordDatabases[selectedCategory] || [];
    wordlistBody.innerHTML = "";

    wordsToShow.forEach(word => {
      const row = document.createElement("tr");
      row.className = "hover:bg-indigo-50 cursor-pointer";
      row.onclick = () => {
        const selectedIndex = words.findIndex(w => w.word === word.word);
        if (selectedIndex !== -1) {
            currentIndex = selectedIndex;
            updateWord();
        }
        wordlistModal.classList.add("hidden");
        if(!quizView.classList.contains("hidden")) {
            learnModeBtn.click();
        }
        cardView.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      row.innerHTML = `
        <td class="px-4 py-2 border-b">${word.word}</td>
        <td class="px-4 py-2 border-b">${word.meaning}</td>
        <td class="px-4 py-2 border-b">${word.romanization}</td>
      `;
      wordlistBody.appendChild(row);
    });
    wordlistModal.classList.remove("hidden");
  });
  closeWordlist.addEventListener("click", () => {
    wordlistModal.classList.add("hidden");
  });
  
  // 40音表
  hangulBtn.addEventListener("click", () => {
    hangulModal.classList.remove("hidden");
  });
  closeHangul.addEventListener("click", () => {
    hangulModal.classList.add("hidden");
  });

  // 測驗按鈕
  submitBtn.addEventListener('click', checkAnswer);
  answerInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !submitBtn.classList.contains('hidden')) {
      checkAnswer();
    }
  });
  nextQuestionBtn.addEventListener('click', () => {
      if(nextQuestionBtn.textContent === "重新測驗") {
          resetQuiz();
      } else {
          setupQuiz();
      }
  });

  // --- 初始化 ---
  // ** NEW: 執行新的主函式來載入資料並啟動應用 **
  loadDataAndInitialize();
});