import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { Send, Sparkles, ShieldAlert, Users, FileText, Heart, User, Trash2, Save, CheckCircle } from "lucide-react";
import { Message, CounselingCategory } from "../types";

const INITIAL_GREETINGS: Record<CounselingCategory, string> = {
  complaints: "선생님, 오늘 어떤 힘겹고 무례한 민원 소리에 가슴이 졸이셨나요... 한밤중에 연락해 오거나 억지 주장을 펼쳐 가슴을 까맣게 태운 학부모가 있었다면, 그 답답함과 두려움을 주저 없이 여기 쏟아내 보세요. 제가 선생님의 든든한 방패막이가 되어 깊이 다독이고, 복사해 쓸 수 있는 단호하고 지혜로운 대처 문자 템플릿도 지어 드릴게요.",
  
  students: "선생님, 통제되지 않는 아이들, 나를 대놓고 무시하거나 교실 수업을 흐리는 학생을 마주하며 깊은 좌절과 자괴감을 겪으셨군요... '내가 애들을 가르칠 자격이 있나' 슬퍼하지 마세요. 선생님의 잘못이 절대 아닙니다. 힘든 학급 운영의 서러움을 들려주시면, 그 아픔을 어루만지고 선생님의 에너지를 보호하며 지도할 작은 팁을 궁리해 드릴게요.",
  
  admin: "선생님, 교육의 본질인 아이들과 눈을 맞추기보다 각종 기안서 작성, 공문 수발, 잡무 처리에 치여 숨 막히는 하루를 보내셨지요... 내가 이러려고 교사가 되었나 서글픈 마음이 드실 겁니다. 영혼 없는 잡무로 번아웃된 후배 교사를 위해, 선배 수석교사 멘토로서 공감하고 서류 더미를 빠르게 털어내는 마인드셋을 유쾌하게 알려 드릴게요.",
  
  burnout: "선생님... 더 이상 꿋꿋한 척, 밝은 척 애쓰지 마세요. 정말 오랜 시간 동안 홀로 눈물을 삼키며 그 짐을 짊어져 오셨군요. 이곳은 어설픈 훈계나 판단 없이 선생님의 상처를 있는 그대로 환영하는 안전지대입니다. '교사'라는 역할 이전에 너무나 귀하고 소중한 선생님의 인간적인 삶과 아픔을 가만히 보듬어 안아 드릴게요. 가벼운 한숨이라도 편안히 불어 보내 주세요."
};

const CATEGORIES: { value: CounselingCategory; label: string; description: string; icon: any; color: string }[] = [
  {
    value: "complaints",
    label: "학부모 민원 갈등",
    description: "전화, 무리한 요구, 마찰",
    icon: ShieldAlert,
    color: "from-red-500/10 to-orange-500/10 border-red-200 text-red-700"
  },
  {
    value: "students",
    label: "학생 지도 및 관계",
    description: "지도 불통, 교장/학생 갈등",
    icon: Users,
    color: "from-blue-500/10 to-teal-500/10 border-blue-200 text-blue-700"
  },
  {
    value: "admin",
    label: "행정 업무 잡무 폭탄",
    description: "기안, 공문, 회의 회의감",
    icon: FileText,
    color: "from-amber-500/10 to-yellow-500/10 border-amber-200 text-amber-700"
  },
  {
    value: "burnout",
    label: "정서적 소진 및 우울",
    description: "번아웃, 무력감, 슬픔",
    icon: Heart,
    color: "from-emerald-500/10 to-teal-500/10 border-emerald-200 text-emerald-700"
  }
];

export default function MindOasis() {
  const [category, setCategory] = useState<CounselingCategory>("burnout");
  const [chats, setChats] = useState<Record<CounselingCategory, Message[]>>({
    complaints: [{ role: "model", content: INITIAL_GREETINGS.complaints }],
    students: [{ role: "model", content: INITIAL_GREETINGS.students }],
    admin: [{ role: "model", content: INITIAL_GREETINGS.admin }],
    burnout: [{ role: "model", content: INITIAL_GREETINGS.burnout }]
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const handleSaveRecordExplicitly = async () => {
    if (saving) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      await backupChats(category, chats[category]);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  // Helper to get or create unique user session ID
  const getOrCreateUserId = () => {
    let userId = localStorage.getItem("teacher_comfort_user_id");
    if (!userId) {
      userId = "user_" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem("teacher_comfort_user_id", userId);
    }
    return userId;
  };

  // Backup active chat category to Firestore DB
  const backupChats = async (targetCategory: CounselingCategory, messages: Message[]) => {
    const userId = getOrCreateUserId();
    try {
      await fetch("/api/chats/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          category: targetCategory,
          messages
        })
      });
    } catch (e) {
      console.error("Failed to backup chat history:", e);
    }
  };

  const saveChats = (updated: Record<CounselingCategory, Message[]>) => {
    setChats(updated);
    localStorage.setItem("teacher_comfort_chat_history", JSON.stringify(updated));
    backupChats(category, updated[category]);
  };

  // Load chat logs from Firestore DB for current category
  const loadChatHistory = async (targetCategory: CounselingCategory) => {
    const userId = getOrCreateUserId();
    try {
      const res = await fetch(`/api/chats?userId=${userId}&category=${targetCategory}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.messages) {
          setChats(prev => ({
            ...prev,
            [targetCategory]: data.messages
          }));
          return;
        }
      }
    } catch (e) {
      console.error("Failed to load chat history:", e);
    }

    // Default if no DB record found
    setChats(prev => ({
      ...prev,
      [targetCategory]: [{ role: "model", content: INITIAL_GREETINGS[targetCategory] }]
    }));
  };

  // Sync category chat history from Firestore when switching categories
  useEffect(() => {
    loadChatHistory(category);
  }, [category]);

  // Scroll to bottom
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chats, category, loading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: Message = { role: "user", content: input.trim() };
    const currentCategoryChats = [...(chats[category] || []), userMsg];
    
    // Update local state temporarily
    const updatedChats = {
      ...chats,
      [category]: currentCategoryChats
    };
    saveChats(updatedChats);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: currentCategoryChats,
          category: category
        })
      });

      if (!response.ok) {
        throw new Error("상담사의 목소리를 들을 수 없습니다.");
      }

      const data = await response.json();
      const modelMsg: Message = { role: "model", content: data.content };

      const finalChats = {
        ...chats,
        [category]: [...currentCategoryChats, modelMsg]
      };
      saveChats(finalChats);
    } catch (err: any) {
      console.error(err);
      // Append a safe comforting error message
      const errorMsg: Message = {
        role: "model",
        content: "죄송합니다 선생님, 잠시 학교 밖 상담실 무선 인터넷 상태가 불안정해 답변이 늦어지고 있습니다. 잠시만 휴식을 취하신 후 다시 한 번 말을 걸어 주시면 진심을 담아 이야기를 나누겠습니다."
      };
      saveChats({
        ...chats,
        [category]: [...currentCategoryChats, errorMsg]
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm("이 상담실에서의 모든 지난 대화 내용을 비우고 깨끗하게 다시 시작하시겠습니까?")) return;
    const freshMessages: Message[] = [{ role: "model", content: INITIAL_GREETINGS[category] }];
    const freshChats = {
      ...chats,
      [category]: freshMessages
    };
    setChats(freshChats);
    localStorage.setItem("teacher_comfort_chat_history", JSON.stringify(freshChats));
    await backupChats(category, freshMessages);
  };

  const activeMessages = chats[category] || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="mind-oasis-component">
      {/* 1. Sidebar Option Selector */}
      <div className="lg:col-span-4 space-y-4">
        <div className="space-y-1.5">
          <h3 className="text-lg font-bold text-stone-800">마음 쉼터 1:1 비밀 상담실</h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            나를 괴롭히는 학교 현장의 문제 상황을 선택해 보세요. 전문 심리 상담가이자 선배 수석 교사가 선생님의 아픔을 공감하고 치유 방향을 일깨워 줍니다.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = category === cat.value;
            return (
              <button
                key={cat.value}
                onClick={() => setCategory(cat.value)}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer relative overflow-hidden group ${
                  isSelected
                    ? `bg-gradient-to-r ${cat.color} border-current ring-1 ring-emerald-500 shadow-sm`
                    : 'bg-white border-stone-200 hover:bg-stone-50 text-stone-700'
                }`}
              >
                <div className={`p-2.5 rounded-lg ${isSelected ? 'bg-white/90 text-stone-900 shadow-sm' : 'bg-stone-50 text-stone-400 group-hover:text-stone-700'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-0.5 truncate">
                  <h4 className="font-bold text-sm text-stone-800">{cat.label}</h4>
                  <p className="text-[11px] text-stone-400 font-medium truncate">{cat.description}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Clear chat history button */}
        <button
          onClick={handleClearHistory}
          className="w-full py-2.5 px-3 bg-stone-100 hover:bg-red-50 hover:text-red-700 border border-stone-200 text-stone-500 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>상담 기록 비우고 새로 시작하기</span>
        </button>
      </div>

      {/* 2. Interactive Chat Window */}
      <div className="lg:col-span-8 flex flex-col h-[580px] bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden" id="chat-window-board">
        {/* Chat window Header */}
        <div className="bg-stone-50 border-b border-stone-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
            <div>
              <h4 className="text-sm font-bold text-stone-800">
                {CATEGORIES.find((c) => c.value === category)?.label} 전담 상담실
              </h4>
              <p className="text-[10px] text-stone-400 font-medium">실시간 위로 인공지능 상담 중 (비공개)</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleSaveRecordExplicitly}
              disabled={saving || chats[category].length <= 1}
              className={`px-3 py-1.5 border rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                saveSuccess
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700 font-bold"
                  : "bg-white border-stone-200 hover:bg-stone-50 text-stone-600 hover:text-stone-800 disabled:opacity-50 disabled:cursor-not-allowed"
              }`}
              title={chats[category].length <= 1 ? "저장할 대화 내역이 없습니다" : "현재 상담 기록을 클라우드에 안전하게 보관합니다"}
            >
              {saveSuccess ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 animate-bounce" />
                  <span>기록 저장 완료!</span>
                </>
              ) : (
                <>
                  <Save className={`w-3.5 h-3.5 ${saving ? "animate-spin" : ""}`} />
                  <span>{saving ? "저장 중..." : "기록 저장"}</span>
                </>
              )}
            </button>
            <span className="text-[10px] font-semibold text-stone-400 bg-white border border-stone-200/50 px-2 py-1 rounded-xl hidden md:inline-block">
              선배 수석교사 멘토 대기중
            </span>
          </div>
        </div>

        {/* Message scroll container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-stone-50/20" id="message-bubbles-area">
          <AnimatePresence initial={false}>
            {activeMessages.map((msg, index) => {
              const isModel = msg.role === "model";
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3.5 max-w-[85%] ${isModel ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
                >
                  {/* Avatar icon */}
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border shrink-0 ${
                    isModel ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-stone-900 border-stone-800 text-white'
                  }`}>
                    {isModel ? <Sparkles className="w-4 h-4 fill-emerald-500/10" /> : <User className="w-4 h-4" />}
                  </div>

                  {/* Bubble content */}
                  <div className="space-y-1">
                    <p className={`text-[10px] font-bold text-stone-400 ${isModel ? 'text-left' : 'text-right'}`}>
                      {isModel ? "치유 상담사" : "나의 한숨"}
                    </p>
                    <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                      isModel
                        ? 'bg-white border border-stone-200 text-stone-800 rounded-tl-none shadow-sm'
                        : 'bg-emerald-600 text-white rounded-tr-none'
                    }`}>
                      {/* Subcomponents or Markdown rendering */}
                      <div className={`markdown-body select-text ${isModel ? 'text-stone-700 font-sans' : 'text-white'}`}>
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-3.5 mr-auto max-w-[85%]"
              >
                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-emerald-50 border border-emerald-200 text-emerald-700 animate-pulse">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-emerald-600 animate-pulse">상담사 답변 준비중...</p>
                  <div className="p-4 bg-white border border-stone-200 text-stone-500 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce delay-100"></span>
                    <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce delay-200"></span>
                    <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce delay-300"></span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={chatEndRef} />
        </div>

        {/* Input box */}
        <form onSubmit={handleSendMessage} className="bg-white border-t border-stone-200 p-4 flex gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder={loading ? "상담사의 목소리를 진지하게 듣고 있습니다..." : "교실 안의 슬픔이나 고민을 편안하게 털어놓아 보세요..."}
            className="flex-1 p-3.5 rounded-xl border border-stone-300 text-stone-800 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none disabled:bg-stone-50 disabled:text-stone-400"
            required
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-5 py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-100 disabled:text-stone-300 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center cursor-pointer shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
