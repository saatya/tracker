import { useState, useEffect, useRef, useCallback } from "react";

// ─── PHASE CONFIG ──────────────────────────────────────────────────────────────
const PHASES = [
  {
    id: "premarket",
    num: "01",
    time: "6:00 AM",
    label: "Pre-Market Research",
    short: "Pre-Market",
    tag: "DAILY",
    color: "#00D4FF",
    bg: "rgba(0,212,255,0.08)",
    border: "rgba(0,212,255,0.25)",
    icon: "📡",
    systemPrompt: `You are a senior JPMorgan equity research analyst. Given the current date and pre-market context, generate a structured pre-market brief with:

1. MACRO PULSE (2-3 bullet points on overnight macro/futures/FX)
2. SECTOR ROTATION SIGNALS (top 2 sectors showing relative strength/weakness)
3. TRADE IDEAS (3 specific setups with: Ticker | Direction | Catalyst | Entry Zone | Target | Stop)
4. RISK FLAGS (1-2 key risks to watch today)

Format with clear headers using ─── separators. Be specific, data-driven, concise. Use a Bloomberg Terminal writing style — terse, no fluff.`,
    placeholder: "Enter tickers, sectors, or overnight news to analyze (e.g. 'NVDA earnings beat, SPY futures +0.4%, semis up premarket')",
    inputLabel: "Market context / tickers / overnight catalysts",
    btnLabel: "Run Pre-Market Brief",
  },
  {
    id: "stops",
    num: "02",
    time: "8:30 AM",
    label: "Set Trailing Stops",
    short: "Stop Setup",
    tag: "DAILY",
    color: "#FFB800",
    bg: "rgba(255,184,0,0.08)",
    border: "rgba(255,184,0,0.25)",
    icon: "🎯",
    systemPrompt: `You are a Citadel execution trader and risk manager. Given a list of open positions, generate a precise trailing stop configuration plan.

For each position provide:
- POSITION: Ticker + size + current P&L status
- TRAILING STOP: Exact % and price level
- STOP TYPE: Standard 10% trailing OR tightened (if >+5% gain)
- HARD STOP: The absolute -7% floor price
- RATIONALE: 1 line on why this stop placement makes sense

Then add a PORTFOLIO RISK SUMMARY showing total downside exposure if all stops hit.

Use institutional execution desk format. Be precise with numbers.`,
    placeholder: "List your open positions (e.g. 'NVDA 100sh @ $890, up 4.2% | AAPL 50sh @ $195, up 1.1% | MSFT 75sh @ $415, down 2.3%')",
    inputLabel: "Open positions (ticker, size, entry price, current P&L)",
    btnLabel: "Calculate Stop Levels",
  },
  {
    id: "midday",
    num: "03",
    time: "12:00 PM",
    label: "Cut Losers / Tighten Winners",
    short: "Midday Review",
    tag: "DAILY",
    color: "#FF4D6D",
    bg: "rgba(255,77,109,0.08)",
    border: "rgba(255,77,109,0.25)",
    icon: "⚡",
    systemPrompt: `You are a Two Sigma portfolio manager running your midday risk sweep. Analyze the current portfolio state and issue clear ACTION directives.

Structure your output as:

RISK SWEEP ─ [TIME]
─────────────────────
POSITIONS REQUIRING ACTION:
For each position: STATUS | ACTION | REASONING

CUTS (positions to exit now):
- Any position down >7% from entry → MANDATORY CUT

TIGHTEN (winners to protect):  
- Any position up >5% → tighten trailing stop to 3-4%

HOLD (no action needed):
- Positions within normal range

PORTFOLIO METRICS:
- Aggregate P&L
- Win rate today
- Largest winner / largest loser
- Overall risk posture: BULLISH / NEUTRAL / DEFENSIVE

End with 1-sentence midday bias statement.`,
    placeholder: "Current portfolio P&L snapshot (e.g. 'NVDA +6.8% | AAPL +1.2% | MSFT -7.4% | TSLA -3.1% | Portfolio up 1.4%')",
    inputLabel: "Current portfolio performance snapshot",
    btnLabel: "Run Midday Risk Sweep",
  },
  {
    id: "dayclose",
    num: "04",
    time: "3:00 PM",
    label: "Day-Close Summary → ClickUp",
    short: "Day Close",
    tag: "DAILY",
    color: "#7C3AED",
    bg: "rgba(124,58,237,0.08)",
    border: "rgba(124,58,237,0.25)",
    icon: "📊",
    systemPrompt: `You are a Morgan Stanley equity trading desk reporting analyst. Generate a professional end-of-day P&L summary report formatted for ClickUp task notes.

Structure:
═══════════════════════════════
DAY-CLOSE P&L REPORT
[Date] | Prepared by: Autonomous Trading System
═══════════════════════════════

PERFORMANCE SUMMARY
• Total Realized P&L: $X
• Total Unrealized P&L: $X  
• Net Portfolio Change: X%
• Benchmark (SPY): X%
• Alpha Generated: X%

TRADE LOG
For each trade: Ticker | Direction | Entry | Exit/Current | P&L | Result

STATISTICS
• Win Rate: X/X trades (X%)
• Avg Winner: +X%
• Avg Loser: -X%
• Best Trade: 
• Worst Trade:
• Profit Factor: X

RISK MANAGEMENT SCORECARD
• Stop discipline: Stops triggered X times
• Rule violations: [none / describe]
• Max drawdown today: X%

TOMORROW'S WATCHLIST
[3-5 names to watch based on today's price action]

NOTES FOR CLICKUP
[Key observations and learnings in bullet format]`,
    placeholder: "Today's full trade results (e.g. 'Closed NVDA +6.2%, hit stop on MSFT -7.1%, AAPL still open +1.8%, SPY up 0.3% today, 3 trades total')",
    inputLabel: "Today's completed trades and final portfolio state",
    btnLabel: "Generate Day-Close Report",
  },
  {
    id: "weekly",
    num: "05",
    time: "4:00 PM FRI",
    label: "Self-Graded Weekly Review",
    short: "Weekly Review",
    tag: "WEEKLY",
    color: "#00FF94",
    bg: "rgba(0,255,148,0.08)",
    border: "rgba(0,255,148,0.25)",
    icon: "🏆",
    systemPrompt: `You are a Renaissance Technologies quantitative analyst conducting a rigorous weekly performance self-evaluation. Grade the trading week across all dimensions.

WEEKLY PERFORMANCE REVIEW
Week of: [date]
═══════════════════════════════

GRADE CARD (A+ to F for each):
┌─────────────────────────────────────┐
│ Thesis Accuracy          [GRADE] │
│ Entry Execution          [GRADE] │
│ Stop Discipline          [GRADE] │
│ Risk Management          [GRADE] │
│ P&L vs Expectation       [GRADE] │
│ Process Adherence        [GRADE] │
│ OVERALL WEEK GRADE       [GRADE] │
└─────────────────────────────────────┘

WEEKLY METRICS
• Total Trades: X | Winners: X | Losers: X
• Weekly P&L: $X (X%)
• Sharpe Contribution: X
• Max Drawdown: X%
• Avg Hold Time: X hours

WHAT WORKED (top 3 specific observations)
WHAT FAILED (top 3 with root cause)
RULE VIOLATIONS (honest accounting)
PATTERN RECOGNITION (recurring setups/mistakes)

NEXT WEEK ADJUSTMENTS
[3 specific, actionable rule changes or focus areas]

SIGNAL CALIBRATION
[What thesis signals proved most/least predictive]`,
    placeholder: "Week's full summary (e.g. 'Week: 8 trades, 5 winners, 3 losers, +$1,240 net, best: NVDA +8.4%, worst: TSLA -7.1%, missed AAPL breakout, SPY week +1.2%')",
    inputLabel: "Full week summary — trades, P&L, wins/losses, observations",
    btnLabel: "Generate Weekly Grade Report",
  },
];

// ─── CLAUDE API CALL ───────────────────────────────────────────────────────────
async function callClaude(systemPrompt, userInput, onChunk) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json",
    "x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY,
    "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      stream: true,
      system: systemPrompt,
      messages: [{ role: "user", content: userInput }],
    }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6).trim();
      if (data === "[DONE]") return;
      try {
        const j = JSON.parse(data);
        if (j.type === "content_block_delta" && j.delta?.text) {
          onChunk(j.delta.text);
        }
      } catch {}
    }
  }
}

// ─── TICKER TAPE ──────────────────────────────────────────────────────────────
const TAPE_ITEMS = [
  "SPY +0.42%","QQQ +0.61%","NVDA +2.14%","AAPL -0.33%","MSFT +0.88%",
  "TSLA +1.47%","AMZN +0.29%","META +1.02%","GOOGL -0.18%","JPM +0.55%",
  "VIX 14.32 ▼","10Y 4.21% ▲","DXY 104.3","BTC $67,420","GOLD $2,341",
  "OIL $79.42","EUR/USD 1.0823","GBP/USD 1.2691",
];

function TickerTape() {
  return (
    <div style={{
      background:"#0a0a0a",borderBottom:"1px solid #1a1a1a",
      overflow:"hidden",height:"28px",display:"flex",alignItems:"center",
      position:"sticky",top:0,zIndex:100,
    }}>
      <div style={{
        color:"#FFB800",fontSize:"10px",fontFamily:"'Courier New',monospace",
        fontWeight:"700",padding:"0 12px",borderRight:"1px solid #222",
        whiteSpace:"nowrap",flexShrink:0,letterSpacing:"0.1em",
      }}>LIVE</div>
      <div style={{overflow:"hidden",flex:1}}>
        <div style={{
          display:"flex",gap:"32px",
          animation:"tape 40s linear infinite",
          whiteSpace:"nowrap",
        }}>
          {[...TAPE_ITEMS,...TAPE_ITEMS].map((t,i)=>{
            const up = t.includes("+") || t.includes("▲");
            const down = t.includes("-") || t.includes("▼");
            return (
              <span key={i} style={{
                fontSize:"10px",fontFamily:"'Courier New',monospace",
                color: up?"#00FF94":down?"#FF4D6D":"#888",
                letterSpacing:"0.05em",flexShrink:0,
              }}>{t}</span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── CLOCK ────────────────────────────────────────────────────────────────────
function LiveClock() {
  const [t, setT] = useState(new Date());
  useEffect(()=>{
    const id = setInterval(()=>setT(new Date()),1000);
    return ()=>clearInterval(id);
  },[]);
  const fmt = t.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
  const day = t.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"});
  const isFri = t.getDay()===5;
  const h = t.getHours(), m = t.getMinutes();
  let nextPhase = "";
  if (h<6) nextPhase="Pre-Market @ 06:00";
  else if (h<8||(h===8&&m<30)) nextPhase="Stop Setup @ 08:30";
  else if (h<12) nextPhase="Midday Sweep @ 12:00";
  else if (h<15) nextPhase="Day Close @ 15:00";
  else if (isFri&&h<16) nextPhase="Weekly Review @ 16:00 FRI";
  else nextPhase="Pre-Market tomorrow @ 06:00";

  return (
    <div style={{textAlign:"right",lineHeight:1.3}}>
      <div style={{fontFamily:"'Courier New',monospace",fontSize:"22px",fontWeight:"700",color:"#00D4FF",letterSpacing:"0.05em"}}>{fmt}</div>
      <div style={{fontFamily:"'Courier New',monospace",fontSize:"11px",color:"#555"}}>{day}</div>
      <div style={{fontFamily:"'Courier New',monospace",fontSize:"10px",color:"#FFB800",marginTop:"2px"}}>▶ {nextPhase}</div>
    </div>
  );
}

// ─── PHASE CARD ───────────────────────────────────────────────────────────────
function PhaseCard({ phase, isActive, onActivate }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const outputRef = useRef(null);
  const textareaRef = useRef(null);

  const run = useCallback(async () => {
    if (!input.trim() || loading) return;
    setLoading(true);
    setOutput("");
    setDone(false);
    try {
      let full = "";
      await callClaude(phase.systemPrompt, input, (chunk) => {
        full += chunk;
        setOutput(full);
        if (outputRef.current) {
          outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
      });
      setDone(true);
    } catch (e) {
      setOutput(`[ERROR] ${e.message}`);
    }
    setLoading(false);
  }, [input, loading, phase.systemPrompt]);

  const copy = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(()=>setCopied(false), 2000);
  };

  return (
    <div
      style={{
        border: `1px solid ${isActive ? phase.border : "#1e1e1e"}`,
        borderRadius:"8px",
        background: isActive ? phase.bg : "#0d0d0d",
        transition:"all 0.2s",
        overflow:"hidden",
        marginBottom:"12px",
      }}
    >
      {/* Phase Header */}
      <div
        onClick={onActivate}
        style={{
          display:"flex",alignItems:"center",gap:"14px",
          padding:"14px 18px",cursor:"pointer",
          borderBottom: isActive ? `1px solid ${phase.border}` : "1px solid transparent",
        }}
      >
        <div style={{
          fontFamily:"'Courier New',monospace",fontSize:"11px",fontWeight:"700",
          color:phase.color,letterSpacing:"0.15em",minWidth:"24px",
        }}>{phase.num}</div>
        <div style={{
          background: phase.color+"22",border:`1px solid ${phase.color}44`,
          borderRadius:"4px",padding:"3px 8px",
          fontFamily:"'Courier New',monospace",fontSize:"10px",color:phase.color,
          letterSpacing:"0.1em",whiteSpace:"nowrap",
        }}>{phase.time}</div>
        <div style={{
          background: phase.tag==="WEEKLY"?"#7C3AED22":"#ffffff11",
          borderRadius:"3px",padding:"2px 6px",
          fontFamily:"'Courier New',monospace",fontSize:"9px",
          color: phase.tag==="WEEKLY"?"#A78BFA":"#555",letterSpacing:"0.1em",
        }}>{phase.tag}</div>
        <div style={{flex:1,fontFamily:"'Courier New',monospace",fontSize:"13px",fontWeight:"700",color:"#e0e0e0",letterSpacing:"0.05em"}}>{phase.icon} {phase.label}</div>
        {done && <div style={{fontSize:"10px",color:"#00FF94",fontFamily:"'Courier New',monospace"}}>✓ COMPLETE</div>}
        <div style={{color:"#444",fontSize:"12px",fontFamily:"'Courier New',monospace"}}>
          {isActive?"▼":"▶"}
        </div>
      </div>

      {/* Expanded Content */}
      {isActive && (
        <div style={{padding:"18px"}}>
          {/* Input */}
          <div style={{marginBottom:"12px"}}>
            <div style={{
              fontFamily:"'Courier New',monospace",fontSize:"10px",color:"#666",
              letterSpacing:"0.1em",marginBottom:"6px",
            }}>{phase.inputLabel.toUpperCase()}</div>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e=>setInput(e.target.value)}
              placeholder={phase.placeholder}
              rows={3}
              style={{
                width:"100%",boxSizing:"border-box",
                background:"#0a0a0a",border:`1px solid ${phase.border}`,
                borderRadius:"4px",padding:"10px 12px",
                fontFamily:"'Courier New',monospace",fontSize:"12px",color:"#c0c0c0",
                resize:"vertical",outline:"none",lineHeight:1.6,
                "::placeholder":{color:"#333"},
              }}
              onKeyDown={e=>{ if((e.metaKey||e.ctrlKey)&&e.key==="Enter") run(); }}
            />
            <div style={{fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#333",marginTop:"4px"}}>
              ⌘+ENTER TO RUN
            </div>
          </div>

          {/* Run Button */}
          <button
            onClick={run}
            disabled={loading||!input.trim()}
            style={{
              background: loading?"#111":phase.color,
              border:"none",borderRadius:"4px",
              padding:"9px 20px",
              fontFamily:"'Courier New',monospace",fontSize:"11px",fontWeight:"700",
              color: loading?"#444":"#000",
              cursor: loading||!input.trim()?"not-allowed":"pointer",
              letterSpacing:"0.1em",marginBottom:"16px",
              transition:"all 0.15s",
              opacity: !input.trim()?0.4:1,
            }}
          >
            {loading ? "PROCESSING..." : `▶ ${phase.btnLabel.toUpperCase()}`}
          </button>

          {/* Output */}
          {(output||loading) && (
            <div style={{position:"relative"}}>
              <div style={{
                display:"flex",alignItems:"center",justifyContent:"space-between",
                marginBottom:"8px",
              }}>
                <div style={{fontFamily:"'Courier New',monospace",fontSize:"10px",color:"#444",letterSpacing:"0.1em"}}>
                  OUTPUT {loading&&<span style={{color:phase.color,animation:"blink 1s infinite"}}>■ STREAMING</span>}
                  {done&&<span style={{color:"#00FF94"}}>✓ DONE</span>}
                </div>
                {done&&(
                  <button onClick={copy} style={{
                    background:"#1a1a1a",border:"1px solid #2a2a2a",borderRadius:"3px",
                    padding:"3px 10px",fontFamily:"'Courier New',monospace",fontSize:"9px",
                    color:"#888",cursor:"pointer",letterSpacing:"0.08em",
                  }}>
                    {copied?"✓ COPIED":"COPY"}
                  </button>
                )}
              </div>
              <div
                ref={outputRef}
                style={{
                  background:"#060606",border:`1px solid #1e1e1e`,
                  borderLeft:`3px solid ${phase.color}`,
                  borderRadius:"4px",padding:"14px 16px",
                  fontFamily:"'Courier New',monospace",fontSize:"11px",
                  color:"#b0b0b0",lineHeight:1.8,
                  maxHeight:"420px",overflowY:"auto",
                  whiteSpace:"pre-wrap",wordBreak:"break-word",
                }}
              >
                {output}
                {loading&&<span style={{color:phase.color,animation:"blink 0.8s infinite"}}>█</span>}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── SCHEDULE SIDEBAR ─────────────────────────────────────────────────────────
function ScheduleSidebar({ activePhase, setActivePhase }) {
  const now = new Date();
  const h = now.getHours(), m = now.getMinutes();
  const isFri = now.getDay()===5;

  const isNowOrPast = (phase) => {
    if (phase.id==="weekly") return isFri && (h>16||(h===16&&m>=0));
    const [ph,pm] = phase.time.replace(" AM","").replace(" PM FRI","").split(":").map(Number);
    const phaseMin = ph*60+pm;
    const nowMin = h*60+m;
    return nowMin >= phaseMin;
  };

  return (
    <div style={{
      width:"220px",flexShrink:0,
      background:"#0a0a0a",border:"1px solid #1a1a1a",borderRadius:"8px",
      padding:"16px",position:"sticky",top:"48px",alignSelf:"flex-start",
    }}>
      <div style={{fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#444",letterSpacing:"0.2em",marginBottom:"14px"}}>
        DAILY SCHEDULE
      </div>
      {PHASES.map((p)=>{
        const past = isNowOrPast(p);
        const active = activePhase===p.id;
        return (
          <div
            key={p.id}
            onClick={()=>setActivePhase(p.id)}
            style={{
              display:"flex",alignItems:"center",gap:"10px",
              padding:"8px 10px",borderRadius:"4px",marginBottom:"4px",
              cursor:"pointer",
              background: active ? p.bg : "transparent",
              border: active ? `1px solid ${p.border}` : "1px solid transparent",
              transition:"all 0.15s",
            }}
          >
            <div style={{
              width:"6px",height:"6px",borderRadius:"50%",flexShrink:0,
              background: past ? p.color : "#333",
              boxShadow: past ? `0 0 6px ${p.color}` : "none",
            }}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{
                fontFamily:"'Courier New',monospace",fontSize:"10px",
                color: active?p.color:past?"#888":"#444",
                fontWeight: active?"700":"400",
                whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",
              }}>{p.short}</div>
              <div style={{fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#333"}}>{p.time}</div>
            </div>
            {p.tag==="WEEKLY"&&<div style={{
              fontSize:"8px",color:"#7C3AED",fontFamily:"'Courier New',monospace",
              background:"#7C3AED22",padding:"1px 4px",borderRadius:"2px",
            }}>FRI</div>}
          </div>
        );
      })}

      <div style={{borderTop:"1px solid #1a1a1a",marginTop:"14px",paddingTop:"14px"}}>
        <div style={{fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#444",letterSpacing:"0.2em",marginBottom:"10px"}}>RISK RULES</div>
        {[
          ["TRAILING STOP","10%"],
          ["HARD CUT","−7%"],
          ["TIGHTEN AT","+5%"],
          ["MAX POSITIONS","6"],
        ].map(([k,v])=>(
          <div key={k} style={{display:"flex",justifyContent:"space-between",marginBottom:"6px"}}>
            <span style={{fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#444"}}>{k}</span>
            <span style={{fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#FFB800",fontWeight:"700"}}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [activePhase, setActivePhase] = useState("premarket");

  return (
    <div style={{
      background:"#080808",minHeight:"100vh",color:"#e0e0e0",
      fontFamily:"'Courier New',monospace",
    }}>
      <style>{`
        @keyframes tape { from{transform:translateX(0)} to{transform:translateX(-50%)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        textarea::placeholder { color:#2a2a2a !important; }
        textarea:focus { border-color: inherit !important; }
        ::-webkit-scrollbar { width:4px; height:4px; }
        ::-webkit-scrollbar-track { background:#0a0a0a; }
        ::-webkit-scrollbar-thumb { background:#2a2a2a; border-radius:2px; }
      `}</style>

      {/* Ticker Tape */}
      <TickerTape />

      {/* Header */}
      <div style={{
        borderBottom:"1px solid #1a1a1a",padding:"16px 24px",
        display:"flex",alignItems:"center",justifyContent:"space-between",
        background:"#0a0a0a",
      }}>
        <div>
          <div style={{
            fontFamily:"'Courier New',monospace",fontSize:"18px",fontWeight:"700",
            color:"#00D4FF",letterSpacing:"0.1em",
          }}>
            ◈ AUTONOMOUS TRADING SYSTEM
          </div>
          <div style={{fontFamily:"'Courier New',monospace",fontSize:"10px",color:"#444",letterSpacing:"0.15em",marginTop:"3px"}}>
            INSTITUTIONAL GRADE · 5-PHASE DAILY ROUTINE · CLAUDE-POWERED
          </div>
        </div>
        <LiveClock />
      </div>

      {/* Body */}
      <div style={{display:"flex",gap:"16px",padding:"16px 24px",maxWidth:"1200px",margin:"0 auto"}}>
        <ScheduleSidebar activePhase={activePhase} setActivePhase={setActivePhase} />
        <div style={{flex:1,minWidth:0}}>
          <div style={{
            fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#333",
            letterSpacing:"0.2em",marginBottom:"12px",
          }}>
            ALL PHASES · CLICK TO EXPAND · ⌘+ENTER TO RUN
          </div>
          {PHASES.map(phase=>(
            <PhaseCard
              key={phase.id}
              phase={phase}
              isActive={activePhase===phase.id}
              onActivate={()=>setActivePhase(activePhase===phase.id?null:phase.id)}
            />
          ))}

          {/* Footer */}
          <div style={{
            borderTop:"1px solid #1a1a1a",marginTop:"16px",paddingTop:"16px",
            display:"flex",justifyContent:"space-between",alignItems:"center",
          }}>
            <div style={{fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#2a2a2a",letterSpacing:"0.1em"}}>
              MODELED ON: JPMORGAN · CITADEL · TWO SIGMA · BRIDGEWATER · GOLDMAN · RENAISSANCE TECHNOLOGIES
            </div>
            <div style={{fontFamily:"'Courier New',monospace",fontSize:"9px",color:"#2a2a2a"}}>
              POWERED BY CLAUDE
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
