import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Compass, RefreshCw, Copy, Check, ShieldAlert, Heart } from "lucide-react";

const QUOTES = [
  "선생님, 오늘 하루도 참 고생 많으셨습니다. 세상의 모든 거목도 작은 씨앗과 그것을 가꾼 정성 어린 손길에서 시작되었습니다.",
  "완벽한 교사가 되려 애쓰지 마세요. 오늘 교실의 문을 열고 아이들 앞에 서준 것만으로도 선생님은 온 힘을 다하신 겁니다.",
  "아이들의 마음에 심은 따뜻한 말 한마디는 비록 지금 보이지 않더라도 언젠가 반드시 싹을 틔우는 기적을 만들어냅니다.",
  "선생님이기 전에 귀한 한 사람입니다. 다른 이를 돌보느라 가장 먼저 챙겨야 할 선생님의 숨결을 잊지 마세요.",
  "흔들리지 않고 피는 꽃이 어디 있으랴. 오늘 교실에서 겪은 좌절은 실패가 아니라 선한 열정이 지나간 뜨거운 흔적입니다.",
  "때로는 한 걸음 물러나 아무것도 하지 않아도 괜찮습니다. 선생님의 심신을 돌보는 일이 아이들을 위한 가장 현명한 교육입니다."
];

const COMPLAINT_TIPS = [
  {
    situation: "격양된 감정으로 교사 개인 휴대폰으로 퇴근 후에 전화해 항의할 때",
    scaryPhrase: "지금 당장 해명하세요! 내 아이가 억울하다잖아요!",
    philosophy: "교사의 정당한 휴식권 확보 및 공식 소통 채널로의 유도",
    template: "어머님, 아버님. 많이 속상하셨겠습니다. 다만 지금은 일과 외 시간이므로 제가 자세한 교육과정 기록을 확인하기 어렵습니다. 내일 오전 중으로 학교 공식 유선 전화를 통해 연락 주시면, 차분히 확인하고 세심히 대화 나누겠습니다. 편안한 저녁 되십시오."
  },
  {
    situation: "학생 간 다툼에서 우리 아이가 피해자라며 일방적인 처벌을 요구할 때",
    scaryPhrase: "그 집 애가 문제인 거 뻔히 알면서 왜 정학 안 시켜요?",
    philosophy: "법적 한계 안내 및 감정 차단과 객관적 절차 강조",
    template: "학부모님, 아이가 다쳐 마음이 무척 무거우실 줄 압니다. 학교폭력 및 생활지도는 교육청 가이드라인 및 학교 규칙에 의거한 객관적 조사를 바탕으로 공정하게 처리됩니다. 교사 개인이 임의로 처벌 수위를 정할 수 없음을 양해해 주시기 바라며, 양측 학생의 입장을 모두 충실히 청취하여 매뉴얼대로 명확히 진행하겠습니다."
  },
  {
    situation: "교사의 지도 방식이나 자질을 폄하하며 비난할 때",
    scaryPhrase: "선생님 자질이 의심스럽네요. 애를 어떻게 가르치는 겁니까?",
    philosophy: "감정적 대꾸 금지, 공적 교육 활동임과 단호함 강조",
    template: "선생으로서 부족한 점이 느껴지셨다면 안타깝게 생각합니다. 제 모든 지도는 국가 교육과정과 학교 교육계획, 학생들의 안전한 생활 지도를 목적으로 정당하게 이루어지고 있습니다. 혹 개선이 필요한 구체적인 학급 운영 건의 사항이 있으시다면 서면이나 공식 면담을 신청해 주시면 면밀히 검토하겠습니다."
  }
];

export default function MindfulnessGuide() {
  const [quote, setQuote] = useState(QUOTES[0]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  
  // Breathing States: 'inhale' -> 'hold' -> 'exhale' -> 'rest'
  const [breathState, setBreathState] = useState<'inhale' | 'hold' | 'exhale' | 'rest'>('inhale');
  const [timer, setTimer] = useState(4);

  // Quote generator
  const rotateQuote = () => {
    const currentIndex = QUOTES.indexOf(quote);
    let nextIndex = Math.floor(Math.random() * QUOTES.length);
    while (nextIndex === currentIndex) {
      nextIndex = Math.floor(Math.random() * QUOTES.length);
    }
    setQuote(QUOTES[nextIndex]);
  };

  // Breathing loop logic (4s inhale, 4s hold, 4s exhale, 4s rest)
  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          // Switch state
          setBreathState((currentState) => {
            switch (currentState) {
              case 'inhale': return 'hold';
              case 'hold': return 'exhale';
              case 'exhale': return 'rest';
              case 'rest': return 'inhale';
              default: return 'inhale';
            }
          });
          return 4; // Reset to 4 seconds
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const getBreathText = () => {
    switch (breathState) {
      case 'inhale': return "숨을 깊게 들이쉬세요 (Inhale)";
      case 'hold': return "숨을 멈추고 머무르세요 (Hold)";
      case 'exhale': return "입으로 부드럽게 내쉬세요 (Exhale)";
      case 'rest': return "몸의 긴장을 완전히 푸세요 (Rest)";
    }
  };

  const getBreathBg = () => {
    switch (breathState) {
      case 'inhale': return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case 'hold': return "bg-blue-50 text-blue-800 border-blue-200";
      case 'exhale': return "bg-amber-50 text-amber-800 border-amber-200";
      case 'rest': return "bg-stone-50 text-stone-700 border-stone-200";
    }
  };

  const copyTemplate = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-12" id="mindfulness-guide-container">
      {/* 1. Quote Header */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-2xl border border-stone-200 shadow-sm relative overflow-hidden"
        id="quote-card"
      >
        <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-2 text-emerald-700 font-medium text-sm">
            <Heart className="w-4 h-4 fill-emerald-500 text-emerald-500" />
            <span>선생님을 위한 오늘의 한마디</span>
          </div>
          <button
            onClick={rotateQuote}
            className="text-stone-400 hover:text-emerald-600 transition-colors p-1 hover:bg-stone-50 rounded"
            title="다른 위로 보기"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={quote}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.3 }}
            className="text-stone-700 text-lg font-medium leading-relaxed font-sans"
          >
            "{quote}"
          </motion.p>
        </AnimatePresence>
      </motion.div>

      {/* 2. Visual Breathing Exercise */}
      <div className="bg-gradient-to-br from-emerald-50/50 to-teal-50/50 p-8 rounded-2xl border border-stone-200 shadow-sm" id="breathing-guide">
        <div className="max-w-md mx-auto text-center space-y-6">
          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-stone-800 flex items-center justify-center gap-2">
              <Compass className="w-5 h-5 text-emerald-600 animate-spin-slow" />
              민원 직후, 분노 조절을 위한 5분 호흡기 (4-4-4-4 호흡법)
            </h3>
            <p className="text-sm text-stone-500 leading-relaxed">
              격앙된 대화나 극심한 스트레스를 받은 직후, 심장박동수를 안정시키고 자율신경계를 리셋하는 안심 호흡법입니다. 동그라미의 움직임에 맞추어 깊이 숨쉬어 보세요.
            </p>
          </div>

          {/* Interactive Circle Container */}
          <div className="relative h-64 flex items-center justify-center">
            {/* Pulsing Breathing Circle */}
            <motion.div
              animate={{
                scale: breathState === 'inhale' ? 1.4 : breathState === 'hold' ? 1.4 : breathState === 'exhale' ? 0.9 : 0.9,
                opacity: [0.8, 1, 0.8]
              }}
              transition={{
                duration: 4,
                ease: "easeInOut"
              }}
              className={`w-40 h-40 rounded-full flex flex-col items-center justify-center border-4 shadow-lg transition-colors duration-1000 ${
                breathState === 'inhale' ? 'bg-emerald-100/90 border-emerald-400 text-emerald-800' :
                breathState === 'hold' ? 'bg-blue-100/90 border-blue-400 text-blue-800' :
                breathState === 'exhale' ? 'bg-amber-100/90 border-amber-400 text-amber-800' :
                'bg-stone-100/90 border-stone-300 text-stone-700'
              }`}
            >
              <div className="text-3xl font-bold font-mono">{timer}</div>
              <div className="text-xs font-semibold mt-1">
                {breathState === 'inhale' ? '들이쉬고' :
                 breathState === 'hold' ? '멈추고' :
                 breathState === 'exhale' ? '내쉬고' : '편히쉬기'}
              </div>
            </motion.div>

            {/* Glowing Aura Ring */}
            <div className="absolute w-44 h-44 rounded-full border border-stone-200 animate-ping-slow pointer-events-none"></div>
          </div>

          {/* State Description */}
          <div className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors duration-1000 ${getBreathBg()}`}>
            {getBreathText()}
          </div>
        </div>
      </div>

      {/* 3. Emergency Complaint Handling Advice */}
      <div className="space-y-6" id="emergency-complaints">
        <div className="space-y-1">
          <h3 className="text-xl font-semibold text-stone-800 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
            선생님 보호용 응급 민원 정중 대처 가이드
          </h3>
          <p className="text-sm text-stone-500">
            학부모의 무리한 통화나 모욕적인 비난 상황에서 감정 소모를 줄이고, 나를 단단히 방어해 주는 공적 대응 템플릿입니다. 복사하여 문자로 회신하거나 유선 대응에 참고하세요.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {COMPLAINT_TIPS.map((tip, index) => (
            <div key={index} className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                    상황 #{index + 1}
                  </span>
                  <h4 className="font-semibold text-stone-800 text-sm leading-snug">
                    {tip.situation}
                  </h4>
                </div>
                
                <div className="p-3 bg-red-50/50 rounded-lg border border-red-100">
                  <p className="text-xs text-stone-400 font-medium">실제 당하는 무례한 말</p>
                  <p className="text-xs font-bold text-red-700 italic mt-0.5">
                    "{tip.scaryPhrase}"
                  </p>
                </div>

                <div className="p-3 bg-emerald-50/30 rounded-lg border border-emerald-100/50">
                  <p className="text-xs text-emerald-700 font-semibold mb-1">대처 핵심 가치</p>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {tip.philosophy}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-stone-100">
                <p className="text-xs font-bold text-stone-800 flex items-center gap-1">
                  💡 추천 회신 메시지
                </p>
                <div className="bg-stone-50 p-3 rounded-lg text-xs text-stone-700 leading-relaxed max-h-36 overflow-y-auto font-mono">
                  {tip.template}
                </div>
                <button
                  onClick={() => copyTemplate(tip.template, index)}
                  className="w-full py-1.5 px-3 bg-stone-100 hover:bg-emerald-50 hover:text-emerald-700 text-stone-700 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5"
                >
                  {copiedIndex === index ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>복사 완료!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>대응 문구 복사하기</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
