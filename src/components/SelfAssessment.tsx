import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ClipboardCheck, ArrowRight, RotateCcw, AlertTriangle, ShieldCheck, HeartPulse } from "lucide-react";
import { AssessmentQuestion } from "../types";

const QUESTIONS: AssessmentQuestion[] = [
  { id: 1, text: "아침에 눈을 떠 출근할 생각을 하면 가슴이 무겁고 숨이 턱 막힌다." },
  { id: 2, text: "학부모의 전화나 알림창 알림음만 들려도 가슴이 덜컥 내려앉거나 극도로 불안해진다." },
  { id: 3, text: "교실에서 학생이 반발하거나 지도를 따르지 않을 때, 이성적 통제가 힘들거나 심한 무력감을 느낀다." },
  { id: 4, text: "퇴근 후나 주말에도 학급 일, 행정 공문 걱정이 꼬리를 물고 이어져 온전히 쉬지 못한다." },
  { id: 5, text: "교직에 대한 보람이나 가치가 전혀 느껴지지 않고, 단순히 의무감만으로 버티는 기계처럼 일하고 있다고 느낀다." },
  { id: 6, text: "학교 안에서 나 혼자만 고립되어 있는 것 같고, 내 고충을 이해하고 지지해줄 동료가 없다고 느낀다." },
  { id: 7, text: "잦은 두통, 만성 소화불량, 극도의 피로감 등 신체적 고통이 일상화되었다." },
  { id: 8, text: "내가 아무리 영혼을 갈아 지도를 해도 결코 교실 환경이나 아이가 나아지지 않을 것이라는 좌절감을 느낀다." }
];

const SCORING_LABELS = [
  { value: 0, label: "전혀 아니다" },
  { value: 1, label: "가끔 그렇다" },
  { value: 2, label: "자주 그렇다" },
  { value: 3, label: "항상 그렇다" }
];

export default function SelfAssessment() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);

  const handleAnswer = (score: number) => {
    const newAnswers = [...answers, score];
    setAnswers(newAnswers);
    
    if (currentIdx < QUESTIONS.length - 1) {
      setCurrentIdx(currentIdx + 1);
    } else {
      setShowResult(true);
    }
  };

  const restartTest = () => {
    setAnswers([]);
    setCurrentIdx(0);
    setShowResult(false);
  };

  const getScoreResult = () => {
    const total = answers.reduce((a, b) => a + b, 0);
    if (total <= 7) {
      return {
        score: total,
        title: "산들바람 부어오는 봄 교정 (안정)",
        level: "green",
        bg: "bg-emerald-50 text-emerald-800 border-emerald-200",
        icon: <ShieldCheck className="w-12 h-12 text-emerald-600" />,
        desc: "선생님의 마음 상태는 비교적 안정적입니다. 일과 휴식의 분리를 적절히 해내고 계시는 것 같습니다. 가벼운 주말 리프레시와 나만의 휴식을 통해 에너지를 계속 유지해 주세요. 힘든 일이 닥치면 참지 말고 가볍게 나누는 것을 추천해 드립니다.",
        prescriptions: [
          "주말에는 학교 공문이나 연락 알림을 완전히 비활성화해 보세요.",
          "좋아하는 책이나 음악, 따뜻한 차 한 잔으로 온전히 나만을 위한 30분을 확보하세요.",
          "언제든 힘들어질 수 있음을 알고 주변의 상담 창구나 조력자를 눈여겨 두세요."
        ]
      };
    } else if (total <= 14) {
      return {
        score: total,
        title: "구름 낀 흐린 여름 오후 (주의)",
        level: "yellow",
        bg: "bg-amber-50 text-amber-800 border-amber-200",
        icon: <HeartPulse className="w-12 h-12 text-amber-600" />,
        desc: "어느새 피로와 스트레스가 선생님의 영혼에 누적되고 있습니다. 교직의 보람이나 자율성이 조금씩 갉아먹혀 마음에 안개가 낀 상황입니다. 완벽주의 성향을 가볍게 덜어내야 하는 타이밍입니다. '일 처리는 통과할 정도로만 털어내기'를 권장합니다.",
        prescriptions: [
          "퇴근 이후 가급적 학부모나 학급 관련 연락은 다음 날 업무 시간으로 정중히 차단하세요.",
          "하루에 하나씩, 퇴근 직후 나를 채울 수 있는 아주 작지만 확실한 힐링 행위(샤워, 반려식물 보기, 가벼운 산책)를 약속해 보세요.",
          "행정 일은 완벽하기보다 기한 내 완료하는 것에 우선순위를 둬 마음의 어깨 짐을 내려놓으세요."
        ]
      };
    } else if (total <= 20) {
      return {
        score: total,
        title: "비바람 몰아치는 숲속 (위험)",
        level: "orange",
        bg: "bg-orange-50 text-orange-800 border-orange-200",
        icon: <AlertTriangle className="w-12 h-12 text-orange-600" />,
        desc: "번아웃이 이미 상당히 진행되었습니다. 선생님의 영혼이 안팎으로 '아프다, 살려달라'며 경보를 보내고 있군요. 퇴근 후에도 불안과 자괴감이 계속 번져 가고 있어 심신의 안전을 위해 즉각적인 조치가 절실합니다. 동료, 혹은 전문 상담사와 깊이 마음을 나누고, 연가나 조퇴를 통해 잠시 교실과 거리를 두는 것을 심각하게 고려하셔야 합니다.",
        prescriptions: [
          "이번 주 중에 하루 정도 '마음 건강 조퇴' 혹은 연가를 내어 수면과 온전한 정서적 안정을 취하세요.",
          "현재 힘든 마음을 주위의 신뢰하는 동료나 선배, 혹은 본 앱의 '마음 쉼터 AI 상담사'에게 주저 없이 털어놓아 마음의 독소를 비워내세요.",
          "교실에서 일어나는 모든 일은 선생님의 인격에 대한 거부가 아님을 마음속으로 꼭 기억해 주세요."
        ]
      };
    } else {
      return {
        score: total,
        title: "맹추위 가득한 한겨울 (고갈)",
        level: "red",
        bg: "bg-red-50 text-red-800 border-red-200",
        icon: <AlertTriangle className="w-12 h-12 text-red-600 animate-pulse" />,
        desc: "에너지와 인내심의 배터리가 완전히 방전된 상태(0%)입니다. 교직이라는 직무 이전에 선생님이라는 한 사람의 마음과 생명이 벼랑 끝에 서 있습니다. 무조건 혼자 참고 버텨서는 결코 해결되지 않습니다. 이것은 나약함이 아니라 직무 손상입니다. 즉각 병가나 질병 휴직 등의 제도를 찾아 심신을 안전지대로 대피시켜 주셔야 하며, 전문적인 임상 치료나 정신건강 전문의의 보살핌을 강력히 권장합니다.",
        prescriptions: [
          "망설이지 마시고 교육청 치유센터, Wee센터, 혹은 전문 소아청소년/성인 정신의학 크리닉을 방문해 전문 진단을 받으세요.",
          "휴직이나 장기 연가가 선생님과 교실 모두를 구하는 최고의 교육적 행동임을 온전히 납득해 주세요.",
          "오늘 당장 학교 일과 관련된 모든 메신저, 생각의 흐름을 강제로 스위치를 끄고 주위의 보호자나 신뢰하는 연인/가족에게 내 피로를 털어놓으세요."
        ]
      };
    }
  };

  const progress = ((currentIdx) / QUESTIONS.length) * 100;

  return (
    <div className="max-w-2xl mx-auto" id="self-assessment-wrapper">
      {!showResult ? (
        <div className="bg-white p-8 rounded-2xl border border-stone-200 shadow-sm space-y-8" id="assessment-test">
          {/* Header */}
          <div className="flex justify-between items-center pb-4 border-b border-stone-100">
            <div className="flex items-center gap-2 text-stone-700 font-semibold text-sm">
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
              <span>교사 마음 번아웃 자가진단</span>
            </div>
            <span className="text-xs font-mono font-semibold text-stone-400 bg-stone-50 px-2.5 py-1 rounded-full">
              {currentIdx + 1} / {QUESTIONS.length} 문항
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
            <motion.div
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
              className="bg-emerald-500 h-full rounded-full"
            ></motion.div>
          </div>

          {/* Question Text */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIdx}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="py-6 min-h-24 flex items-center"
            >
              <h3 className="text-xl font-medium text-stone-800 leading-relaxed font-sans">
                {QUESTIONS[currentIdx].text}
              </h3>
            </motion.div>
          </AnimatePresence>

          {/* Choices Grid */}
          <div className="grid grid-cols-1 gap-3.5 pt-4">
            {SCORING_LABELS.map((choice) => (
              <button
                key={choice.value}
                onClick={() => handleAnswer(choice.value)}
                className="w-full text-left px-6 py-4 rounded-xl border border-stone-200 hover:border-emerald-500 hover:bg-emerald-50/20 active:bg-emerald-50 transition-all font-medium text-stone-700 flex justify-between items-center group cursor-pointer"
              >
                <span>{choice.label}</span>
                <ArrowRight className="w-4 h-4 text-stone-300 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-2xl border border-stone-200 shadow-sm space-y-8"
          id="assessment-result"
        >
          {/* Result Header */}
          <div className="text-center space-y-4 pb-6 border-b border-stone-100">
            <div className="flex justify-center">{getScoreResult().icon}</div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-stone-400">자가진단 결과 마음 기상도</p>
              <h3 className="text-2xl font-bold text-stone-800">
                {getScoreResult().title}
              </h3>
            </div>
            {/* Big Score circle */}
            <div className="inline-flex items-baseline gap-1 bg-stone-50 px-4 py-2 rounded-full border border-stone-200/50">
              <span className="text-xs font-semibold text-stone-500">지수</span>
              <span className="text-2xl font-bold text-emerald-600 font-mono">
                {getScoreResult().score}
              </span>
              <span className="text-xs font-mono font-semibold text-stone-400">/ 24</span>
            </div>
          </div>

          {/* Result Explanation */}
          <div className={`p-6 rounded-xl border leading-relaxed text-sm ${getScoreResult().bg}`}>
            <p className="font-medium whitespace-pre-line">
              {getScoreResult().desc}
            </p>
          </div>

          {/* Customized Prescription Actions */}
          <div className="space-y-4">
            <h4 className="font-bold text-stone-800 text-sm flex items-center gap-1.5">
              🌿 선생님을 지키는 3가지 행동 처방전
            </h4>
            <div className="space-y-2.5">
              {getScoreResult().prescriptions.map((p, i) => (
                <div key={i} className="flex gap-3 bg-stone-50 p-4 rounded-xl border border-stone-200/50 text-stone-700 text-sm">
                  <span className="font-mono font-bold text-emerald-600 text-base leading-none">
                    0{i + 1}
                  </span>
                  <p className="leading-relaxed font-sans">{p}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-4 flex justify-center">
            <button
              onClick={restartTest}
              className="px-6 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>진단 다시 하기</span>
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
