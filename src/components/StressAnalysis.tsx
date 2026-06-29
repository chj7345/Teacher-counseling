import { useState, useEffect } from "react";
import { motion } from "motion/react";
import ReactMarkdown from "react-markdown";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from "recharts";
import { 
  TrendingUp, Sparkles, Brain, ShieldAlert, Users, FileText, Heart, RefreshCw, Zap, CheckCircle2, AlertTriangle, ArrowRight, MessageSquareQuote, Trash2, Clock, Download, FileDown
} from "lucide-react";

interface ChatRecord {
  category: "complaints" | "students" | "admin" | "burnout";
  updatedAt: string;
  messageCount: number;
}

interface AnalysisReport {
  scores: {
    complaints: number;
    students: number;
    admin: number;
    burnout: number;
  };
  primaryStress: "complaints" | "students" | "admin" | "burnout";
  primaryStressLabel: string;
  summary: string;
  triggers: string[];
  personalizedAdvice: string[];
  detailedReport: string;
  totalMessages: number;
  analyzedAt: string;
  records?: ChatRecord[];
}

const CATEGORY_META = {
  complaints: { label: "학부모 민원 갈등", color: "#EF4444", icon: ShieldAlert, bg: "bg-red-50", text: "text-red-700", desc: "학부모의 무리한 요구 및 전화, 면담 스트레스" },
  students: { label: "학생 지도 및 관계", color: "#3B82F6", icon: Users, bg: "bg-blue-50", text: "text-blue-700", desc: "교실 통제 불능, 지시 불응, 정서적 마찰" },
  admin: { label: "행정 업무 잡무 폭탄", color: "#F59E0B", icon: FileText, bg: "bg-amber-50", text: "text-amber-700", desc: "수업 외 과중한 서류 기안, 공문 수발" },
  burnout: { label: "정서적 소진 및 우울", color: "#10B981", icon: Heart, bg: "bg-emerald-50", text: "text-emerald-700", desc: "번아웃, 무력감, 자괴감, 교직 회의감" }
};

export default function StressAnalysis() {
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [chartType, setChartType] = useState<"bar" | "pie">("bar");
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const getOrCreateUserId = () => {
    let userId = localStorage.getItem("teacher_comfort_user_id");
    if (!userId) {
      userId = "user_" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem("teacher_comfort_user_id", userId);
    }
    return userId;
  };

  const loadAnalysis = async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    setLoadingStep(0);

    const userId = getOrCreateUserId();

    // Loading steps simulation for soothing user experience
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev < 3 ? prev + 1 : prev));
    }, 1500);

    try {
      const res = await fetch(`/api/analysis?userId=${userId}${forceRefresh ? "&refresh=true" : ""}`);
      if (!res.ok) {
        throw new Error("상담 내역을 분석하는 데 실패했습니다. 대화가 누적되면 더욱 정교한 분석을 받아보실 수 있습니다.");
      }
      const data = await res.json();
      setReport(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "분석 로딩 중 오류가 발생했습니다.");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const handleDeleteRecord = async (category: string) => {
    setIsDeleting(true);
    setDeleteError(null);
    const userId = getOrCreateUserId();
    try {
      const res = await fetch(`/api/chats?userId=${userId}&category=${category}`, {
        method: "DELETE"
      });

      if (!res.ok) {
        throw new Error("상담 기록 삭제에 실패했습니다.");
      }

      setDeletingCategory(null);
      await loadAnalysis(true);
    } catch (err: any) {
      console.error(err);
      setDeleteError(err.message || "기록을 삭제하는 도중 오류가 발생했습니다.");
    } finally {
      setIsDeleting(false);
    }
  };

  const exportToCSV = () => {
    if (!report || !report.records || report.records.length === 0) return;

    // Build CSV Headers and Rows
    const headers = ["상담 분야", "스트레스 점수 (0-100)", "주고받은 대화 횟수", "마지막 저장 시간"];
    const rows = report.records.map(record => {
      const meta = CATEGORY_META[record.category] || { label: record.category };
      const score = report.scores[record.category] ?? 0;
      return [
        meta.label,
        `${score}점`,
        `${record.messageCount}회`,
        new Date(record.updatedAt).toLocaleString("ko-KR")
      ];
    });

    // Excel compatibility with UTF-8 BOM (\uFEFF) to prevent Korean font corruption
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `마음오아시스_상담기록_목록_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToTxtReport = () => {
    if (!report) return;

    let content = `==================================================\n`;
    content += `        [마음오아시스] 교사 마음 건강 및 스트레스 종합 보고서\n`;
    content += `==================================================\n\n`;
    content += `발행 일시: ${new Date(report.analyzedAt).toLocaleString("ko-KR")}\n`;
    content += `총 상담 대화수: ${report.totalMessages}회\n`;
    content += `주요 스트레스 요인: ${report.primaryStressLabel}\n\n`;

    content += `--------------------------------------------------\n`;
    content += ` 1. 분야별 스트레스 지표 분석\n`;
    content += `--------------------------------------------------\n`;
    Object.entries(CATEGORY_META).forEach(([key, meta]) => {
      const score = report.scores[key as keyof typeof report.scores] ?? 0;
      const record = report.records?.find(r => r.category === key);
      const dialogueText = record ? ` (누적 대화수: ${record.messageCount}회)` : " (대화 내역 없음)";
      content += ` - ${meta.label}: ${score}점${dialogueText}\n`;
    });
    content += `\n`;

    content += `--------------------------------------------------\n`;
    content += ` 2. 스트레스 상태 종합 요약 소견\n`;
    content += `--------------------------------------------------\n`;
    content += `${report.summary}\n\n`;

    if (report.triggers && report.triggers.length > 0) {
      content += `--------------------------------------------------\n`;
      content += ` 3. 스트레스 유발 주요 요인 (트리거)\n`;
      content += `--------------------------------------------------\n`;
      report.triggers.forEach((trigger, i) => {
        content += ` [${i + 1}] ${trigger}\n`;
      });
      content += `\n`;
    }

    if (report.personalizedAdvice && report.personalizedAdvice.length > 0) {
      content += `--------------------------------------------------\n`;
      content += ` 4. 마음 치유 및 일상 처방전 가이드\n`;
      content += `--------------------------------------------------\n`;
      report.personalizedAdvice.forEach((advice, i) => {
        content += ` [${i + 1}] ${advice}\n`;
      });
      content += `\n`;
    }

    if (report.detailedReport) {
      content += `--------------------------------------------------\n`;
      content += ` 5. 인공지능(AI) 심층 분석 보고서 전문\n`;
      content += `--------------------------------------------------\n`;
      const cleanReport = report.detailedReport
        .replace(/###\s+/g, "\n■ ")
        .replace(/##\s+/g, "\n▶ ")
        .replace(/\*\*/g, "");
      content += cleanReport + `\n\n`;
    }

    content += `==================================================\n`;
    content += ` * 본 보고서는 AI 자가상담 분석으로, 일체의 의료 목적 진단을 대체할 수 없습니다.\n`;
    content += ` * 마음오아시스는 선생님의 행복하고 안전한 교실 속 마음 가짐을 언제나 지지합니다.\n`;
    content += `==================================================\n`;

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `마음오아시스_스트레스_종합분석_보고서_${new Date().toISOString().slice(0, 10)}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    loadAnalysis();
  }, []);

  const loadingMessages = [
    "선생님이 소중히 남겨주신 대화록을 서랍에서 조심스레 꺼내고 있습니다...",
    "텍스트 뒤에 가려진 마찰, 불안, 번아웃의 감정 지표를 정교하게 계측하는 중입니다...",
    "선생님께 가장 어울리는 맞춤형 마음 처방전과 분석 소견서를 정성껏 지어내는 중입니다...",
    "마지막 정서 정밀 진단 결과를 예쁘게 포장하고 있습니다..."
  ];

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center min-h-[450px] flex flex-col items-center justify-center space-y-6" id="analysis-loading-container">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-4 border-emerald-100 border-t-emerald-600 animate-spin"></div>
          <Brain className="w-6 h-6 text-emerald-600 absolute top-5 left-5 animate-pulse" />
        </div>
        <div className="space-y-2 max-w-md">
          <h3 className="text-lg font-bold text-stone-800 font-sans">
            마음 데이터 AI 정밀 분석 중
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed min-h-[40px] px-4">
            {loadingMessages[loadingStep]}
          </p>
        </div>
        <div className="w-48 bg-stone-100 h-1 rounded-full overflow-hidden">
          <div 
            className="bg-emerald-500 h-full transition-all duration-1000" 
            style={{ width: `${(loadingStep + 1) * 25}%` }}
          ></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center space-y-4" id="analysis-error-container">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
        <h3 className="text-lg font-bold text-stone-800 font-sans">분석을 진행할 수 없습니다</h3>
        <p className="text-sm text-stone-500 max-w-md mx-auto leading-relaxed">
          {error}
        </p>
        <button
          onClick={() => loadAnalysis()}
          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2.5 px-5 rounded-xl transition-all cursor-pointer inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          다시 분석 시도하기
        </button>
      </div>
    );
  }

  if (!report) return null;

  // Format Recharts data
  const chartData = [
    { name: "민원 갈등", score: report.scores.complaints, fill: CATEGORY_META.complaints.color },
    { name: "학생 지도", score: report.scores.students, fill: CATEGORY_META.students.color },
    { name: "행정 잡무", score: report.scores.admin, fill: CATEGORY_META.admin.color },
    { name: "정서 소진", score: report.scores.burnout, fill: CATEGORY_META.burnout.color }
  ];

  const totalScore = (report.scores.complaints || 0) + (report.scores.students || 0) + (report.scores.admin || 0) + (report.scores.burnout || 0);
  const pieData = [
    { name: "민원 갈등", score: report.scores.complaints || 0, value: totalScore > 0 ? Math.round(((report.scores.complaints || 0) / totalScore) * 100) : 25, fill: CATEGORY_META.complaints.color },
    { name: "학생 지도", score: report.scores.students || 0, value: totalScore > 0 ? Math.round(((report.scores.students || 0) / totalScore) * 100) : 25, fill: CATEGORY_META.students.color },
    { name: "행정 잡무", score: report.scores.admin || 0, value: totalScore > 0 ? Math.round(((report.scores.admin || 0) / totalScore) * 100) : 25, fill: CATEGORY_META.admin.color },
    { name: "정서 소진", score: report.scores.burnout || 0, value: totalScore > 0 ? Math.round(((report.scores.burnout || 0) / totalScore) * 100) : 25, fill: CATEGORY_META.burnout.color }
  ].filter(item => item.score > 0 || totalScore === 0);

  const primaryMeta = CATEGORY_META[report.primaryStress] || CATEGORY_META.burnout;
  const PrimaryIcon = primaryMeta.icon;

  return (
    <div className="space-y-6" id="stress-analysis-dashboard">
      {/* Intro and Action */}
      <div className="bg-white rounded-3xl border border-stone-200/60 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">AI 마음 리포트</span>
            <h2 className="text-xl font-bold text-stone-900 font-sans">선생님의 마음 스트레스 정밀 진단</h2>
          </div>
          <p className="text-xs text-stone-500">
            선생님이 그동안 1:1 상담실에서 나누신 대화의 결을 분석해, 가장 마음을 괴롭히는 요소를 계측합니다.
          </p>
        </div>

        <button
          onClick={() => loadAnalysis(true)}
          className="bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-semibold py-2.5 px-4 rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-sm shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          상담기록 연동 & 다시 분석하기
        </button>
      </div>

      {/* Main Stats and Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Chart and Category percentages */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-6 md:p-8 space-y-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-stone-800 font-sans flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                {chartType === "bar" ? "스트레스 카테고리별 피로 지수" : "스트레스 카테고리별 누적 비중"}
              </h3>
              <p className="text-xs text-stone-400">
                {chartType === "bar" 
                  ? "대화 분석 및 감정 가중치를 기반으로 집계된 피로 점수(0~100)입니다." 
                  : "전체 스트레스 발화 비중 및 감정 소모 점수의 점유비(%)입니다."}
              </p>
            </div>

            {/* Visual Type Pill Switcher */}
            <div className="flex bg-stone-100 p-1 rounded-xl self-start sm:self-auto shrink-0 border border-stone-200/40">
              <button
                onClick={() => setChartType("bar")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  chartType === "bar"
                    ? "bg-white text-stone-800 shadow-sm"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                피로도 점수 (막대)
              </button>
              <button
                onClick={() => setChartType("pie")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  chartType === "pie"
                    ? "bg-white text-stone-800 shadow-sm"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                스트레스 비중 (파이)
              </button>
            </div>
          </div>

          {/* Visual Graph with recharts */}
          <div className="h-64 w-full flex items-center justify-center" id="analysis-recharts-chart">
            {chartType === "bar" ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#F5F5F4', opacity: 0.5 }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white border border-stone-200 p-2.5 rounded-lg shadow-md text-xs space-y-1">
                            <p className="font-semibold text-stone-800">{data.name}</p>
                            <p className="text-emerald-600 font-bold">피로도: {payload[0].value}점</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="score" radius={[8, 8, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white border border-stone-200 p-2.5 rounded-lg shadow-md text-xs space-y-1">
                            <p className="font-semibold text-stone-800">{data.name}</p>
                            <p className="text-emerald-600 font-bold">스트레스 점유비: {payload[0].value}%</p>
                            <p className="text-stone-400 text-[10px]">피로 지수: {data.score}점</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36}
                    iconType="circle"
                    formatter={(value) => {
                      const item = pieData.find(d => d.name === value);
                      return (
                        <span className="text-xs text-stone-600 font-medium">
                          {value} {item ? `(${item.value}%)` : ""}
                        </span>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Individual detailed rows */}
          <div className="space-y-3 pt-4 border-t border-stone-100">
            {Object.entries(CATEGORY_META).map(([key, value]) => {
              const score = report.scores[key as keyof typeof report.scores] || 0;
              const Icon = value.icon;
              return (
                <div key={key} className="flex items-center justify-between gap-4 p-2 hover:bg-stone-50 rounded-xl transition-all">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`p-2 rounded-lg ${value.bg} ${value.text}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-800">{value.label}</p>
                      <p className="text-[10px] text-stone-400 truncate max-w-xs">{value.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-24 bg-stone-100 h-1.5 rounded-full overflow-hidden hidden sm:block">
                      <div 
                        className="h-full transition-all duration-1000"
                        style={{ backgroundColor: value.color, width: `${score}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-mono font-bold text-stone-700 w-10 text-right">
                      {score}점
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right column: Diagnostic Summary & Core stressors */}
        <div className="lg:col-span-5 space-y-6">
          {/* Primary Stress Card */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50/40 rounded-3xl border border-amber-200/60 p-6 md:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className={`p-2.5 rounded-xl bg-amber-600 text-white shadow-sm`}>
                <PrimaryIcon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-amber-800 font-bold">가장 가파른 스트레스 분야</span>
                <h3 className="text-lg font-bold text-stone-900">{report.primaryStressLabel}</h3>
              </div>
            </div>

            <div className="bg-white/70 backdrop-blur-sm border border-amber-200/30 p-4 rounded-2xl relative">
              <MessageSquareQuote className="w-8 h-8 text-amber-200/60 absolute -top-2 -left-1" />
              <p className="text-xs text-stone-700 leading-relaxed font-sans select-text relative z-10 pl-2">
                "{report.summary}"
              </p>
            </div>

            <div className="text-[11px] text-stone-400 flex items-center justify-between font-mono">
              <span>총 {report.totalMessages}회 상담 기반</span>
              <span>최근 분석: {new Date(report.analyzedAt).toLocaleDateString("ko-KR")}</span>
            </div>
          </div>

          {/* Stress Triggers (스트레스 발화 트리거) */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 space-y-4">
            <h3 className="text-sm font-bold text-stone-800 font-sans flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500 animate-pulse" />
              선생님의 주요 스트레스 트리거
            </h3>
            <p className="text-xs text-stone-400">대화 속 빈번하게 언급되거나 민감성이 높게 도출된 요인입니다.</p>

            <ul className="space-y-2.5">
              {report.triggers.map((trigger, index) => (
                <li key={index} className="flex items-start gap-2 text-xs text-stone-600 leading-normal">
                  <span className="w-5 h-5 rounded-full bg-stone-100 text-stone-500 flex items-center justify-center font-mono font-bold shrink-0 text-[10px]">
                    {index + 1}
                  </span>
                  <span className="pt-0.5 select-text">{trigger}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Advice Grid & Deep Report Document */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Personalized Advice */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-stone-200 p-6 md:p-8 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-stone-800 font-sans flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              오늘의 맞춤 마음 솔루션
            </h3>
            <p className="text-xs text-stone-400 mt-0.5">상처받은 마음에 단단한 정서 방패막이를 쌓아줄 현실적 팁입니다.</p>
          </div>

          <div className="space-y-3.5 my-4">
            {report.personalizedAdvice.map((advice, index) => (
              <div key={index} className="flex gap-3 items-start p-3 bg-stone-50 rounded-2xl border border-stone-100">
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-xs text-stone-700 leading-relaxed font-sans select-text">
                  {advice}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 text-center">
            <p className="text-[11px] text-emerald-800 leading-normal font-sans">
              "교사라는 직분 이전에 선생님은 소중한 인간입니다. 마음 챙김 탭의 호흡 명상으로 오늘 하루 긴장된 감정선을 먼저 다듬어 보세요."
            </p>
          </div>
        </div>

        {/* Right Column: Deep Psychological Report */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-6 md:p-8 space-y-4">
          <div className="border-b border-stone-100 pb-4">
            <h3 className="text-base font-bold text-stone-900 font-sans">
              종합 마음건강 심리분석 소견서
            </h3>
            <p className="text-xs text-stone-400 mt-0.5">임상적 공감과 성찰을 가득 담은 전문 상담사의 마음 독해 보고서입니다.</p>
          </div>

          <div className="text-stone-700 text-[14px] leading-relaxed space-y-4 font-serif whitespace-pre-line text-justify select-text bg-[#FCFCFA] border border-stone-200/50 p-6 rounded-2xl shadow-inner max-h-[420px] overflow-y-auto markdown-body">
            <ReactMarkdown>{report.detailedReport}</ReactMarkdown>
          </div>
        </div>
      </div>

      {/* 4. Archived Counseling Records Management */}
      {report.records && report.records.length > 0 && (
        <div className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 space-y-6" id="chats-records-management">
          <div className="border-b border-stone-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-stone-900 font-sans flex items-center gap-2">
                <Trash2 className="w-4.5 h-4.5 text-red-500" />
                보관된 상담 기록 관리
              </h3>
              <p className="text-xs text-stone-400 mt-0.5">
                안전하게 클라우드에 보관된 분야별 1:1 상담 기록 목록입니다. 불필요한 고민 기록은 개별적으로 삭제할 수 있습니다.
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={exportToCSV}
                className="bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-700 text-xs font-semibold py-2 px-3.5 rounded-xl cursor-pointer transition-all flex items-center gap-1.5 shadow-sm hover:shadow-md"
                title="상담기록 리스트를 Excel 호환 CSV 파일로 내보냅니다."
              >
                <Download className="w-3.5 h-3.5 text-stone-500" />
                CSV 내보내기
              </button>
              <button
                onClick={exportToTxtReport}
                className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold py-2 px-3.5 rounded-xl cursor-pointer transition-all flex items-center gap-1.5 shadow-sm hover:shadow-md"
                title="종합적인 심리분석 소견 보고서 전문을 텍스트 파일로 다운로드합니다."
              >
                <FileDown className="w-3.5 h-3.5 text-emerald-600" />
                종합 분석 보고서 다운로드
              </button>
            </div>

            {deleteError && (
              <span className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-1.5 rounded-lg font-medium">
                {deleteError}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.records.map((record) => {
              const meta = CATEGORY_META[record.category] || CATEGORY_META.burnout;
              const Icon = meta.icon;
              const isConfirming = deletingCategory === record.category;

              return (
                <div 
                  key={record.category} 
                  className={`border rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 ${
                    isConfirming 
                      ? "border-red-200 bg-red-50/20 shadow-sm" 
                      : "border-stone-100 bg-stone-50/40 hover:bg-stone-50 hover:border-stone-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl ${meta.bg} ${meta.text}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-stone-800">{meta.label}</h4>
                        <p className="text-[11px] text-stone-400 flex items-center gap-1.5 mt-0.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>마지막 저장: {new Date(record.updatedAt).toLocaleString("ko-KR")}</span>
                        </p>
                      </div>
                    </div>
                    <span className="bg-stone-100 text-stone-600 font-semibold text-[10px] px-2.5 py-1 rounded-full border border-stone-200/40 shrink-0">
                      대화 {record.messageCount}회
                    </span>
                  </div>

                  <div className="mt-4 pt-4 border-t border-dashed border-stone-200/60 flex items-center justify-end">
                    {isConfirming ? (
                      <div className="flex items-center gap-2.5 w-full justify-between">
                        <span className="text-xs font-semibold text-red-600 animate-pulse">정말 삭제하시겠습니까?</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            disabled={isDeleting}
                            onClick={() => handleDeleteRecord(record.category)}
                            className="bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-[11px] font-bold py-1.5 px-3 rounded-lg cursor-pointer transition-all flex items-center gap-1"
                          >
                            {isDeleting ? "삭제 중..." : "예, 삭제"}
                          </button>
                          <button
                            disabled={isDeleting}
                            onClick={() => setDeletingCategory(null)}
                            className="bg-white border border-stone-200 hover:bg-stone-100 disabled:opacity-50 text-stone-600 text-[11px] font-semibold py-1.5 px-3 rounded-lg cursor-pointer transition-all"
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setDeletingCategory(record.category);
                          setDeleteError(null);
                        }}
                        className="text-stone-400 hover:text-red-600 text-xs font-semibold py-1.5 px-3 rounded-lg hover:bg-red-50/60 cursor-pointer transition-all flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        기록 삭제
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
