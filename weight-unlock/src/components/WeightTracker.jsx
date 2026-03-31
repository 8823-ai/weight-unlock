import { useState, useEffect, useRef } from "react";

const MILESTONES = [
  { weight: 100, label: "100kg突破", icon: "🎖️", reward: "レアメダル×1", color: "#f59e0b" },
  { weight: 95, label: "95kg達成", icon: "⭐", reward: "スター×3", color: "#3b82f6" },
  { weight: 90, label: "90kg達成", icon: "💎", reward: "ダイヤ×5", color: "#8b5cf6" },
  { weight: 85, label: "85kg達成", icon: "👑", reward: "クラウン×1", color: "#ec4899" },
  { weight: 80, label: "80kg達成", icon: "🏆", reward: "トロフィー×1", color: "#10b981" },
  { weight: 75, label: "75kg達成", icon: "🌟", reward: "スペシャル×1", color: "#f97316" },
  { weight: 72, label: "標準BMI達成！", icon: "🎉", reward: "レジェンダリー×1", color: "#ef4444" },
];

const STREAK_REWARDS = [
  { days: 3, icon: "🎁", label: "3日連続", reward: "AP回復×1" },
  { days: 7, icon: "💫", label: "7日連続", reward: "ガチャチケ×1" },
  { days: 14, icon: "✨", label: "14日連続", reward: "ガチャチケ×3" },
  { days: 30, icon: "🌈", label: "30日連続", reward: "スペシャルチケ×1" },
];

function Particle({ x, y, color }) {
  return (
    <div style={{
      position: "fixed", left: x, top: y, width: 8, height: 8,
      borderRadius: "50%", background: color, pointerEvents: "none",
      animation: "particle 1s ease-out forwards", zIndex: 9999,
    }} />
  );
}

function RewardPopup({ reward, onClose }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 1000, animation: "fadeIn 0.3s ease",
    }} onClick={onClose}>
      <div style={{
        background: "linear-gradient(135deg, #fef3c7, #fff)",
        border: "3px solid #fbbf24", borderRadius: 24, padding: "40px 60px",
        textAlign: "center", boxShadow: "0 20px 60px rgba(251,191,36,0.4)",
        animation: "popIn 0.4s cubic-bezier(0.175,0.885,0.32,1.275)",
        maxWidth: 340,
      }}>
        <div style={{ fontSize: 64, marginBottom: 8, animation: "spin 0.6s ease" }}>
          {reward.icon}
        </div>
        <div style={{
          fontFamily: "'M PLUS Rounded 1c', sans-serif",
          fontSize: 22, fontWeight: 900, color: "#92400e", marginBottom: 4,
        }}>
          {reward.label}
        </div>
        <div style={{
          fontSize: 14, color: "#78716c", marginBottom: 16,
        }}>
          報酬を獲得しました！
        </div>
        <div style={{
          background: "linear-gradient(135deg, #fbbf24, #f59e0b)",
          borderRadius: 12, padding: "10px 20px",
          color: "#fff", fontWeight: 800, fontSize: 18,
          boxShadow: "0 4px 12px rgba(245,158,11,0.4)",
        }}>
          {reward.reward}
        </div>
        <div style={{ marginTop: 16, fontSize: 12, color: "#a8a29e" }}>
          タップして閉じる
        </div>
      </div>
    </div>
  );
}

export default function WeightTracker() {
  const [entries, setEntries] = useState([]);
  const [inputWeight, setInputWeight] = useState("");
  const [streak, setStreak] = useState(0);
  const [particles, setParticles] = useState([]);
  const [popup, setPopup] = useState(null);
  const [todayLogged, setTodayLogged] = useState(false);
  const [unlockedMilestones, setUnlockedMilestones] = useState([]);
  const [tab, setTab] = useState("home");
  const canvasRef = useRef(null);

  const START_WEIGHT = 105;
  const GOAL_WEIGHT = 72;
  const DAILY_CALORIE_GOAL = 2200;

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (tab === "graph" && entries.length > 0) drawGraph();
  }, [tab, entries]);

  async function loadData() {
    try {
      const r = await window.storage.get("weight_entries");
      if (r) {
        const data = JSON.parse(r.value);
        setEntries(data.entries || []);
        setStreak(data.streak || 0);
        setUnlockedMilestones(data.unlockedMilestones || []);
        const today = new Date().toDateString();
        const lastEntry = (data.entries || []).at(-1);
        if (lastEntry && new Date(lastEntry.date).toDateString() === today) {
          setTodayLogged(true);
        }
      }
    } catch (e) {}
  }

  async function saveData(newEntries, newStreak, newMilestones) {
    try {
      await window.storage.set("weight_entries", JSON.stringify({
        entries: newEntries,
        streak: newStreak,
        unlockedMilestones: newMilestones,
      }));
    } catch (e) {}
  }

  function spawnParticles() {
    const colors = ["#fbbf24", "#f472b6", "#60a5fa", "#34d399", "#a78bfa"];
    const newP = Array.from({ length: 20 }, (_, i) => ({
      id: Date.now() + i,
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight * 0.5,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    setParticles(newP);
    setTimeout(() => setParticles([]), 1200);
  }

  function calcStreak(entries) {
    if (entries.length === 0) return 0;
    let s = 1;
    for (let i = entries.length - 1; i > 0; i--) {
      const d1 = new Date(entries[i].date);
      const d2 = new Date(entries[i - 1].date);
      const diff = (d1 - d2) / (1000 * 60 * 60 * 24);
      if (diff === 1) s++;
      else break;
    }
    return s;
  }

  async function handleLog() {
    const w = parseFloat(inputWeight);
    if (isNaN(w) || w < 30 || w > 300) return;

    const today = new Date();
    const todayStr = today.toDateString();

    const filtered = entries.filter(e => new Date(e.date).toDateString() !== todayStr);
    const newEntries = [...filtered, { date: today.toISOString(), weight: w }]
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    const newStreak = calcStreak(newEntries);

    // Check milestones
    const newUnlocked = [...unlockedMilestones];
    let rewardToShow = null;

    for (const m of MILESTONES) {
      if (w <= m.weight && !newUnlocked.includes(m.weight)) {
        newUnlocked.push(m.weight);
        rewardToShow = m;
      }
    }

    // Check streak rewards
    for (const sr of STREAK_REWARDS) {
      const key = `streak_${sr.days}`;
      if (newStreak >= sr.days && !newUnlocked.includes(key)) {
        newUnlocked.push(key);
        if (!rewardToShow) rewardToShow = { ...sr, label: sr.label + "達成！" };
      }
    }

    setEntries(newEntries);
    setStreak(newStreak);
    setUnlockedMilestones(newUnlocked);
    setTodayLogged(true);
    setInputWeight("");
    await saveData(newEntries, newStreak, newUnlocked);
    spawnParticles();

    if (rewardToShow) {
      setTimeout(() => setPopup(rewardToShow), 600);
    }
  }

  function drawGraph() {
    const canvas = canvasRef.current;
    if (!canvas || entries.length === 0) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const recent = entries.slice(-30);
    const weights = recent.map(e => e.weight);
    const minW = Math.min(...weights, GOAL_WEIGHT) - 2;
    const maxW = Math.max(...weights, START_WEIGHT) + 2;

    const pad = { top: 20, right: 20, bottom: 40, left: 40 };
    const gW = W - pad.left - pad.right;
    const gH = H - pad.top - pad.bottom;

    const toX = (i) => pad.left + (i / (recent.length - 1 || 1)) * gW;
    const toY = (w) => pad.top + (1 - (w - minW) / (maxW - minW)) * gH;

    // Grid
    ctx.strokeStyle = "rgba(219,234,254,0.8)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (i / 4) * gH;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
      const label = (maxW - (i / 4) * (maxW - minW)).toFixed(1);
      ctx.fillStyle = "#93c5fd"; ctx.font = "10px sans-serif";
      ctx.fillText(label, 2, y + 4);
    }

    // Goal line
    if (GOAL_WEIGHT >= minW && GOAL_WEIGHT <= maxW) {
      const gy = toY(GOAL_WEIGHT);
      ctx.strokeStyle = "#34d399"; ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(pad.left, gy); ctx.lineTo(W - pad.right, gy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#34d399"; ctx.font = "bold 10px sans-serif";
      ctx.fillText("目標", W - pad.right - 28, gy - 4);
    }

    if (recent.length < 2) {
      // Single point
      ctx.fillStyle = "#3b82f6";
      ctx.beginPath();
      ctx.arc(toX(0), toY(weights[0]), 6, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Gradient fill
    const grad = ctx.createLinearGradient(0, pad.top, 0, H - pad.bottom);
    grad.addColorStop(0, "rgba(59,130,246,0.3)");
    grad.addColorStop(1, "rgba(59,130,246,0)");
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(weights[0]));
    for (let i = 1; i < recent.length; i++) ctx.lineTo(toX(i), toY(weights[i]));
    ctx.lineTo(toX(recent.length - 1), H - pad.bottom);
    ctx.lineTo(toX(0), H - pad.bottom);
    ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();

    // Line
    ctx.beginPath();
    ctx.strokeStyle = "#3b82f6"; ctx.lineWidth = 2.5;
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.moveTo(toX(0), toY(weights[0]));
    for (let i = 1; i < recent.length; i++) ctx.lineTo(toX(i), toY(weights[i]));
    ctx.stroke();

    // Points
    recent.forEach((e, i) => {
      ctx.beginPath();
      ctx.arc(toX(i), toY(e.weight), 4, 0, Math.PI * 2);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.strokeStyle = "#3b82f6"; ctx.lineWidth = 2; ctx.stroke();
    });

    // X labels
    ctx.fillStyle = "#93c5fd"; ctx.font = "9px sans-serif";
    const step = Math.ceil(recent.length / 6);
    recent.forEach((e, i) => {
      if (i % step === 0 || i === recent.length - 1) {
        const d = new Date(e.date);
        const label = `${d.getMonth() + 1}/${d.getDate()}`;
        ctx.fillText(label, toX(i) - 10, H - pad.bottom + 14);
      }
    });
  }

  const currentWeight = entries.length > 0 ? entries.at(-1).weight : START_WEIGHT;
  const lost = START_WEIGHT - currentWeight;
  const progress = Math.max(0, Math.min(100, (lost / (START_WEIGHT - GOAL_WEIGHT)) * 100));
  const nextMilestone = MILESTONES.find(m => currentWeight > m.weight);

  const today = new Date().toDateString();
  const loginDays = [...new Set(entries.map(e => new Date(e.date).toDateString()))].length;

  // Bonus calendar (last 7 days)
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ds = d.toDateString();
    const logged = entries.some(e => new Date(e.date).toDateString() === ds);
    return { date: d, logged, isToday: ds === today };
  });

  return (
    <div style={{
      fontFamily: "'M PLUS Rounded 1c', 'Hiragino Maru Gothic Pro', sans-serif",
      background: "linear-gradient(160deg, #eff6ff 0%, #fdf2f8 50%, #f0fdf4 100%)",
      minHeight: "100vh", padding: "0 0 80px 0", maxWidth: 420, margin: "0 auto",
      position: "relative", overflow: "hidden",
    }}>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@400;700;900&display=swap');
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
        @keyframes popIn { from { transform:scale(0.5); opacity:0 } to { transform:scale(1); opacity:1 } }
        @keyframes spin { from { transform:rotate(-20deg) scale(0.8) } to { transform:rotate(0deg) scale(1) } }
        @keyframes particle { 0%{transform:translateY(0) scale(1);opacity:1} 100%{transform:translateY(-100px) scale(0);opacity:0} }
        @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.05)} }
        @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        @keyframes slideUp { from{transform:translateY(20px);opacity:0} to{transform:translateY(0);opacity:1} }
        .tab-btn { border:none; cursor:pointer; transition:all 0.2s; }
        .tab-btn:active { transform:scale(0.95); }
        .log-btn { border:none; cursor:pointer; transition:all 0.2s; }
        .log-btn:hover { transform:translateY(-2px); filter:brightness(1.05); }
        .log-btn:active { transform:scale(0.95); }
      `}</style>

      {/* Particles */}
      {particles.map(p => <Particle key={p.id} {...p} />)}

      {/* Reward Popup */}
      {popup && <RewardPopup reward={popup} onClose={() => setPopup(null)} />}

      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
        padding: "20px 20px 16px",
        boxShadow: "0 4px 20px rgba(59,130,246,0.3)",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: 700, letterSpacing: 2 }}>
              WEIGHT TRACKER
            </div>
            <div style={{ color: "#fff", fontSize: 22, fontWeight: 900 }}>
              体重ログ ✨
            </div>
          </div>
          <div style={{
            background: "rgba(255,255,255,0.2)", borderRadius: 16,
            padding: "8px 16px", textAlign: "center",
          }}>
            <div style={{ color: "rgba(255,255,255,0.8)", fontSize: 10, fontWeight: 700 }}>STREAK</div>
            <div style={{ color: "#fbbf24", fontSize: 26, fontWeight: 900, lineHeight: 1 }}>
              {streak}
            </div>
            <div style={{ color: "rgba(255,255,255,0.8)", fontSize: 10 }}>日連続</div>
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div style={{
        display: "flex", background: "#fff",
        boxShadow: "0 2px 8px rgba(0,0,0,0.08)", marginBottom: 0,
      }}>
        {[
          { id: "home", label: "ホーム", icon: "🏠" },
          { id: "bonus", label: "ログボ", icon: "🎁" },
          { id: "graph", label: "グラフ", icon: "📈" },
          { id: "mile", label: "実績", icon: "🏆" },
        ].map(t => (
          <button key={t.id} className="tab-btn" onClick={() => { setTab(t.id); if (t.id === "graph") setTimeout(drawGraph, 100); }}
            style={{
              flex: 1, padding: "10px 4px",
              background: tab === t.id ? "linear-gradient(135deg, #eff6ff, #fdf2f8)" : "transparent",
              color: tab === t.id ? "#3b82f6" : "#9ca3af",
              fontSize: 11, fontWeight: tab === t.id ? 900 : 600,
              borderBottom: tab === t.id ? "2px solid #3b82f6" : "2px solid transparent",
            }}>
            <div style={{ fontSize: 18 }}>{t.icon}</div>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ padding: "16px 16px 0" }}>

        {/* HOME TAB */}
        {tab === "home" && (
          <div style={{ animation: "slideUp 0.3s ease" }}>

            {/* Current weight card */}
            <div style={{
              background: "#fff", borderRadius: 20, padding: 20,
              boxShadow: "0 4px 20px rgba(59,130,246,0.1)",
              marginBottom: 16, border: "2px solid #eff6ff",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <div>
                  <div style={{ color: "#93c5fd", fontSize: 11, fontWeight: 700, marginBottom: 4 }}>
                    現在の体重
                  </div>
                  <div style={{ fontSize: 48, fontWeight: 900, color: "#1e40af", lineHeight: 1 }}>
                    {currentWeight}<span style={{ fontSize: 18 }}>kg</span>
                  </div>
                  <div style={{ color: "#6b7280", fontSize: 12, marginTop: 4 }}>
                    開始時より <span style={{ color: "#10b981", fontWeight: 900 }}>-{lost.toFixed(1)}kg</span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: "#93c5fd", fontSize: 11, fontWeight: 700 }}>目標まで</div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: "#8b5cf6" }}>
                    {Math.max(0, currentWeight - GOAL_WEIGHT).toFixed(1)}<span style={{ fontSize: 14 }}>kg</span>
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ marginTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 11, color: "#93c5fd", fontWeight: 700 }}>
                  <span>{START_WEIGHT}kg</span>
                  <span style={{ color: "#3b82f6" }}>{progress.toFixed(1)}%達成</span>
                  <span>{GOAL_WEIGHT}kg</span>
                </div>
                <div style={{ background: "#eff6ff", borderRadius: 99, height: 12, overflow: "hidden" }}>
                  <div style={{
                    height: "100%", width: `${progress}%`,
                    background: "linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899)",
                    borderRadius: 99, transition: "width 1s ease",
                    backgroundSize: "200% 100%",
                    animation: "shimmer 2s linear infinite",
                  }} />
                </div>
              </div>
            </div>

            {/* Next milestone */}
            {nextMilestone && (
              <div style={{
                background: "linear-gradient(135deg, #fef3c7, #fff7ed)",
                borderRadius: 16, padding: "12px 16px",
                border: "2px solid #fbbf24", marginBottom: 16,
                display: "flex", alignItems: "center", gap: 12,
              }}>
                <div style={{ fontSize: 32 }}>{nextMilestone.icon}</div>
                <div>
                  <div style={{ fontSize: 11, color: "#92400e", fontWeight: 700 }}>次のマイルストーン</div>
                  <div style={{ fontSize: 15, fontWeight: 900, color: "#78350f" }}>
                    {nextMilestone.label}（{nextMilestone.weight}kg）
                  </div>
                  <div style={{ fontSize: 11, color: "#b45309" }}>
                    あと {(currentWeight - nextMilestone.weight).toFixed(1)}kg → {nextMilestone.reward}
                  </div>
                </div>
              </div>
            )}

            {/* Log input */}
            <div style={{
              background: "#fff", borderRadius: 20, padding: 20,
              boxShadow: "0 4px 20px rgba(59,130,246,0.1)",
              border: todayLogged ? "2px solid #34d399" : "2px solid #eff6ff",
            }}>
              <div style={{ fontSize: 14, fontWeight: 900, color: "#1e40af", marginBottom: 12 }}>
                {todayLogged ? "✅ 本日のログ完了！" : "📝 今日の体重を記録"}
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <input
                  type="number" step="0.1" min="30" max="300"
                  value={inputWeight}
                  onChange={e => setInputWeight(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleLog()}
                  placeholder="例: 103.5"
                  style={{
                    flex: 1, padding: "12px 16px", border: "2px solid #eff6ff",
                    borderRadius: 12, fontSize: 18, fontWeight: 700,
                    color: "#1e40af", outline: "none", fontFamily: "inherit",
                  }}
                />
                <button className="log-btn" onClick={handleLog}
                  style={{
                    padding: "12px 20px", borderRadius: 12,
                    background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                    color: "#fff", fontSize: 16, fontWeight: 900,
                    boxShadow: "0 4px 12px rgba(59,130,246,0.4)",
                  }}>
                  記録 ✨
                </button>
              </div>
              <div style={{ fontSize: 11, color: "#93c5fd", marginTop: 8, textAlign: "center" }}>
                目標カロリー: {DAILY_CALORIE_GOAL}kcal/日 ｜ 連続記録中: {streak}日
              </div>
            </div>
          </div>
        )}

        {/* BONUS TAB */}
        {tab === "bonus" && (
          <div style={{ animation: "slideUp 0.3s ease" }}>
            <div style={{
              background: "#fff", borderRadius: 20, padding: 20,
              boxShadow: "0 4px 20px rgba(59,130,246,0.1)",
              marginBottom: 16, border: "2px solid #eff6ff",
            }}>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#1e40af", marginBottom: 4 }}>
                📅 ログインカレンダー
              </div>
              <div style={{ fontSize: 11, color: "#93c5fd", marginBottom: 16 }}>直近7日間の記録</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
                {last7.map((d, i) => (
                  <div key={i} style={{
                    textAlign: "center", padding: "8px 4px", borderRadius: 12,
                    background: d.logged ? "linear-gradient(135deg, #3b82f6, #8b5cf6)" : d.isToday ? "#eff6ff" : "#f9fafb",
                    border: d.isToday ? "2px solid #3b82f6" : "2px solid transparent",
                    animation: d.logged ? "pulse 2s infinite" : "none",
                  }}>
                    <div style={{ fontSize: 9, color: d.logged ? "rgba(255,255,255,0.8)" : "#9ca3af", fontWeight: 700 }}>
                      {["日","月","火","水","木","金","土"][d.date.getDay()]}
                    </div>
                    <div style={{ fontSize: 13, color: d.logged ? "#fbbf24" : d.isToday ? "#3b82f6" : "#d1d5db", fontWeight: 900 }}>
                      {d.logged ? "★" : d.isToday ? "●" : "○"}
                    </div>
                    <div style={{ fontSize: 9, color: d.logged ? "rgba(255,255,255,0.7)" : "#9ca3af" }}>
                      {d.date.getDate()}日
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 12, textAlign: "center", fontSize: 12, color: "#6b7280" }}>
                総記録日数: <span style={{ fontWeight: 900, color: "#3b82f6" }}>{loginDays}日</span>
              </div>
            </div>

            <div style={{ fontSize: 14, fontWeight: 900, color: "#1e40af", marginBottom: 10 }}>
              🎁 ストリーク報酬
            </div>
            {STREAK_REWARDS.map(sr => {
              const unlocked = unlockedMilestones.includes(`streak_${sr.days}`);
              const reached = streak >= sr.days;
              return (
                <div key={sr.days} style={{
                  background: unlocked ? "linear-gradient(135deg, #f0fdf4, #fff)" : reached ? "linear-gradient(135deg, #eff6ff, #fff)" : "#fff",
                  borderRadius: 16, padding: "14px 16px", marginBottom: 10,
                  border: `2px solid ${unlocked ? "#34d399" : reached ? "#3b82f6" : "#f3f4f6"}`,
                  display: "flex", alignItems: "center", gap: 14,
                  opacity: (!reached && !unlocked) ? 0.6 : 1,
                }}>
                  <div style={{ fontSize: 28 }}>{sr.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900, color: "#1e40af", fontSize: 14 }}>{sr.label}達成</div>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>{sr.reward}</div>
                  </div>
                  <div style={{
                    padding: "4px 12px", borderRadius: 99, fontSize: 11, fontWeight: 900,
                    background: unlocked ? "#34d399" : reached ? "#3b82f6" : "#e5e7eb",
                    color: (unlocked || reached) ? "#fff" : "#9ca3af",
                  }}>
                    {unlocked ? "受取済" : reached ? "達成！" : `${streak}/${sr.days}日`}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* GRAPH TAB */}
        {tab === "graph" && (
          <div style={{ animation: "slideUp 0.3s ease" }}>
            <div style={{
              background: "#fff", borderRadius: 20, padding: 20,
              boxShadow: "0 4px 20px rgba(59,130,246,0.1)",
              border: "2px solid #eff6ff", marginBottom: 16,
            }}>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#1e40af", marginBottom: 4 }}>
                📈 体重推移グラフ
              </div>
              <div style={{ fontSize: 11, color: "#93c5fd", marginBottom: 12 }}>直近30日</div>
              {entries.length === 0 ? (
                <div style={{ textAlign: "center", padding: 40, color: "#93c5fd" }}>
                  まだデータがありません<br />体重を記録してね ✨
                </div>
              ) : (
                <canvas ref={canvasRef} width={360} height={200}
                  style={{ width: "100%", height: "auto" }}
                  onLoad={drawGraph} />
              )}
            </div>

            {entries.length > 0 && (
              <div style={{
                background: "#fff", borderRadius: 20, padding: 20,
                boxShadow: "0 4px 20px rgba(59,130,246,0.1)",
                border: "2px solid #eff6ff",
              }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: "#1e40af", marginBottom: 12 }}>
                  📊 統計
                </div>
                {[
                  { label: "記録開始時", value: `${START_WEIGHT}kg` },
                  { label: "現在", value: `${currentWeight}kg` },
                  { label: "減量合計", value: `-${lost.toFixed(1)}kg`, color: "#10b981" },
                  { label: "目標まで", value: `${Math.max(0, currentWeight - GOAL_WEIGHT).toFixed(1)}kg`, color: "#8b5cf6" },
                  { label: "月平均ペース（推定）", value: "−2kg/月", color: "#3b82f6" },
                  { label: "目標達成予想", value: `約${Math.ceil(Math.max(0, currentWeight - GOAL_WEIGHT) / 2)}ヶ月後` },
                ].map((s, i) => (
                  <div key={i} style={{
                    display: "flex", justifyContent: "space-between",
                    padding: "8px 0", borderBottom: "1px solid #f3f4f6",
                  }}>
                    <span style={{ color: "#6b7280", fontSize: 13 }}>{s.label}</span>
                    <span style={{ fontWeight: 900, color: s.color || "#1e40af", fontSize: 13 }}>{s.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MILESTONE TAB */}
        {tab === "mile" && (
          <div style={{ animation: "slideUp 0.3s ease" }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: "#1e40af", marginBottom: 10 }}>
              🏆 マイルストーン一覧
            </div>
            {MILESTONES.map(m => {
              const unlocked = unlockedMilestones.includes(m.weight);
              const reached = currentWeight <= m.weight;
              return (
                <div key={m.weight} style={{
                  background: unlocked ? `linear-gradient(135deg, ${m.color}22, #fff)` : "#fff",
                  borderRadius: 16, padding: "16px", marginBottom: 10,
                  border: `2px solid ${unlocked ? m.color : "#f3f4f6"}`,
                  display: "flex", alignItems: "center", gap: 14,
                  opacity: (!reached && !unlocked) ? 0.5 : 1,
                  transform: unlocked ? "none" : "scale(0.98)",
                  transition: "all 0.3s",
                }}>
                  <div style={{
                    fontSize: 32, filter: unlocked ? "none" : reached ? "none" : "grayscale(1)",
                    animation: unlocked ? "pulse 2s infinite" : "none",
                  }}>
                    {unlocked ? m.icon : reached ? m.icon : "🔒"}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900, color: "#1e40af", fontSize: 15 }}>{m.label}</div>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>{m.weight}kg以下を達成</div>
                    <div style={{ fontSize: 11, color: m.color, fontWeight: 700 }}>報酬: {m.reward}</div>
                  </div>
                  <div style={{
                    padding: "6px 14px", borderRadius: 99, fontSize: 12, fontWeight: 900,
                    background: unlocked ? m.color : reached ? "#eff6ff" : "#f3f4f6",
                    color: unlocked ? "#fff" : reached ? m.color : "#9ca3af",
                  }}>
                    {unlocked ? "受取済✓" : reached ? "達成！" : `${(currentWeight - m.weight).toFixed(1)}kg先`}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
