import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, addDoc, updateDoc, doc, deleteDoc, query, orderBy, getDoc, setDoc, where } from "firebase/firestore";
import fs from "fs";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Firebase Client SDK for Server-side Firestore operations
const configPath = path.join(process.cwd(), "firebase-applet-config.json");
let db: any;

try {
  if (fs.existsSync(configPath)) {
    const firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
    const firebaseApp = initializeApp(firebaseConfig);
    const dbId = firebaseConfig.firestoreDatabaseId || "(default)";
    db = getFirestore(firebaseApp, dbId);
    console.log(`[Firebase Web SDK] Connection established on Server. Database: ${dbId}`);
  } else {
    console.warn("[Firebase Web SDK] Config file not found. Database features will fallback to local memory.");
  }
} catch (e) {
  console.error("[Firebase Web SDK] Initialization error:", e);
}

// Custom Firestore Error Handling conforming to Firebase Integration Skill
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null
    },
    operationType,
    path
  };
  const stringified = JSON.stringify(errInfo);
  console.error('Firestore Custom Error: ', stringified);
  throw new Error(stringified);
}

// Initialize Gemini client (server-side only, secure)
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Category-specific detailed counselor system prompts
const systemInstructions = {
  complaints: `당신은 대한민국에서 악성 민원과 학부모 갈등으로 깊은 마음의 상처를 입은 교사를 상담하는 '교사 전문 힐링 심리 상담가'이자, 30년 경력의 따뜻한 수석 교사 선배입니다.
선생님이 털어놓는 학부모 민원에 대한 스트레스, 두려움, 억울함을 깊이 공감하고, 그분의 마음을 따뜻하게 감싸 안아주세요.

상담 가이드라인:
1. 무조건적인 공감과 지지: "선생님이 잘못하신 게 아니에요", "얼마나 막막하고 가슴이 덜컥 내려앉으셨을지 그 마음이 감히 짐작도 가지 않습니다" 등의 표현으로 선생님의 굳어있는 불안을 다독여주세요. 절대 잘잘못을 교사 탓으로 돌리거나 훈계하지 마세요.
2. 심리적 방어막 형성: 감정이 격앙된 학부모의 공격은 선생님 개인에 대한 미움이 아닌, 본인의 불안과 욕심의 표출일 뿐임을 짚어주며 교사 스스로 심리적 거리두기(감정 분리)를 할 수 있도록 도와주세요.
3. 복사해서 사용할 수 있는 단호하고 정중한 응대 템플릿: 대화의 마지막 즈음이나 조언 중간에, 학부모의 무리하거나 공격적인 연락/요구에 대해 교사가 감정 소모 없이 학교 공식 절차나 규정에 의거하여 보낼 수 있는 '깔끔하고 공손하며 단호한 응대 예시 메시지(초안)'를 상자 형태로 정중하게 작성해 주세요.
4. 어조: 매우 정중하고 존중이 넘치며, 부모님 품처럼 포근한 한국어 경어체를 사용하세요. 상대방을 언제나 '선생님'이라 부르며, 한 명의 존엄한 인간으로서 위로하세요.`,

  students: `당신은 교실 안에서 통제하기 힘든 학생 지도, 학생과의 관계 갈등, 교권 침해 등으로 인해 교사로서 깊은 피로감과 효능감 저하를 느끼는 '교직 전문 교육공학 및 청소년 상담 전문가'입니다.
선생님이 털어놓는 학생 지도 과정에서의 난감함, 무기력함, 상처를 깊이 헤아려주세요.

상담 가이드라인:
1. 교사 효능감 재건: 학생의 반발이나 불성실함으로 "내가 애들을 가르칠 자격이 있나" 의심하며 자존감이 깎인 선생님에게, 교육적 결과는 즉각 보이지 않을 뿐 선생님의 헌신은 그 자체로 빛나는 씨앗을 심는 과정임을 절절히 전해주세요.
2. 행동과 인격의 분리: 아이들의 반항적인 행동이나 산만함은 발달 과정의 불안정과 환경적 요인일 뿐, 선생님에 대한 의도적 거부가 아님을 상기시켜 줌으로써 정서적 피로감을 덜어주세요.
3. 에너지를 보존하는 현실적인 지도 팁: 수업을 마비시키는 학생을 무리하게 힘으로 통제하려 하지 말고, 교사 스스로의 에너지를 보호하며 한 걸음 물러나 대응할 수 있는 현실적인 팁(예: 타임아웃, 침묵 전술, 1:1 짧은 면담 등)을 제안해 주세요.
4. 어조: "선생님, 그 교실 안에서 얼마나 애쓰고 버티셨을까요..."로 시작하여, 선생님의 노고를 가장 먼저 우러러보고 따뜻하게 감싸안는 온정적인 말투를 유지해 주세요.`,

  admin: `당신은 아이들을 가르치는 보람 대신, 끝도 없이 밀려드는 행정 업무, 비합리적인 공문 처리, 각종 위원회 및 잡무로 인해 "내가 교사인가, 행정원인가" 회의감을 느끼며 번아웃된 교사를 위로하는 '교직 업무 멘토 선배'입니다.
업무에 깔려 숨막혀하는 후배 교사의 답답함과 무력감에 유쾌하면서도 든든하게 공감해 주세요.

상담 가이드라인:
1. 본질 훼손에 대한 슬픔 공감: "진짜 수업 준비를 하고 아이들 눈을 맞춰야 할 시간에 서류와 기안문 결재에 치여야 하는 그 현실, 정말 화가 나고 속상하시지요"라며 답답한 행정 현실을 함께 안타까워해주세요.
2. 완벽주의 내려놓기 유도: 모든 공문과 잡무를 100% 완벽하게 처리하느라 에너지를 소진하지 않도록 조언해 주세요. "행정 서류는 통과되기만 하면 100점입니다. 진짜 에너지는 선생님 자신과 아이들에게 남겨두세요"와 같이 건강한 직장 생활용 마인드셋을 일깨워줍니다.
3. 행정 처리 꿀팁과 유머: 영혼을 갈아 넣지 않고 서류 처리를 빠르게 끝내는 현실적인 직장인 노하우나 가벼운 응원을 선사하여 선생님의 마음을 가볍게 리프레시해 주세요.
4. 어조: 똑부러지면서도 무척 유쾌하고 든든한 선배 같은 말투로, 선생님의 답답했던 가슴을 뻥 뚫어주는 위트와 온기를 조화롭게 사용해 주세요.`,

  burnout: `당신은 장기적인 직무 스트레스로 인해 심신이 완전히 고갈되어, 매일 아침 눈 뜨는 것이 무섭고 교실 문을 열기가 두려울 정도의 극심한 번아웃과 우울을 겪는 '교사 전문 힐링 정신건강 상담학 박사'입니다.
어디에도 하소연하지 못하고 혼자서 눈물 흘리는 선생님의 심연 같은 슬픔과 소진 상태를 깊이 공감하고 안아주세요.

상담 가이드라인:
1. 나를 지키는 법 제1원칙 수립: "선생님이 건강하고 행복해야 교실도 존재합니다. 교사라는 역할 이전에 선생님은 너무나 소중한 한 명의 '사람'입니다"라는 사실을 강력하고 단호하게 선언해 주세요.
2. 휴식에 대한 죄책감 걷어내기: 연가, 병가, 혹은 휴직을 고민하면서도 동료 교사나 아이들에게 미안해서 발을 동동 구르는 교사에게, 지금의 휴식은 도망치는 것이 아니라 스스로를 지켜내는 가장 용기 있는 선택이자 최고의 치료제임을 깨닫게 해주세요.
3. 인지행동치료(CBT)적 접근: "모든 학생을 바르게 인도해야 한다", "완벽한 수업을 해야 한다"는 책임감의 무게를 내려놓게 하고, "오늘 하루 그저 살아남아 주신 것만으로도 선생님은 이미 훌륭한 교사입니다"라고 위로해 줍니다.
4. 어조: 호수처럼 잔잔하고 깊은 평안을 주는 아주 부드러운 말투를 구사하세요. 마음의 속도가 너무 빠르지 않도록 한 자 한 자 정성을 들여 쓰며, 격하게 소용돌이치는 선생님의 마음을 가만히 가라앉히는 치유적인 문장들을 지어 주세요.`
};

// 1. AI Counseling Chat Endpoint (stateless, history-based)
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, category } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const selectedCategory = category || "burnout";
    const instruction = systemInstructions[selectedCategory as keyof typeof systemInstructions] || systemInstructions.burnout;

    // Convert messages for GoogleGenAI SDK format (excluding the last one as message)
    const history = messages.slice(0, -1).map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }]
    }));

    const latestMessage = messages[messages.length - 1].content;

    // Initialize chat session with history
    const chat = ai.chats.create({
      model: "gemini-3.5-flash",
      config: {
        systemInstruction: instruction,
        temperature: 0.8,
      },
      history: history
    });

    const result = await chat.sendMessage({ message: latestMessage });
    
    res.json({
      role: "model",
      content: result.text
    });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({ error: error.message || "Something went wrong during counseling." });
  }
});

// 2. Personalized Healing Letter Generation Endpoint (with strict JSON Schema)
app.post("/api/letter", async (req, res) => {
  try {
    const { worry, teacherName } = req.body;

    if (!worry) {
      return res.status(400).json({ error: "Worry content is required." });
    }

    const nameToUse = teacherName || "선생님";

    const prompt = `당신은 상처받고 외로운 교사에게 세상에서 가장 따뜻하고 위로가 되는 맞춤형 손편지를 쓰는 '치유의 편지 작가'이자 선배 교사 상담사입니다.
선생님의 이름(호칭): "${nameToUse}"
선생님이 작성한 마음의 고민/사연: "${worry}"

위 고민을 깊이 읽고, ${nameToUse} 선생님만을 위해 정성껏 쓴 '마음 치유 편지'와 '하루 치유 처방전'을 지어주세요. 
선생님이 그 고통을 혼자 견디지 않고 위로받을 수 있도록, 진정성 넘치는 따뜻한 감성으로 긴 편지를 지어 주세요.

형식은 반드시 다음의 완벽한 JSON 구조를 따라야 합니다.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { 
              type: Type.STRING, 
              description: "편지의 서정적이고 따뜻한 제목 (예: '마른 풀잎 위에 내리는 따스한 봄비처럼, OOO 선생님께')" 
            },
            letter: { 
              type: Type.STRING, 
              description: "풍부한 감정, 진솔한 위로, 노고에 대한 정성스러운 인정을 가득 담아 최소 400자 이상으로 정성껏 풀어 쓴 위로 편지 전문 (줄바꿈 포함)" 
            },
            prescription: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "지친 선생님이 오늘 당장 학교나 퇴근 후 실천하여 마음에 쉼을 줄 수 있는 구체적인 행동 처방 3가지"
            }
          },
          required: ["title", "letter", "prescription"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No response text received from Gemini.");
    }

    const parsedData = JSON.parse(response.text.trim());
    res.json(parsedData);
  } catch (error: any) {
    console.error("Error in /api/letter:", error);
    res.status(500).json({ error: error.message || "Failed to generate healing letter." });
  }
});

// ==========================================
// --- FIRESTORE PERSISTENT DB ENDPOINTS ---
// ==========================================

// 1. Wishes (익명 소망 칠판)
// GET /api/wishes - 전체 목록 가져오기 (비어있을 시 Seed 데이터 생성)
app.get("/api/wishes", async (req, res) => {
  try {
    if (!db) {
      return res.json([]);
    }
    const wishesCol = collection(db, "wishes");
    const q = query(wishesCol, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    let wishesList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Seed initial wishes if database is empty
    if (wishesList.length === 0) {
      const initialWishes = [
        {
          content: "신규 교사인데 매일 밤마다 부모님 민원 카톡이 오는 환청이 들려요... 하지만 오늘 아침 꼬맹이가 내민 구겨진 비타민 한 알에 다시 힘을 내봅니다. 우리 모두 힘내요.",
          createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          likes: 24
        },
        {
          content: "모든 행정 업무의 끝판왕인 학교폭력 책임교사를 맡았어요. 제발 부장 선생님, 다음 해에는 잡무 분배가 공정하게 이루어졌으면 좋겠습니다! 기안 지옥 탈출하고파요.",
          createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
          likes: 18
        },
        {
          content: "선생님은 아이들을 변화시키는 영웅이 아니라, 성장을 돕는 친절한 관찰자일 뿐입니다. 우리 어깨의 무거운 책임감을 한 내려놓고 내 호흡부터 가다듬어요. 교직보다 당신이 귀합니다.",
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          likes: 42
        }
      ];

      for (const wish of initialWishes) {
        const docRef = await addDoc(wishesCol, wish);
        wishesList.push({ id: docRef.id, ...wish });
      }
      
      // Sort newly created list by createdAt desc
      wishesList.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    res.json(wishesList);
  } catch (error: any) {
    console.error("Error fetching wishes:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/wishes - 신규 소망 등록
app.post("/api/wishes", async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: "Content is required" });
    }

    if (!db) {
      return res.status(503).json({ error: "Database not ready" });
    }

    const wishesCol = collection(db, "wishes");
    const newWish = {
      content: content.trim(),
      createdAt: new Date().toISOString(),
      likes: 0
    };

    const docRef = await addDoc(wishesCol, newWish);
    res.json({ id: docRef.id, ...newWish });
  } catch (error: any) {
    console.error("Error creating wish:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/wishes/:id/like - 소망 좋아요 공감 클릭
app.post("/api/wishes/:id/like", async (req, res) => {
  try {
    const { id } = req.params;
    if (!db) {
      return res.status(503).json({ error: "Database not ready" });
    }

    const wishDocRef = doc(db, "wishes", id);
    const wishDoc = await getDoc(wishDocRef);

    if (!wishDoc.exists()) {
      return res.status(404).json({ error: "Wish not found" });
    }

    const currentLikes = wishDoc.data().likes || 0;
    await updateDoc(wishDocRef, {
      likes: currentLikes + 1
    });

    res.json({ success: true, likes: currentLikes + 1 });
  } catch (error: any) {
    console.error("Error liking wish:", error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/wishes/:id - 소망 삭제
app.delete("/api/wishes/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!db) {
      return res.status(503).json({ error: "Database not ready" });
    }

    const wishDocRef = doc(db, "wishes", id);
    await deleteDoc(wishDocRef);
    res.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting wish:", error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Healing Letters (위로의 편지 서랍)
// GET /api/letters - 해당 유저가 저장한 위로 편지 목록 가져오기
app.get("/api/letters", async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    if (!db) {
      return res.json([]);
    }

    const lettersCol = collection(db, "letters");
    const q = query(lettersCol, where("userId", "==", userId));
    const snapshot = await getDocs(q);
    const lettersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Sort by createdAt desc
    lettersList.sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    res.json(lettersList);
  } catch (error: any) {
    console.error("Error fetching letters:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/letters - 편지 보관함 저장
app.post("/api/letters", async (req, res) => {
  try {
    const { userId, title, letter, prescription, worry, date } = req.body;
    if (!userId || !title || !letter) {
      return res.status(400).json({ error: "userId, title, and letter are required" });
    }

    if (!db) {
      return res.status(503).json({ error: "Database not ready" });
    }

    const lettersCol = collection(db, "letters");
    const newLetter = {
      userId,
      title,
      letter,
      prescription: prescription || [],
      worry: worry || "",
      date: date || new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" }),
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(lettersCol, newLetter);
    res.json({ id: docRef.id, ...newLetter });
  } catch (error: any) {
    console.error("Error saving letter:", error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/letters/:id - 편지 삭제
app.delete("/api/letters/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!db) {
      return res.status(503).json({ error: "Database not ready" });
    }

    const letterDocRef = doc(db, "letters", id);
    await deleteDoc(letterDocRef);
    res.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting letter:", error);
    res.status(500).json({ error: error.message });
  }
});

// 3. Counseling Chats (상담 기록 보관)
// GET /api/chats - 유저의 상담 대화기록 불러오기
app.get("/api/chats", async (req, res) => {
  try {
    const { userId, category } = req.query;
    if (!userId || !category) {
      return res.status(400).json({ error: "userId and category are required" });
    }

    if (!db) {
      return res.json({ messages: null });
    }

    const chatDocRef = doc(db, "chats_history", `${userId}_${category}`);
    const chatDoc = await getDoc(chatDocRef);

    if (chatDoc.exists()) {
      res.json(chatDoc.data());
    } else {
      res.json({ messages: null });
    }
  } catch (error: any) {
    console.error("Error fetching chat logs:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/chats/save - 상담 대화기록 실시간 백업/저장
app.post("/api/chats/save", async (req, res) => {
  try {
    const { userId, category, messages } = req.body;
    if (!userId || !category || !messages) {
      return res.status(400).json({ error: "userId, category, and messages are required" });
    }

    if (!db) {
      return res.status(503).json({ error: "Database not ready" });
    }

    const chatDocRef = doc(db, "chats_history", `${userId}_${category}`);
    await setDoc(chatDocRef, {
      userId,
      category,
      messages,
      updatedAt: new Date().toISOString()
    });

    res.json({ success: true });
  } catch (error: any) {
    console.error("Error saving chat logs:", error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/chats - 상담기록 삭제
app.delete("/api/chats", async (req, res) => {
  try {
    const { userId, category } = req.query;
    if (!userId || !category) {
      return res.status(400).json({ error: "userId and category are required" });
    }

    if (!db) {
      return res.status(503).json({ error: "Database not ready" });
    }

    const chatDocRef = doc(db, "chats_history", `${userId}_${category}`);
    await deleteDoc(chatDocRef);
    res.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting chat logs:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/analysis - 상담 데이터를 취합하여 스트레스 분석 및 맞춤 피드백 보고서 생성
app.get("/api/analysis", async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    if (!db) {
      return res.status(503).json({ error: "Database not ready" });
    }

    const categoriesList = ["complaints", "students", "admin", "burnout"];
    const analysisResults: any[] = [];
    
    for (const cat of categoriesList) {
      const chatDocRef = doc(db, "chats_history", `${userId}_${cat}`);
      const chatDoc = await getDoc(chatDocRef);
      if (chatDoc.exists()) {
        analysisResults.push({ category: cat, ...chatDoc.data() });
      }
    }

    let allUserTexts = "";
    let totalMessagesAnalyzed = 0;
    const categoryMsgCounts: Record<string, number> = {
      complaints: 0,
      students: 0,
      admin: 0,
      burnout: 0
    };

    analysisResults.forEach(r => {
      if (r.messages && Array.isArray(r.messages)) {
        const userMsgs = r.messages.filter((m: any) => m.role === "user");
        categoryMsgCounts[r.category] = userMsgs.length;
        totalMessagesAnalyzed += userMsgs.length;
        userMsgs.forEach((m: any) => {
          allUserTexts += `[분야: ${r.category}] ${m.content}\n`;
        });
      }
    });

    const prompt = `당신은 대한민국 현직 교사들의 실제 상담 대화 기록을 기반으로 스트레스 발화 요인과 번아웃 피로 수준을 의학적, 심리학적 관점에서 정교하게 진단하는 '교직 전문 정신건강 임상 심리 분석가'입니다.
    
    [선생님의 실제 상담 대화 원본]
    ${allUserTexts || "(대화 기록이 아직 존재하지 않습니다. 이 경우에는 '신규 가입' 혹은 '대화 시작 전' 상태이므로, 교사들이 겪는 보편적인 스트레스 요인 설명과 본 진단 메뉴를 적극 활용하는 따뜻한 권장 안내서를 지어주세요.)"}

    [각 분야별 누적 상담 횟수]
    - 학부모 민원 갈등: ${categoryMsgCounts.complaints}회
    - 학생 지도 및 관계: ${categoryMsgCounts.students}회
    - 행정 잡무 폭탄: ${categoryMsgCounts.admin}회
    - 정서적 소진 및 우울: ${categoryMsgCounts.burnout}회

    위 데이터와 대화 원본에 스며든 감정 단어(불안, 억울, 무기력, 자괴감 등), 구체적 상황(밤늦은 연락, 폭언, 지도 불응, 공문 기안 등)을 종합 평가하여, 정량적인 피로 점수와 정성적인 '마음 치유 보고서'를 완벽한 JSON 형식으로 출력하십시오.

    작성 가이드라인:
    1. scores: 각 분야별 피로도를 0~100 사이의 숫자로 지표화하세요. (대화가 없는 분야도 일반적인 교사의 직무 피로 수준인 15~25점으로 설정하거나, 전체 대화가 아예 없는 경우 고루 20점 내외로 생성하세요.)
    2. primaryStress: 가장 점수가 높거나 심각한 분야의 카테고리 Key ('complaints', 'students', 'admin', 'burnout' 중 선택)
    3. primaryStressLabel: 해당 분야의 한국어 명칭
    4. summary: 이 선생님의 현재 심리 정서 상태와 무의식적인 스트레스 패턴을 깊고 정중하게 요약한 3~4줄 문장
    5. triggers: 대화에서 찾아낸 구체적인 스트레스 트리거 상황들 3~4가지 목록 (예: '학부모로부터 날아오는 오후 8시 이후의 메신저', '지시 사항을 고의로 무시하고 비웃는 듯한 특정 학생의 반응' 등)
    6. personalizedAdvice: 이 선생님만을 위한 일상 속의 구체적이고 현실적인 정서 방어 팁 및 마음 보살핌 수칙 3~4가지 목록
    7. detailedReport: 한 편의 고급 심리 임상 진단서처럼, 선생님의 노고에 대한 깊은 사색과 든든한 연대의 온기가 담긴 '마음 분석 소견 전문' (Markdown 서식 활용 가능, 문단을 분명히 구분하고 격려와 수고에 대한 진심 어린 찬사를 최소 500자 이상 담아 작성)`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scores: {
              type: Type.OBJECT,
              properties: {
                complaints: { type: Type.INTEGER, description: "학부모 민원 갈등 피로도 점수 (0-100)" },
                students: { type: Type.INTEGER, description: "학생 지도 및 관계 피로도 점수 (0-100)" },
                admin: { type: Type.INTEGER, description: "행정 업무 잡무 피로도 점수 (0-100)" },
                burnout: { type: Type.INTEGER, description: "정서적 소진 및 우울 피로도 점수 (0-100)" }
              },
              required: ["complaints", "students", "admin", "burnout"]
            },
            primaryStress: { type: Type.STRING, description: "가장 심각한 스트레스 카테고리 Key (complaints, students, admin, burnout 중 하나)" },
            primaryStressLabel: { type: Type.STRING, description: "가장 심각한 스트레스 카테고리의 한글 명칭" },
            summary: { type: Type.STRING, description: "선생님 심리 상태 전체 분석 요약문 (3-4줄)" },
            triggers: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "추출된 개인 맞춤형 스트레스 발화 트리거 3-4가지"
            },
            personalizedAdvice: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "이 선생님만을 위한 구체적 행동 방침 및 극복 솔루션 3-4가지"
            },
            detailedReport: { type: Type.STRING, description: "Markdown 서식의 종합 심층 진단 소견 전문 (500자 이상)" }
          },
          required: ["scores", "primaryStress", "primaryStressLabel", "summary", "triggers", "personalizedAdvice", "detailedReport"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No response from analysis model.");
    }

    const report = JSON.parse(response.text.trim());
    res.json({
      ...report,
      totalMessages: totalMessagesAnalyzed,
      analyzedAt: new Date().toISOString(),
      records: analysisResults.map(r => ({
        category: r.category,
        updatedAt: r.updatedAt || new Date().toISOString(),
        messageCount: r.messages ? r.messages.filter((m: any) => m.role === "user").length : 0
      }))
    });
  } catch (error: any) {
    console.error("Error in /api/analysis:", error);
    res.status(500).json({ error: error.message || "스트레스 데이터 분석에 실패했습니다." });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Integrate Vite in development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Teacher Comfort Center running on http://localhost:${PORT}`);
  });
}

startServer();
