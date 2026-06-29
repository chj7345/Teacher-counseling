import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, Compass, Sparkles, Mail, ClipboardCheck, MessageSquare, BookOpen, AlertCircle } from "lucide-react";
import MindOasis from "./components/MindOasis";
import HealingLetterBox from "./components/HealingLetterBox";
import SelfAssessment from "./components/SelfAssessment";
import BlackboardWish from "./components/BlackboardWish";
import MindfulnessGuide from "./components/MindfulnessGuide";
import StressAnalysis from "./components/StressAnalysis";

type TabId = "oasis" | "letter" | "assessment" | "blackboard" | "mindfulness" | "analysis";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("oasis");

  const tabs = [
    { id: "oasis", label: "1:1 비밀 상담실", icon: Sparkles, desc: "전문 상황별 위로 대화" },
    { id: "letter", label: "위로의 우체통", icon: Mail, desc: "맞춤형 치유 손편지" },
    { id: "assessment", label: "마음 자가진단", icon: ClipboardCheck, desc: "교사 번아웃 피로지수" },
    { id: "blackboard", label: "소망의 칠판", icon: MessageSquare, desc: "동료 익명 응원과 공감" },
    { id: "mindfulness", label: "마음 챙김", icon: BookOpen, desc: "호흡 명상 & 응급 민원대응" },
    { id: "analysis", label: "마음 데이터 분석", icon: Compass, desc: "나의 스트레스 심리진단" }
  ] as const;

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-stone-800 flex flex-col font-sans" id="app-root-container">
      {/* Top Banner decoration */}
      <div className="h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-amber-300"></div>

      {/* Main Header */}
      <header className="max-w-6xl w-full mx-auto px-6 pt-10 pb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4" id="app-header">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-600 text-white rounded-lg shadow-sm">
              <Heart className="w-5 h-5 fill-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 font-sans">
              교사 위로 상담소
            </h1>
          </div>
          <p className="text-xs text-stone-500 font-medium">
            "선생님 한 사람의 마음을 온전히 돌보는 다정한 안식처"
          </p>
        </div>

        {/* Dynamic header comfort tag */}
        <div className="bg-emerald-50 border border-emerald-200/50 rounded-xl py-2 px-4 max-w-sm">
          <p className="text-[11px] text-emerald-800 leading-normal font-sans font-medium">
            오늘도 교단을 지켜내신 선생님, 참 수고 많으셨습니다. 이곳에서는 완벽하지 않아도, 무거웠던 책임감을 전부 부려놓아도 괜찮습니다.
          </p>
        </div>
      </header>

      {/* Main navigation tabs */}
      <nav className="max-w-6xl w-full mx-auto px-6 pb-6" id="app-navigation">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5 bg-stone-100 p-2 rounded-2xl border border-stone-200/50">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3.5 px-3 rounded-xl text-center transition-all flex flex-col items-center gap-1 cursor-pointer select-none ${
                  isSelected
                    ? "bg-white text-emerald-800 shadow-sm border border-stone-200/30 font-semibold"
                    : "text-stone-500 hover:text-stone-800 hover:bg-white/40"
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? "text-emerald-600" : "text-stone-400"}`} />
                <span className="text-xs mt-0.5">{tab.label}</span>
                <span className="text-[9px] text-stone-400 font-normal hidden sm:inline-block">
                  {tab.desc}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Tab Content */}
      <main className="max-w-6xl w-full mx-auto px-6 flex-1 pb-16" id="app-main-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="w-full"
          >
            {activeTab === "oasis" && <MindOasis />}
            {activeTab === "letter" && <HealingLetterBox />}
            {activeTab === "assessment" && <SelfAssessment />}
            {activeTab === "blackboard" && <BlackboardWish />}
            {activeTab === "mindfulness" && <MindfulnessGuide />}
            {activeTab === "analysis" && <StressAnalysis />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer bar with psychological help hotlines */}
      <footer className="bg-stone-100 border-t border-stone-200 py-10 px-6 text-stone-400 text-xs" id="app-footer">
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-8 space-y-2 leading-relaxed">
            <p className="font-semibold text-stone-500">
              교사 마음 안심 보장 고지
            </p>
            <p>
              본 상담소에서 작성하거나 털어놓은 모든 고민과 대화는 철저히 일회성으로 처리되며, 일체의 데이터베이스(DB)에 영구 기록되거나 정보가 수집되지 않습니다. 선생님의 사생활과 교권 보호를 최우선으로 여깁니다.
            </p>
            <p className="text-[11px] text-stone-400/80">
              © 2026 교사 위로 상담소. All rights reserved. Powered by Server-Side Gemini Generative AI.
            </p>
          </div>

          <div className="md:col-span-4 bg-white border border-stone-200 p-4 rounded-xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1 text-[11px] leading-normal text-stone-500">
              <p className="font-bold text-stone-700">심리 위기 및 정서 고립 상담 번호</p>
              <p>혹 극도의 우울감이나 외상 후 스트레스로 고통받으신다면 혼자 참지 말고 즉각 도움을 청하세요.</p>
              <ul className="space-y-0.5 font-mono font-medium text-stone-600 mt-1">
                <li>• 교육지원청 위센터(Wee): 국번없이 1388</li>
                <li>• 보건복지부 심리 위기 상담: 109</li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
