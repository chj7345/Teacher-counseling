import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, Plus, MessageSquarePlus, Trash2 } from "lucide-react";
import { WishMessage } from "../types";

// Static starter data for authentic community feeling
const INITIAL_WISHES: WishMessage[] = [
  {
    id: "wish-1",
    content: "신규 교사인데 매일 밤마다 부모님 민원 카톡이 오는 환청이 들려요... 하지만 오늘 아침 꼬맹이가 내민 구겨진 비타민 한 알에 다시 힘을 내봅니다. 우리 모두 힘내요.",
    createdAt: "2026-06-28T09:00:00Z",
    likes: 24
  },
  {
    id: "wish-2",
    content: "모든 행정 업무의 끝판왕인 학교폭력 책임교사를 맡았어요. 제발 부장 선생님, 다음 해에는 잡무 분배가 공정하게 이루어졌으면 좋겠습니다! 기안 지옥 탈출하고파요.",
    createdAt: "2026-06-28T14:30:00Z",
    likes: 18
  },
  {
    id: "wish-3",
    content: "선생님은 아이들을 변화시키는 영웅이 아니라, 성장을 돕는 친절한 관찰자일 뿐입니다. 우리 어깨의 무거운 책임감을 한 내려놓고 내 호흡부터 가다듬어요. 교직보다 당신이 귀합니다.",
    createdAt: "2026-06-29T02:15:00Z",
    likes: 42
  },
  {
    id: "wish-4",
    content: "오늘 교문 앞에서 펑펑 울면서 들어가는 아이를 안아주었습니다. 마음이 부쩍 자라 있는 아이들에게서 정작 내가 살아가는 에너지를 배운 하루였네요. 오늘 하루 수고 많으셨습니다.",
    createdAt: "2026-06-29T05:00:00Z",
    likes: 31
  }
];

export default function BlackboardWish() {
  const [wishes, setWishes] = useState<WishMessage[]>([]);
  const [newContent, setNewContent] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [myCreatedWishes, setMyCreatedWishes] = useState<string[]>([]);

  // Load wishes from database and load my created wishes tracking from localStorage
  const fetchWishes = async () => {
    try {
      const res = await fetch("/api/wishes");
      if (res.ok) {
        const data = await res.json();
        setWishes(data);
      }
    } catch (e) {
      console.error("Failed to fetch wishes:", e);
    }
  };

  useEffect(() => {
    fetchWishes();

    const tracking = localStorage.getItem("my_created_wishes");
    if (tracking) {
      try {
        setMyCreatedWishes(JSON.parse(tracking));
      } catch (e) {
        setMyCreatedWishes([]);
      }
    }
  }, []);

  const handleAddWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim() || loading) return;

    setLoading(true);
    try {
      const res = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newContent.trim() })
      });

      if (res.ok) {
        const created: WishMessage = await res.json();
        setWishes(prev => [created, ...prev]);

        // Track this wish as mine so I can delete it later
        const updatedTracking = [created.id, ...myCreatedWishes];
        setMyCreatedWishes(updatedTracking);
        localStorage.setItem("my_created_wishes", JSON.stringify(updatedTracking));

        setNewContent("");
        setShowForm(false);
      }
    } catch (err) {
      console.error("Failed to add wish:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      // Optimistically update the UI count
      setWishes(prev =>
        prev.map(w => (w.id === id ? { ...w, likes: w.likes + 1 } : w))
      );

      await fetch(`/api/wishes/${id}/like`, { method: "POST" });
    } catch (err) {
      console.error("Failed to like wish:", err);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("이 소망 글을 칠판에서 정말 지우시겠습니까?")) return;

    try {
      const res = await fetch(`/api/wishes/${id}`, { method: "DELETE" });
      if (res.ok) {
        setWishes(prev => prev.filter(w => w.id !== id));
        const updatedTracking = myCreatedWishes.filter(tId => tId !== id);
        setMyCreatedWishes(updatedTracking);
        localStorage.setItem("my_created_wishes", JSON.stringify(updatedTracking));
      }
    } catch (err) {
      console.error("Failed to delete wish:", err);
    }
  };

  return (
    <div className="space-y-8" id="blackboard-wish-container">
      {/* Intro and Add button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h3 className="text-xl font-semibold text-stone-800">소망과 위로의 칠판 (Venting Board)</h3>
          <p className="text-sm text-stone-500">
            학교 생활의 고민, 다른 선생님에게 전하고 싶은 따뜻한 웅원, 오늘 있었던 서러운 일들을 익명으로 칠판에 적어주세요.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>칠판에 글 적기</span>
        </button>
      </div>

      {/* Slide-out input form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleAddWish} className="bg-stone-50 p-6 rounded-xl border border-stone-200 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600 uppercase tracking-wider block">
                  익명으로 한마디 나누기 (최대 150자)
                </label>
                <textarea
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value.slice(0, 150))}
                  placeholder="오늘 어떤 일로 지치셨나요? 혹은 동료 교사에게 어떤 웅원을 남겨주고 싶으신가요..."
                  rows={3}
                  className="w-full p-4 rounded-lg border border-stone-300 bg-white text-stone-800 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none resize-none"
                  required
                />
                <div className="text-right text-xs text-stone-400">
                  {newContent.length} / 150자
                </div>
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-stone-500 hover:text-stone-700 text-xs font-semibold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  칠판에 붙이기
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Blackboard container */}
      <div className="bg-[#1C3A27] text-white p-8 rounded-2xl shadow-xl border-8 border-amber-950 relative overflow-hidden min-h-[480px]" id="classroom-chalkboard">
        {/* Chalk dust effect bg */}
        <div className="absolute inset-0 bg-[radial-gradient(#2c4f39_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none"></div>
        
        {/* Board title header */}
        <div className="border-b border-dashed border-emerald-800/40 pb-4 mb-6 flex justify-between items-center relative z-10">
          <span className="font-mono text-xs text-emerald-300/80 tracking-widest">
            ★ 익명으로 나누는 교사 마음 칠판 ★
          </span>
          <span className="text-[10px] font-sans text-stone-400 bg-black/20 px-2 py-0.5 rounded">
            정화된 청정 공간
          </span>
        </div>

        {/* Wishes Grid */}
        {wishes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-2 relative z-10">
            <p className="text-emerald-200 font-sans text-sm">아직 칠판에 남겨진 낙서가 없습니다.</p>
            <p className="text-xs text-emerald-400">가장 먼저 선생님의 따뜻한 발자국을 남겨보세요.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10" id="wishes-chalk-grid">
            <AnimatePresence>
              {wishes.map((wish) => (
                <motion.div
                  key={wish.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-black/15 p-5 rounded-xl border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between space-y-4 hover:shadow-md relative"
                >
                  <p className="text-stone-100 text-[14px] leading-relaxed font-sans select-text">
                    "{wish.content}"
                  </p>
                  
                  <div className="flex justify-between items-center pt-3 border-t border-white/5 text-[11px] text-emerald-300/70">
                    <span className="font-sans">
                      {new Date(wish.createdAt).toLocaleDateString("ko-KR", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </span>
                    <div className="flex items-center gap-3">
                      {/* Like button */}
                      <button
                        onClick={(e) => handleLike(wish.id, e)}
                        className="flex items-center gap-1 hover:text-red-400 active:scale-95 transition-all cursor-pointer group"
                        title="공감하기"
                      >
                        <Heart className="w-3.5 h-3.5 group-hover:fill-red-400 text-emerald-300/80 group-hover:text-red-400" />
                        <span>공감 {wish.likes}</span>
                      </button>

                      {/* Custom Delete button (only for wishes created by this specific user) */}
                      {myCreatedWishes.includes(wish.id) && (
                        <button
                          onClick={(e) => handleDelete(wish.id, e)}
                          className="hover:text-red-400 transition-colors p-0.5 cursor-pointer"
                          title="삭제"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
