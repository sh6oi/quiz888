import {
  ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Eye,
  EyeOff,
  FileText,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import MriScanner3D, { SpinMode } from './components/MriScanner3D';
import { MRI_QUESTIONS } from './data/mriQuestions';
import {
  createDefaultGroups,
  MriQuestion,
  OptionKey,
  QUIZ_LENGTH,
  QuizGroup,
  shuffleArray,
} from './types/quiz';

const OPTION_KEYS: OptionKey[] = ['a', 'b', 'c', 'd'];
const STORAGE_GROUPS_KEY = 'mri_quiz_groups_v3';

type QuizStage = 'idle' | 'questioning' | 'answers';
type ModalView = 'none' | 'upload' | 'bank';

function loadSavedGroups(): QuizGroup[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_GROUPS_KEY);
    if (!raw) return createDefaultGroups();
    const parsed = JSON.parse(raw) as QuizGroup[];
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every(
        (g) =>
          g &&
          typeof g.id === 'string' &&
          typeof g.name === 'string' &&
          Array.isArray(g.bank) &&
          g.bank.length >= 10 &&
          Array.isArray(g.roundQuestions) &&
          g.roundQuestions.length > 0
      )
    ) {
      return parsed;
    }
  } catch {
    // Ignore malformed localStorage
  }
  return createDefaultGroups();
}

export default function App() {
  const [groups, setGroups] = useState<QuizGroup[]>(() => loadSavedGroups());
  const [activeGroupId, setActiveGroupId] = useState<string>(
    () => loadSavedGroups()[0]?.id ?? 'group-a'
  );

  const [stage, setStage] = useState<QuizStage>('idle');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userChoices, setUserChoices] = useState<Record<number, OptionKey>>({});
  const [isQuestionVisible, setIsQuestionVisible] = useState(true);
  const [revealedCount, setRevealedCount] = useState(0);
  const [isAutoRevealing, setIsAutoRevealing] = useState(false);
  const [spinMode, setSpinMode] = useState<SpinMode>('full');
  const [pulseTrigger, setPulseTrigger] = useState(0);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [modalView, setModalView] = useState<ModalView>('none');

  // Data Show Fullscreen state
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const enteredNativeFullscreenRef = useRef(false);

  // Lecture Upload state
  const [uploadTarget, setUploadTarget] = useState<'active' | 'all'>('active');
  const [lectureTextInput, setLectureTextInput] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_GROUPS_KEY, JSON.stringify(groups));
    } catch {
      // Ignore storage quota errors
    }
  }, [groups]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? groups[0],
    [groups, activeGroupId]
  );

  const selectedQuestions = activeGroup?.roundQuestions ?? [];
  const quizCount = selectedQuestions.length;
  const currentQuestion = selectedQuestions[currentIndex] ?? null;

  const startGroupQuiz = useCallback(
    (targetGroupId?: string, reshuffleFromBank = false) => {
      const targetId = targetGroupId ?? activeGroup.id;
      if (reshuffleFromBank) {
        setGroups((prev) =>
          prev.map((g) => {
            if (g.id !== targetId) return g;
            const freshRound = shuffleArray(g.bank).slice(
              0,
              Math.min(QUIZ_LENGTH, g.bank.length)
            );
            return { ...g, roundQuestions: freshRound, completed: false };
          })
        );
      }
      setActiveGroupId(targetId);
      setCurrentIndex(0);
      setUserChoices({});
      setRevealedCount(0);
      setIsAutoRevealing(false);
      setIsQuestionVisible(true);
      setSpinMode('full');
      setStage('questioning');
      setModalView('none');
      setPulseTrigger((c) => c + 1);
    },
    [activeGroup.id]
  );

  const handleSelectGroup = useCallback((groupId: string) => {
    setActiveGroupId(groupId);
    setCurrentIndex(0);
    setUserChoices({});
    setRevealedCount(0);
    setIsAutoRevealing(false);
    setIsQuestionVisible(true);
    setSpinMode('full');
    setStage('questioning');
    setPulseTrigger((c) => c + 1);
  }, []);

  const handleNextQuestion = useCallback(() => {
    if (currentIndex + 1 < selectedQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setPulseTrigger((c) => c + 1);
    } else {
      setIsAutoRevealing(false);
      setRevealedCount(0);
      setGroups((prev) =>
        prev.map((g) =>
          g.id === activeGroup.id ? { ...g, completed: true } : g
        )
      );
      setStage('answers');
      setPulseTrigger((c) => c + 1);
    }
  }, [currentIndex, selectedQuestions.length, activeGroup.id]);

  const handleSelectOption = useCallback(
    (option: OptionKey) => {
      if (!currentQuestion) return;
      setUserChoices((prev) => ({
        ...prev,
        [currentQuestion.id]: option,
      }));
    },
    [currentQuestion]
  );

  const handleRevealNextAnswer = useCallback(() => {
    setIsAutoRevealing(false);
    setRevealedCount((prev) => Math.min(quizCount, prev + 1));
  }, [quizCount]);

  const handleRevealAllAnswers = useCallback(() => {
    setIsAutoRevealing(false);
    setRevealedCount(quizCount);
  }, [quizCount]);

  const handleToggleAutoReveal = useCallback(() => {
    if (revealedCount >= quizCount) {
      setRevealedCount(0);
      setIsAutoRevealing(true);
      return;
    }
    setIsAutoRevealing((prev) => !prev);
  }, [revealedCount, quizCount]);

  useEffect(() => {
    if (!isAutoRevealing || stage !== 'answers') return;
    if (revealedCount >= quizCount) {
      setIsAutoRevealing(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setRevealedCount((prev) => Math.min(quizCount, prev + 1));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [isAutoRevealing, revealedCount, stage, quizCount]);

  const resetToIdle = useCallback(() => {
    setStage('idle');
    setCurrentIndex(0);
    setUserChoices({});
    setRevealedCount(0);
    setIsAutoRevealing(false);
    setIsQuestionVisible(true);
  }, []);

  const handleRedistributeAllGroups = useCallback(() => {
    setGroups((prev) => {
      const pool = shuffleArray(prev[0]?.bank ?? MRI_QUESTIONS);
      return prev.map((g, idx) => {
        const start = (idx * QUIZ_LENGTH) % pool.length;
        const round: MriQuestion[] = [];
        for (let k = 0; k < Math.min(QUIZ_LENGTH, pool.length); k++) {
          round.push(pool[(start + k) % pool.length]);
        }
        return { ...g, roundQuestions: round, completed: false };
      });
    });
    setCurrentIndex(0);
    setUserChoices({});
    setRevealedCount(0);
    setIsAutoRevealing(false);
    setPulseTrigger((c) => c + 1);
  }, []);

  const handleAddGroup = useCallback(() => {
    setGroups((prev) => {
      const letter = String.fromCharCode(65 + prev.length);
      const baseBank = prev[0]?.bank ?? MRI_QUESTIONS;
      const round = shuffleArray(baseBank).slice(
        0,
        Math.min(QUIZ_LENGTH, baseBank.length)
      );
      const newGroup: QuizGroup = {
        id: `group-${Date.now()}`,
        name: `Group ${letter}`,
        bank: baseBank,
        sourceName: prev[0]?.sourceName ?? null,
        roundQuestions: round,
        completed: false,
      };
      return [...prev, newGroup];
    });
  }, []);

  const cycleSpinMode = useCallback(() => {
    setSpinMode((prev) => {
      if (prev === 'full') return 'rings';
      if (prev === 'rings') return 'paused';
      return 'full';
    });
  }, []);

  const enterPresentationMode = useCallback(async () => {
    setModalView('none');
    setIsPresentationMode(true);
    try {
      if (
        document.documentElement.requestFullscreen &&
        !document.fullscreenElement
      ) {
        await document.documentElement.requestFullscreen();
        enteredNativeFullscreenRef.current = true;
      }
    } catch {
      enteredNativeFullscreenRef.current = false;
    }
  }, []);

  const exitPresentationMode = useCallback(async () => {
    setIsPresentationMode(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
    }
    enteredNativeFullscreenRef.current = false;
  }, []);

  const togglePresentationMode = useCallback(() => {
    if (isPresentationMode) {
      void exitPresentationMode();
    } else {
      void enterPresentationMode();
    }
  }, [isPresentationMode, enterPresentationMode, exitPresentationMode]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && enteredNativeFullscreenRef.current) {
        enteredNativeFullscreenRef.current = false;
        setIsPresentationMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalView !== 'none') return;
      if (e.key === 'Escape' && isPresentationMode) {
        void exitPresentationMode();
      } else if (
        isPresentationMode &&
        stage === 'questioning' &&
        isQuestionVisible &&
        (e.key === 'ArrowLeft' || e.key === ' ' || e.key === 'Enter')
      ) {
        e.preventDefault();
        handleNextQuestion();
      } else if (
        isPresentationMode &&
        stage === 'answers' &&
        isQuestionVisible &&
        (e.key === 'ArrowLeft' || e.key === ' ')
      ) {
        e.preventDefault();
        handleRevealNextAnswer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    modalView,
    isPresentationMode,
    stage,
    isQuestionVisible,
    exitPresentationMode,
    handleNextQuestion,
    handleRevealNextAnswer,
  ]);

  const handleFilePick = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadSuccess(null);

    const mime = file.type || 'text/plain';
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : '';
      if (!base64) {
        setUploadError('تعذر قراءة الملف المحدد.');
        return;
      }
      setUploadedFile({
        name: file.name,
        mimeType: mime,
        base64,
      });
    };
    reader.onerror = () => {
      setUploadError('حدث خطأ أثناء قراءة الملف.');
    };
    reader.readAsDataURL(file);
  }, []);

  const handleExtractFromLecture = useCallback(async () => {
    if (!uploadedFile && !lectureTextInput.trim()) {
      setUploadError('يرجى رفع ملف المحاضرة أو لصق نص المحاضرة أولاً.');
      return;
    }

    setIsGenerating(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const response = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          uploadedFile
            ? {
                fileBase64: uploadedFile.base64,
                mimeType: uploadedFile.mimeType,
                fileName: uploadedFile.name,
              }
            : {
                lectureText: lectureTextInput.trim(),
                fileName: 'نص المحاضرة المرفق',
              }
        ),
      });

      const data = (await response.json()) as {
        questions?: MriQuestion[];
        sourceName?: string;
        error?: string;
      };

      if (!response.ok || !Array.isArray(data.questions)) {
        setUploadError(data.error || 'تعذر استخراج الأسئلة من المحاضرة.');
        return;
      }

      const nextName = data.sourceName || 'المحاضرة المرفوعة';
      const newBank = data.questions;
      const shuffledPool = shuffleArray(newBank);

      setGroups((prev) =>
        prev.map((g, idx) => {
          if (uploadTarget === 'active' && g.id !== activeGroup.id) {
            return g;
          }
          const start =
            uploadTarget === 'all' ? (idx * QUIZ_LENGTH) % shuffledPool.length : 0;
          const round: MriQuestion[] = [];
          for (let k = 0; k < Math.min(QUIZ_LENGTH, shuffledPool.length); k++) {
            round.push(shuffledPool[(start + k) % shuffledPool.length]);
          }
          return {
            ...g,
            bank: newBank,
            sourceName: nextName,
            roundQuestions: round,
            completed: false,
          };
        })
      );

      resetToIdle();
      setUploadSuccess(
        uploadTarget === 'active'
          ? `تم تعيين ${newBank.length} سؤالاً مع الإجابات لـ ${activeGroup.name}.`
          : `تم استخراج ${newBank.length} سؤالاً مع الإجابات وتوزيعها على جميع المجموعات.`
      );
    } catch {
      setUploadError('تعذر الاتصال بالخادم لاستخراج الأسئلة.');
    } finally {
      setIsGenerating(false);
    }
  }, [
    uploadedFile,
    lectureTextInput,
    uploadTarget,
    activeGroup.id,
    activeGroup.name,
    resetToIdle,
  ]);

  const handleRestoreDefaultGroups = useCallback(() => {
    const defaults = createDefaultGroups();
    setGroups(defaults);
    setActiveGroupId(defaults[0].id);
    window.localStorage.removeItem(STORAGE_GROUPS_KEY);
    setUploadedFile(null);
    setLectureTextInput('');
    setUploadError(null);
    setUploadSuccess(null);
    resetToIdle();
  }, [resetToIdle]);

  const isQuizActive = stage !== 'idle';

  const nextGroup = useMemo(() => {
    const idx = groups.findIndex((g) => g.id === activeGroup.id);
    if (idx >= 0 && idx + 1 < groups.length) {
      return groups[idx + 1];
    }
    return null;
  }, [groups, activeGroup.id]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#080D16] text-slate-100">
      {/* Full-viewport 3D Rotating MRI Scanner */}
      <MriScanner3D
        isQuizActive={isQuizActive}
        isQuestionVisible={isQuestionVisible}
        spinMode={spinMode}
        activePulseTrigger={pulseTrigger}
      />

      {/* Top Navigation Bar (Hidden in Data Show Fullscreen Mode) */}
      {!isPresentationMode && (
        <header className="relative z-20 flex items-center justify-between gap-8 border-b border-slate-800/80 bg-[#080D16]/90 px-6 py-3.5">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              resetToIdle();
            }}
            className="font-display-en text-base font-semibold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            MRI Bore Quiz
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
          >
            <button
              type="button"
              onClick={() => setModalView('none')}
              className="hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              جهاز الرنين
            </button>
            <button
              type="button"
              onClick={() =>
                setModalView((v) => (v === 'upload' ? 'none' : 'upload'))
              }
              className="hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              رفع المحاضرة
            </button>
            <button
              type="button"
              onClick={() =>
                setModalView((v) => (v === 'bank' ? 'none' : 'bank'))
              }
              className="hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              الأسئلة ({activeGroup.bank.length})
            </button>
            <button
              type="button"
              onClick={enterPresentationMode}
              className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>عرض</span>
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => startGroupQuiz(activeGroup.id, false)}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span dir="ltr">{activeGroup.name}</span>
            </button>
          </div>
        </header>
      )}

      {/* Center MRI Bore Viewport Overlay (Questions & Sequential Answers appear inside the rotating MRI bore) */}
      <main
        className={`pointer-events-none relative z-10 flex w-full items-center justify-center px-4 ${
          isPresentationMode
            ? 'h-screen pb-20'
            : 'h-[calc(100vh-57px)] pb-24'
        }`}
      >
        <AnimatePresence mode="wait">
          {stage === 'questioning' && isQuestionVisible && currentQuestion && (
            <motion.section
              key={`q-${activeGroup.id}-${currentQuestion.id}-${currentIndex}`}
              aria-label={`${activeGroup.name} Question ${currentIndex + 1} of ${quizCount}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto w-full rounded-2xl border border-sky-400/35 bg-[#0A111F]/92 shadow-[0_0_70px_rgba(14,165,233,0.22)] ${
                isPresentationMode
                  ? 'max-w-[680px] p-6 sm:p-8'
                  : 'max-w-[540px] p-5 sm:p-6'
              }`}
            >
              {/* Bore Header Metadata (Unboxed text with · separators) */}
              <div
                dir="ltr"
                className="flex items-center justify-between gap-4 border-b border-slate-800 pb-3"
              >
                <div
                  className={`flex flex-wrap items-center gap-2 text-slate-400 ${
                    isPresentationMode ? 'text-sm' : 'text-xs'
                  }`}
                >
                  <span className="font-display-en font-semibold text-sky-400">
                    {activeGroup.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-semibold text-slate-200">
                    {String(currentIndex + 1).padStart(2, '0')} / {quizCount}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-display-en text-slate-300">
                    {currentQuestion.topic}
                  </span>
                </div>

                <span className="font-mono-tabular text-xs text-slate-500 shrink-0">
                  Q#{currentIndex + 1}
                </span>
              </div>

              {/* English MCQ Stem */}
              <div dir="ltr" className="mt-4 text-left">
                <h2
                  className={`font-display-en text-balance font-semibold leading-relaxed text-slate-50 ${
                    isPresentationMode
                      ? 'text-lg sm:text-xl'
                      : 'text-base sm:text-[17px]'
                  }`}
                >
                  {currentQuestion.question}
                </h2>

                {/* English Options a) - d) */}
                <div className="mt-4 grid grid-cols-1 gap-2.5">
                  {OPTION_KEYS.map((key) => {
                    const isPicked = userChoices[currentQuestion.id] === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSelectOption(key)}
                        className={`group flex w-full items-center gap-3 rounded-xl border text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer ${
                          isPresentationMode
                            ? 'min-h-[48px] px-4 py-2.5'
                            : 'min-h-[42px] px-3.5 py-2'
                        } ${
                          isPicked
                            ? 'border-sky-400 bg-sky-500/15 text-slate-50'
                            : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700 hover:bg-slate-800/80'
                        }`}
                      >
                        <span
                          className={`font-mono-tabular flex shrink-0 items-center justify-center rounded-md font-semibold ${
                            isPresentationMode
                              ? 'h-7 w-7 text-sm'
                              : 'h-6 w-6 text-xs'
                          } ${
                            isPicked
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300 group-hover:bg-slate-700'
                          }`}
                        >
                          {key})
                        </span>
                        <span
                          className={`font-display-en leading-snug ${
                            isPresentationMode ? 'text-base' : 'text-sm'
                          }`}
                        >
                          {currentQuestion.options[key]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Next / Finish Action */}
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800 pt-3.5">
                <span
                  className={`text-slate-400 ${
                    isPresentationMode ? 'text-sm' : 'text-xs'
                  }`}
                >
                  <span dir="ltr" className="font-display-en text-slate-200">
                    {activeGroup.name}
                  </span>{' '}
                  · السؤال {currentIndex + 1} من {quizCount}
                </span>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className={`inline-flex items-center gap-2 rounded-xl bg-sky-500 font-semibold text-slate-950 hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isPresentationMode
                      ? 'min-h-[44px] px-6 py-2.5 text-sm'
                      : 'min-h-[40px] px-5 py-2 text-xs'
                  }`}
                >
                  <span>
                    {currentIndex + 1 < selectedQuestions.length
                      ? 'التالي'
                      : 'عرض الإجابات'}
                  </span>
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </motion.section>
          )}

          {stage === 'answers' && isQuestionVisible && (
            <motion.section
              key={`answers-${activeGroup.id}`}
              aria-label={`Answer Key for ${activeGroup.name}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto w-full rounded-2xl border border-sky-400/35 bg-[#0A111F]/92 shadow-[0_0_70px_rgba(14,165,233,0.22)] ${
                isPresentationMode
                  ? 'max-w-[680px] p-6 sm:p-8'
                  : 'max-w-[540px] p-5 sm:p-6'
              }`}
            >
              {/* Exact Answer Key Header matching user's Answer Key -> Group X */}
              <div
                dir="ltr"
                className="flex items-center justify-between gap-4 border-b border-slate-800 pb-3 text-left"
              >
                <div>
                  <h2
                    className={`font-display-en font-bold text-slate-50 ${
                      isPresentationMode ? 'text-xl' : 'text-base'
                    }`}
                  >
                    Answer Key ·{' '}
                    <span className="text-sky-400">{activeGroup.name}</span>
                  </h2>
                </div>
                <span className="font-mono-tabular text-sm font-semibold text-sky-400">
                  {revealedCount} / {quizCount}
                </span>
              </div>

              {/* Clean Sequential 1-10 Answer Key List matching user's Answer Key style */}
              <div
                dir="ltr"
                className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-5"
              >
                {selectedQuestions.map((q, idx) => {
                  const isRevealed = idx < revealedCount;
                  return (
                    <div
                      key={q.id}
                      className={`flex flex-col items-center justify-center rounded-xl border transition-colors duration-150 ${
                        isPresentationMode ? 'py-3.5' : 'py-2.5'
                      } ${
                        isRevealed
                          ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-300'
                          : 'border-slate-800 bg-slate-900/60 text-slate-600'
                      }`}
                    >
                      <span className="font-mono-tabular text-[11px] text-slate-400">
                        {idx + 1}
                      </span>
                      <span
                        className={`font-mono-tabular mt-1 font-bold lowercase ${
                          isPresentationMode ? 'text-2xl' : 'text-xl'
                        }`}
                      >
                        {isRevealed ? q.correctAnswer : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Sequential Reveal Controls */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRevealNextAnswer}
                    disabled={revealedCount >= quizCount}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {revealedCount >= quizCount
                        ? 'تم عرض الإجابات'
                        : `إظهار النقطة ${revealedCount + 1}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleAutoReveal}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isAutoRevealing ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {revealedCount >= quizCount
                            ? 'إعادة 1 ← 10'
                            : 'تسلسل تلقائي'}
                        </span>
                      </>
                    )}
                  </button>

                  {revealedCount < quizCount && (
                    <button
                      type="button"
                      onClick={handleRevealAllAnswers}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>إظهار الكل</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {nextGroup && (
                    <button
                      type="button"
                      onClick={() => handleSelectGroup(nextGroup.id)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>
                        عرض <span dir="ltr">{nextGroup.name}</span>
                      </span>
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => startGroupQuiz(activeGroup.id, false)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>إعادة</span>
                  </button>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Unified Collapsible Bottom Control Dock with Group A / B / C / D Selector */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-full max-w-[min(980px,95vw)] -translate-x-1/2 flex-col items-center">
        {!isPresentationMode && (
          <button
            type="button"
            onClick={() => setIsDockCollapsed((c) => !c)}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B1220]/95 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isDockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>إظهار شريط التحكم</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>إخفاء شريط التحكم</span>
              </>
            )}
          </button>
        )}

        {(!isDockCollapsed || isPresentationMode) && (
          <div className="pointer-events-auto flex w-full flex-col gap-2.5 rounded-xl border border-slate-800 bg-[#0B1220]/95 px-4 py-2.5 shadow-lg">
            {/* Row 1: Group A, Group B, Group C, Group D Selector + Display / Randomize Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div
                dir="ltr"
                className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-900/90 p-1"
              >
                {groups.map((group) => {
                  const isActive = group.id === activeGroup.id;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => handleSelectGroup(group.id)}
                      className={`font-display-en inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-sky-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-slate-50'
                      }`}
                    >
                      <span>{group.name}</span>
                      {group.completed && (
                        <span
                          className={`text-[10px] ${
                            isActive ? 'text-slate-900' : 'text-emerald-400'
                          }`}
                        >
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}

                {!isPresentationMode && groups.length < 8 && (
                  <button
                    type="button"
                    onClick={handleAddGroup}
                    title="إضافة مجموعة جديدة"
                    aria-label="إضافة مجموعة جديدة"
                    className="inline-flex min-h-[34px] items-center justify-center rounded-md px-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => startGroupQuiz(activeGroup.id, false)}
                  className="inline-flex min-h-[36px] items-center gap-2 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    عرض <span dir="ltr">{activeGroup.name}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => startGroupQuiz(activeGroup.id, true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>سحب 10 عشوائية</span>
                </button>

                {isQuizActive && (
                  <button
                    type="button"
                    onClick={() => setIsQuestionVisible((v) => !v)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isQuestionVisible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>إخفاء مؤقت</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>إظهار داخل الجهاز</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Upload Lecture, Redistribute, Spin Control, Data Show Fullscreen */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                {!isPresentationMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => setModalView('upload')}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Upload
                        className="h-3.5 w-3.5 text-sky-400"
                        aria-hidden="true"
                      />
                      <span>رفع محاضرة أخرى</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRedistributeAllGroups}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Shuffle
                        className="h-3.5 w-3.5 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>إعادة خلط الـ 40 سؤالاً</span>
                    </button>
                  </>
                )}

                <span className="text-xs text-slate-400">
                  <span dir="ltr" className="font-display-en text-slate-300">
                    {activeGroup.name}
                  </span>{' '}
                  · {activeGroup.roundQuestions.length} أسئلة · بنك{' '}
                  {activeGroup.bank.length} سؤالاً
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={cycleSpinMode}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCw
                    className="h-3.5 w-3.5 text-sky-400"
                    aria-hidden="true"
                  />
                  <span>
                    {spinMode === 'full'
                      ? 'دوران: الجهاز بالكامل'
                      : spinMode === 'rings'
                        ? 'دوران: الحلقات الداخلية'
                        : 'دوران: متوقف'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={togglePresentationMode}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3.5 py-1 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isPresentationMode
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                      : 'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                  }`}
                >
                  {isPresentationMode ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>إنهاء العرض</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>عرض (ملء الشاشة)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Upload Lecture OR View Group Questions & Answer Key */}
      {modalView !== 'none' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="flex max-h-[86vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-800 bg-[#0B1220] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <h2 className="text-base font-bold text-slate-50">
                {modalView === 'upload'
                  ? 'تعيين 40 سؤالاً مع الإجابات من المحاضرة'
                  : `أسئلة وإجابات ${activeGroup.name}`}
              </h2>
              <button
                type="button"
                onClick={() => setModalView('none')}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalView === 'upload' ? (
              <div className="overflow-y-auto px-6 py-5 space-y-4">
                <p className="text-sm leading-relaxed text-slate-300">
                  ارفع ملف محاضرة جديدة (PDF أو TXT أو صورة) أو الصق نصها لاستخراج 40 سؤالاً بالإنجليزية نصاً من كلام المحاضرة دون أي كلام خارجي.
                </p>

                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-2">
                  <button
                    type="button"
                    onClick={() => setUploadTarget('active')}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      uploadTarget === 'active'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    تخصيص لـ <span dir="ltr">{activeGroup.name}</span> فقط
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadTarget('all')}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      uploadTarget === 'all'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    توزيع على جميع المجموعات
                  </button>
                </div>

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                    onChange={handleFilePick}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-3 rounded-xl border border-dashed border-slate-700 bg-slate-900/60 px-4 py-5 text-sm text-slate-200 hover:border-sky-400/60 hover:bg-slate-900 transition-colors cursor-pointer"
                  >
                    <Upload
                      className="h-5 w-5 text-sky-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {uploadedFile
                        ? `الملف المحدد: ${uploadedFile.name}`
                        : 'اضغط لاختيار ملف المحاضرة (PDF / TXT / PNG / JPG)'}
                    </span>
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="lecture-text-area"
                    className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>أو الصق نص المحاضرة هنا:</span>
                  </label>
                  <textarea
                    id="lecture-text-area"
                    dir="auto"
                    rows={6}
                    value={lectureTextInput}
                    onChange={(e) => {
                      setLectureTextInput(e.target.value);
                      if (e.target.value.trim()) {
                        setUploadedFile(null);
                      }
                      setUploadError(null);
                    }}
                    placeholder="Paste your English lecture text here..."
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                {uploadError && (
                  <p className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                    {uploadError}
                  </p>
                )}

                {uploadSuccess && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                    <span>{uploadSuccess}</span>
                    <button
                      type="button"
                      onClick={() => startGroupQuiz(activeGroup.id, false)}
                      className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      عرض {activeGroup.name} الآن
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={handleExtractFromLecture}
                    disabled={isGenerating}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>جاري استخراج 40 سؤالاً من المحاضرة...</span>
                      </>
                    ) : (
                      <span>استخراج 40 سؤالاً نصاً من المحاضرة</span>
                    )}
                  </button>

                  {groups.some((g) => g.sourceName) && (
                    <button
                      type="button"
                      onClick={handleRestoreDefaultGroups}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>استعادة أسئلة المحاضرة الأصلية</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col overflow-hidden">
                <div
                  dir="ltr"
                  className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 px-6 py-3"
                >
                  {groups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setActiveGroupId(g.id)}
                      className={`font-display-en rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        g.id === activeGroup.id
                          ? 'bg-sky-500 text-slate-950 font-semibold'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>

                <div
                  dir="ltr"
                  className="overflow-y-auto px-6 py-4 space-y-3 text-left"
                >
                  {activeGroup.roundQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-mono-tabular text-sky-400">
                          {activeGroup.name} · #{idx + 1} · {q.topic}
                        </span>
                        <span className="font-mono-tabular font-semibold text-emerald-400">
                          Answer: {q.correctAnswer}
                        </span>
                      </div>
                      <p className="font-display-en mt-1.5 text-sm font-medium text-slate-100">
                        {q.question}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
