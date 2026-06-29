import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { Mail, Send, Heart, Calendar, Bookmark, FolderHeart, Trash2, ChevronRight, Activity, ArrowLeft } from "lucide-react";
import { HealingLetter } from "../types";

export default function HealingLetterBox() {
  const [worry, setWorry] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentLetter, setCurrentLetter] = useState<HealingLetter | null>(null);
  const [savedLetters, setSavedLetters] = useState<HealingLetter[]>([]);
  const [activeTab, setActiveTab] = useState<'write' | 'archive'>('write');
  const [loadingStatusIndex, setLoadingStatusIndex] = useState(0);

  const loadingStatuses = [
    "선생님의 한숨을 소중히 주워 담고 있어요...",
    "선생님의 지친 영혼을 닦아줄 따뜻한 밤하늘을 그리는 중...",
    "위로의 단어들을 한 자 한 자 꾹꾹 눌러 정성껏 적고 있습니다...",
    "선생님의 어깨 짐을 조금 덜어드릴 작은 조언을 모으고 있어요..."
  ];

  // Rotate loading statuses
  useEffect(() => {
    let interval: any;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStatusIndex((prev) => (prev + 1) % loadingStatuses.length);
      }, 3500);
    } else {
      setLoadingStatusIndex(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  // Helper to get or create unique user session ID
  const getOrCreateUserId = () => {
    let userId = localStorage.getItem("teacher_comfort_user_id");
    if (!userId) {
      userId = "user_" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem("teacher_comfort_user_id", userId);
    }
    return userId;
  };

  // Load saved letters from Firestore DB
  const fetchLetters = async () => {
    const userId = getOrCreateUserId();
    try {
      const res = await fetch(`/api/letters?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setSavedLetters(data);
      }
    } catch (e) {
      console.error("Failed to load saved letters:", e);
    }
  };

  useEffect(() => {
    fetchLetters();
  }, []);

  const handleSendLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worry.trim()) return;

    setLoading(true);
    setCurrentLetter(null);

    try {
      const response = await fetch("/api/letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          worry: worry.trim(),
          teacherName: teacherName.trim() || "선생님"
        })
      });

      if (!response.ok) {
        throw new Error("위로의 편지를 받아오는데 실패했습니다.");
      }

      const data = await response.json();
      
      const letterObj: HealingLetter = {
        id: "temp-" + Date.now(),
        title: data.title || `${teacherName || "선생님"}께 드리는 위로`,
        letter: data.letter,
        prescription: data.prescription || [],
        date: new Date().toLocaleDateString("ko-KR", {
          year: "numeric",
          month: "long",
          day: "numeric"
        }),
        worry: worry.trim()
      };

      setCurrentLetter(letterObj);
    } catch (error) {
      console.error(error);
      alert("서버 연결에 실패했거나 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  const saveToArchive = async () => {
    if (!currentLetter) return;
    
    // Check if already saved
    if (savedLetters.some(l => l.title === currentLetter.title && l.worry === currentLetter.worry)) {
      alert("이미 보관함에 저장되어 있습니다.");
      return;
    }

    const userId = getOrCreateUserId();
    try {
      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          title: currentLetter.title,
          letter: currentLetter.letter,
          prescription: currentLetter.prescription,
          worry: currentLetter.worry,
          date: currentLetter.date
        })
      });

      if (res.ok) {
        const savedItem = await res.json();
        setSavedLetters(prev => [savedItem, ...prev]);
        setCurrentLetter(savedItem); // Update with DB persistent id
        alert("선생님의 위로 서랍에 소중히 보관되었습니다.");
      } else {
        throw new Error("Failed to save letter");
      }
    } catch (e) {
      console.error(e);
      alert("보관함 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    }
  };

  const deleteSavedLetter = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("이 편지를 보관함에서 영구히 삭제하시겠습니까?")) return;
    
    try {
      const res = await fetch(`/api/letters/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSavedLetters(prev => prev.filter(l => l.id !== id));
        if (currentLetter && currentLetter.id === id) {
          setCurrentLetter(null);
        }
      } else {
        throw new Error("Failed to delete letter");
      }
    } catch (e) {
      console.error(e);
      alert("편지 삭제에 실패했습니다.");
    }
  };

  return (
    <div className="space-y-8" id="healing-letterbox-container">
      {/* Tab select */}
      <div className="flex border-b border-stone-200">
        <button
          onClick={() => { setActiveTab('write'); }}
          className={`px-5 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'write' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>위로의 우체통</span>
        </button>
        <button
          onClick={() => { setActiveTab('archive'); }}
          className={`px-5 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'archive' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          <FolderHeart className="w-4 h-4" />
          <span>나의 위로 서랍 ({savedLetters.length})</span>
        </button>
      </div>

      {activeTab === 'write' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Write worry column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-stone-800">마음을 적어 보내는 우체통</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                가슴을 무겁게 짓누르고 있어 누구에게도 말하지 못했던 사건이나 감정을 적어주세요. 우체통에 넣어주시면, 오직 선생님만을 위해 정성스레 지어진 심리 치유 편지와 하루 처방전이 되돌아옵니다.
              </p>
            </div>

            <form onSubmit={handleSendLetter} className="space-y-4 bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-600">선생님 이름 혹은 닉네임</label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value.slice(0, 10))}
                  placeholder="예: 민들레샘 (비워둘 시 '선생님')"
                  className="w-full p-3 rounded-lg border border-stone-300 text-stone-800 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-600">선생님의 무거운 고민/사연</label>
                <textarea
                  value={worry}
                  onChange={(e) => setWorry(e.target.value)}
                  placeholder="예: '임용 2년 차 초등 교사입니다. 요즘 아이 한 명이 매일 수업 중 욕설을 하고 칠판에 낙서를 하는데, 뒤에서 귓속말하는 아이들을 보면 가슴이 벌벌 떨립니다... 학부모님은 되레 제가 아이를 편애해 상처를 줬다며 매주 따지듯이 기나긴 카카오톡을 보내시는데, 정말 출근길 버스에서 뛰어내리고 싶을 만큼 힘이 듭니다...'"
                  rows={8}
                  className="w-full p-4 rounded-lg border border-stone-300 text-stone-800 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none resize-none leading-relaxed"
                  required
                />
                <p className="text-[10px] text-stone-400 leading-normal">
                  * 털어놓은 모든 고민은 서버에 임시 전송되어 위로 편지를 생성하는 데만 안전하게 쓰이며, 데이터베이스에 수집 또는 영구 저장되지 않으므로 안심하고 털어놓으셔도 됩니다.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || !worry.trim()}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Send className="w-4 h-4" />
                <span>위로의 우체통에 편지 넣기</span>
              </button>
            </form>
          </div>

          {/* Letter response column */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-6"
                >
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    <Mail className="w-10 h-10 text-emerald-600 animate-bounce" />
                    <div className="absolute inset-0 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin"></div>
                  </div>
                  <div className="space-y-1.5 max-w-sm">
                    <p className="text-sm font-bold text-stone-800 font-sans">
                      위로의 답장을 집필하고 있습니다
                    </p>
                    <p className="text-xs text-stone-500 leading-relaxed font-sans h-8 animate-pulse">
                      {loadingStatuses[loadingStatusIndex]}
                    </p>
                  </div>
                </motion.div>
              )}

              {!loading && !currentLetter && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center bg-stone-50 border border-dashed border-stone-300 rounded-2xl p-8 text-center space-y-4"
                >
                  <div className="bg-stone-100 p-4 rounded-full">
                    <Mail className="w-8 h-8 text-stone-400" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-stone-700">도착한 답장이 아직 없어요</p>
                    <p className="text-xs text-stone-400 max-w-xs leading-relaxed">
                      왼쪽 서랍에 선생님의 무거운 사연을 가볍게 적어 우체통에 넣어보세요. 기적처럼 마음을 다독여주는 편지가 도착할 것입니다.
                    </p>
                  </div>
                </motion.div>
              )}

              {!loading && currentLetter && (
                <motion.div
                  key="letter"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-6"
                >
                  {/* Stationeries Layout */}
                  <div className="bg-[#FAF6EC] border border-[#EBE4D5] rounded-2xl p-8 shadow-sm space-y-6 relative overflow-hidden" id="letter-stationery">
                    {/* Top decoration */}
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#D2C2A4]"></div>
                    
                    {/* Date and actions */}
                    <div className="flex justify-between items-center text-xs text-stone-400">
                      <div className="flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{currentLetter.date}</span>
                      </div>
                      <button
                        onClick={saveToArchive}
                        className="py-1 px-2.5 bg-white hover:bg-emerald-50 text-emerald-800 hover:text-emerald-950 rounded-lg border border-stone-200 flex items-center gap-1 font-semibold transition-colors cursor-pointer"
                      >
                        <Bookmark className="w-3 h-3 text-emerald-600 fill-emerald-600/10" />
                        <span>위로 서랍에 보관</span>
                      </button>
                    </div>

                    {/* Letter Title */}
                    <div className="space-y-1.5 pb-4 border-b border-[#EBE4D5]">
                      <h4 className="text-lg font-bold text-amber-900 leading-tight font-serif">
                        {currentLetter.title}
                      </h4>
                    </div>

                    {/* Letter body */}
                    <div className="text-[#4E3D30] text-[15px] leading-loose space-y-4 font-serif whitespace-pre-line text-justify select-text">
                      <ReactMarkdown>{currentLetter.letter}</ReactMarkdown>
                    </div>

                    {/* Prescription Section */}
                    {currentLetter.prescription && currentLetter.prescription.length > 0 && (
                      <div className="mt-8 pt-6 border-t border-dashed border-[#EBE4D5] space-y-4">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-100/60 w-fit px-2.5 py-1 rounded">
                          <Activity className="w-3.5 h-3.5" />
                          <span>선생님을 위한 오늘의 치유 처방전</span>
                        </div>
                        <ul className="space-y-2 text-xs text-stone-600 font-mono">
                          {currentLetter.prescription.map((item, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="font-bold text-emerald-600">[{idx + 1}]</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ) : (
        /* Saved letters archive list */
        <div className="bg-white p-8 rounded-2xl border border-stone-200 shadow-sm" id="counseling-letters-archive">
          {savedLetters.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <FolderHeart className="w-12 h-12 text-stone-300 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-stone-700">보관된 위로가 아직 없습니다.</p>
                <p className="text-xs text-stone-400">우체통 탭에서 위로 편지를 받아 서랍에 차곡차곡 모아보세요.</p>
              </div>
              <button
                onClick={() => setActiveTab('write')}
                className="px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                사연 적으러 가기
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left sidebar: Letter List */}
              <div className="lg:col-span-5 border-r border-stone-100 pr-0 lg:pr-6 space-y-3 max-h-[500px] overflow-y-auto">
                <p className="text-xs font-bold text-stone-400 block pb-1 border-b border-stone-100 uppercase tracking-wider">
                  보관한 소중한 위로들의 목록
                </p>
                {savedLetters.map((letter) => (
                  <div
                    key={letter.id}
                    onClick={() => { setCurrentLetter(letter); }}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all flex justify-between items-center group ${
                      currentLetter && currentLetter.id === letter.id
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-stone-50 border-stone-200 hover:bg-stone-100 text-stone-700'
                    }`}
                  >
                    <div className="space-y-1 pr-4 truncate">
                      <h4 className="font-bold text-sm truncate group-hover:text-emerald-800">
                        {letter.title}
                      </h4>
                      <p className="text-[10px] text-stone-400 font-mono">
                        {letter.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => deleteSavedLetter(letter.id, e)}
                        className="p-1 text-stone-400 hover:text-red-500 rounded hover:bg-stone-100 transition-colors cursor-pointer"
                        title="보관함에서 삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-emerald-600 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Right content: Selected Letter view */}
              <div className="lg:col-span-7">
                {currentLetter ? (
                  <div className="bg-[#FAF6EC] border border-[#EBE4D5] rounded-2xl p-8 shadow-sm space-y-6 relative overflow-hidden" id="archived-letter-stationery">
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#D2C2A4]"></div>
                    
                    <div className="flex justify-between items-center text-xs text-stone-400">
                      <div className="flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>보관 날짜: {currentLetter.date}</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/50 px-2.5 py-0.5 rounded-full">
                        서랍 보관 완료
                      </span>
                    </div>

                    <div className="space-y-1.5 pb-4 border-b border-[#EBE4D5]">
                      <h4 className="text-lg font-bold text-amber-900 leading-tight font-serif">
                        {currentLetter.title}
                      </h4>
                    </div>

                    <div className="text-[#4E3D30] text-[15px] leading-loose space-y-4 font-serif whitespace-pre-line text-justify select-text max-h-[300px] overflow-y-auto">
                      <ReactMarkdown>{currentLetter.letter}</ReactMarkdown>
                    </div>

                    {currentLetter.prescription && currentLetter.prescription.length > 0 && (
                      <div className="mt-8 pt-6 border-t border-dashed border-[#EBE4D5] space-y-4">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-100/60 w-fit px-2.5 py-1 rounded">
                          <Activity className="w-3.5 h-3.5" />
                          <span>선생님을 위한 치유 처방전</span>
                        </div>
                        <ul className="space-y-2 text-xs text-stone-600 font-mono">
                          {currentLetter.prescription.map((item, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="font-bold text-emerald-600">[{idx + 1}]</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full min-h-[300px] flex flex-col items-center justify-center bg-stone-50 border border-dashed border-stone-300 rounded-2xl p-8 text-center space-y-2">
                    <FolderHeart className="w-8 h-8 text-stone-300" />
                    <p className="text-sm font-semibold text-stone-700">왼쪽 목록에서 보고 싶은 편지를 선택하세요</p>
                    <p className="text-xs text-stone-400">소중하게 보관된 편지가 아름다운 모습 그대로 나옵니다.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
