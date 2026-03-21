// ============================================================
// BRAND CONSTANTS
// ============================================================
const BRAND = {
  handle: "@tech_decoded_daily",
  tagline: "daily tech, decoded visually",
};

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ============================================================
// COLOR PALETTE — unique identity, NOT ByteByteGo
// ============================================================
const COLORS = {
  bg: "#FAFAF8",
  bgAlt: "#F3F2EE",
  accent: "#5B4FD4",
  accentLight: "#EBE9FC",
  accentDark: "#3D35A0",
  coral: "#E8604C",
  coralLight: "#FDE8E4",
  teal: "#1A9E7A",
  tealLight: "#E0F5ED",
  text: "#1C1C1E",
  textMuted: "#6B6B70",
  textLight: "#9A9A9F",
  border: "#E5E4E0",
  borderDark: "#C8C7C3",
  roles: {
    user: { bg: "#DBEAFE", border: "#93C5FD", text: "#1E40AF" },
    server: { bg: "#E0E7FF", border: "#6366F1", text: "#312E81" },
    database: { bg: "#FEF3C7", border: "#F59E0B", text: "#78350F" },
    cache: { bg: "#FEE2E2", border: "#EF4444", text: "#7F1D1D" },
    queue: { bg: "#FFEDD5", border: "#EA580C", text: "#7C2D12" },
    cdn: { bg: "#D1FAE5", border: "#059669", text: "#064E3B" },
    api: { bg: "#DBEAFE", border: "#2563EB", text: "#1E3A8A" },
    service: { bg: "#FCE7F3", border: "#DB2777", text: "#831843" },
    storage: { bg: "#FEF9C3", border: "#FDE047", text: "#854D0E" },
    lb: { bg: "#CFFAFE", border: "#67E8F9", text: "#155E75" },
    input: { bg: "#DBEAFE", border: "#93C5FD", text: "#1E40AF" },
    process: { bg: "#EDE9FE", border: "#C4B5FD", text: "#5B21B6" },
    output: { bg: "#D1FAE5", border: "#6EE7B7", text: "#065F46" },
    warning: { bg: "#FEF3C7", border: "#FCD34D", text: "#92400E" },
    danger: { bg: "#FEE2E2", border: "#FCA5A5", text: "#991B1B" },
  } as Record<string, { bg: string; border: string; text: string }>,
};

function header(label: string = "SYSTEM DESIGN"): string {
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:40px 48px 0;">
      <div style="font-size:11px;font-weight:700;letter-spacing:3px;color:${COLORS.accent};text-transform:uppercase;">${escapeHtml(label)}</div>
      <div style="font-size:12px;font-weight:500;color:${COLORS.textLight};">${escapeHtml(BRAND.handle)}</div>
    </div>
    <div style="margin:12px 48px 0;height:3px;background:linear-gradient(90deg,${COLORS.accent},${COLORS.coral},${COLORS.teal});border-radius:2px;"></div>
  `;
}

function footer(): string {
  return `
    <div style="position:absolute;bottom:20px;left:0;right:0;padding:20px 48px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ${COLORS.border};">
      <div style="font-size:11px;color:${COLORS.textLight};">Save · Share · Follow for more</div>
      <div style="font-size:12px;font-weight:700;color:${COLORS.accent};">${escapeHtml(BRAND.handle)}</div>
    </div>
  `;
}

function title(text: string, subtitle?: string): string {
  const t = escapeHtml(text);
  const st = subtitle ? escapeHtml(subtitle) : "";
  return `
    <div style="padding:20px 48px 0;">
      <div style="font-size:32px;font-weight:800;color:${COLORS.text};line-height:1.2;letter-spacing:-0.5px;">${t}</div>
      ${st ? `<div style="font-size:14px;color:${COLORS.textMuted};margin-top:8px;line-height:1.5;">${st}</div>` : ""}
    </div>
  `;
}

// ============================================================
// TEMPLATE 1: ARCHITECTURE DIAGRAM
// ============================================================
export interface ArchBox {
  id: string;
  label: string;
  desc?: string;
  role: string;
  row: number;
  col: number;
}

export interface ArchConnection {
  from: string;
  to: string;
  label?: string;
}

export interface ArchStat {
  value: string;
  label: string;
}

export interface ArchDiagram {
  title: string;
  subtitle?: string;
  insight?: string;
  stats?: ArchStat[];
  boxes: ArchBox[];
  connections: ArchConnection[];
}

function boxWidthForRowCount(colsInRow: number): number {
  if (colsInRow <= 1) return 500;
  if (colsInRow === 2) return 450;
  return 290;
}

function buildStatsBar(stats: ArchStat[] | undefined): string {
  const three: ArchStat[] = (stats ?? []).slice(0, 3);
  while (three.length < 3) {
    three.push({ value: "—", label: "Metric" });
  }
  return `
  <div style="position:absolute;bottom:180px;left:48px;right:48px;display:flex;gap:16px;z-index:5;">
    ${three
      .map(
        (s) => `
      <div style="flex:1;background:${COLORS.bgAlt};border:1px solid ${COLORS.border};border-radius:12px;padding:14px 16px;text-align:center;">
        <div style="font-size:24px;font-weight:800;color:${COLORS.accent};">${escapeHtml(s.value)}</div>
        <div style="font-size:11px;color:${COLORS.textMuted};margin-top:2px;">${escapeHtml(s.label)}</div>
      </div>
    `
      )
      .join("")}
  </div>`;
}

export function architectureTemplate(data: ArchDiagram): string {
  const boxes = data.boxes?.length ? data.boxes : [
    { id: "x", label: "Component", desc: "Add details", role: "service", row: 0, col: 0 },
  ];
  const PADDING = 48;
  const DIAGRAM_TOP = 160;
  const DIAGRAM_AREA_BOTTOM = 620;
  const CONTENT_WIDTH = 1080 - PADDING * 2;
  const GAP = 24;
  const BOX_H = 84;

  const maxRow = Math.max(0, ...boxes.map((b) => b.row));
  const ROW_HEIGHT = Math.min(
    140,
    (DIAGRAM_AREA_BOTTOM - DIAGRAM_TOP) / Math.max(1, maxRow + 1)
  );

  const insightText = data.insight?.trim() || data.subtitle?.trim() || data.title;
  const insightBox = `
  <div style="position:absolute;bottom:80px;left:48px;right:48px;z-index:5;background:linear-gradient(135deg,${COLORS.accentLight},${COLORS.coralLight});border-radius:16px;padding:24px 28px;">
    <div style="font-size:12px;font-weight:700;color:${COLORS.accent};letter-spacing:1px;margin-bottom:6px;">KEY TAKEAWAY</div>
    <div style="font-size:15px;color:${COLORS.text};line-height:1.5;">${escapeHtml(insightText)}</div>
  </div>`;

  const statsBar = buildStatsBar(data.stats);

  const positions: Record<string, { x: number; y: number; w: number }> = {};
  for (const box of boxes) {
    const rowPeers = boxes
      .filter((b) => b.row === box.row)
      .sort((a, b) => a.col - b.col);
    const colsInRow = rowPeers.length;
    const BOX_W = boxWidthForRowCount(colsInRow);
    const totalW = colsInRow * BOX_W + (colsInRow - 1) * GAP;
    const startX = PADDING + (CONTENT_WIDTH - totalW) / 2;
    const colIndex = rowPeers.findIndex((b) => b.id === box.id);
    const yBase = DIAGRAM_TOP + box.row * ROW_HEIGHT;
    const y = yBase + Math.max(0, (ROW_HEIGHT - BOX_H) / 2);
    positions[box.id] = {
      x: startX + colIndex * (BOX_W + GAP),
      y,
      w: BOX_W,
    };
  }

  let arrows = "";
  for (const conn of data.connections ?? []) {
    const from = positions[conn.from];
    const to = positions[conn.to];
    if (!from || !to) continue;

    const fx = from.x + from.w / 2;
    const fy = from.y + BOX_H;
    const tx = to.x + to.w / 2;
    const ty = to.y;

    if (ty <= from.y) continue;
    if (Math.abs(fx - tx) > 300) continue;

    const midX = (fx + tx) / 2;
    arrows += `<line x1="${midX}" y1="${fy}" x2="${midX}" y2="${ty}" stroke="#C8C7C3" stroke-width="2" marker-end="url(#ah)"/>`;

    if (conn.label) {
      const ly = (fy + ty) / 2;
      const lab = escapeHtml(conn.label);
      arrows += `<text x="${midX + 14}" y="${ly + 4}" font-family="Inter,sans-serif" font-size="11" font-weight="500" fill="#9A9A9F">${lab}</text>`;
    }
  }

  let boxesHtml = "";
  for (const box of boxes) {
    const pos = positions[box.id];
    if (!pos) continue;
    const role = COLORS.roles[box.role] || COLORS.roles.service;
    const initialRaw = box.label.trim().charAt(0) || "?";
    const initial = escapeHtml(initialRaw);

    boxesHtml += `
      <div style="position:absolute;left:${pos.x}px;top:${pos.y}px;width:${pos.w}px;height:${BOX_H}px;background:${role.bg};border:2px solid ${role.border};border-radius:14px;display:flex;align-items:center;padding:0 18px;gap:14px;box-sizing:border-box;">
        <div style="width:36px;height:36px;background:${role.border};border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:16px;font-weight:700;color:white;">${initial}</div>
        <div style="overflow:hidden;flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:700;color:${role.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(box.label)}</div>
          ${box.desc ? `<div style="font-size:11px;color:${role.text};opacity:0.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(box.desc)}</div>` : ""}
        </div>
      </div>
    `;
  }

  return `
    <div style="width:1080px;height:1080px;background:${COLORS.bg};position:relative;font-family:'Inter',sans-serif;">
      ${header()}
      ${title(data.title, data.subtitle)}
      <div style="position:absolute;top:0;left:0;width:1080px;height:1080px;">
        <svg width="1080" height="1080" style="position:absolute;top:0;left:0;">
          <defs>
            <marker id="ah" viewBox="0 0 10 8" refX="10" refY="4" markerWidth="8" markerHeight="6" orient="auto">
              <path d="M0,0 L10,4 L0,8" fill="#C8C7C3"/>
            </marker>
          </defs>
          ${arrows}
        </svg>
        ${boxesHtml}
      </div>
      ${statsBar}
      ${insightBox}
      ${footer()}
    </div>
  `;
}

// ============================================================
// TEMPLATE 2: CHEAT SHEET
// ============================================================
export interface CheatItem {
  label: string;
  value: string;
  color?: string;
}

export interface CheatSheet {
  title: string;
  subtitle?: string;
  items: CheatItem[];
  columns?: number;
}

export function cheatSheetTemplate(data: CheatSheet): string {
  const cols = data.columns || 2;
  const items = data.items.slice(0, cols === 2 ? 8 : 9);
  const colorKeys = ["user", "service", "output", "api", "cache", "queue", "cdn", "database", "warning"];
  const sparse = items.length < 6;
  const cardPad = sparse ? "24px" : "20px";
  const fsLabel = sparse ? "15px" : "14px";
  const fsVal = sparse ? "13px" : "12px";

  const cards = items
    .map((item, i) => {
      const roleKey = item.color || colorKeys[i % colorKeys.length];
      const role = COLORS.roles[roleKey] || COLORS.roles.service;
      return `
        <div style="background:${role.bg};border:1.5px solid ${role.border};border-radius:14px;padding:${cardPad};display:flex;flex-direction:column;gap:8px;min-height:${sparse ? "120px" : "auto"};">
          <div style="font-size:${fsLabel};font-weight:700;color:${role.text};">${escapeHtml(item.label)}</div>
          <div style="font-size:${fsVal};color:${role.text};opacity:0.75;line-height:1.55;">${escapeHtml(item.value)}</div>
        </div>
      `;
    })
    .join("");

  return `
    <div style="width:1080px;height:1080px;background:${COLORS.bg};position:relative;font-family:'Inter',sans-serif;">
      ${header("CHEAT SHEET")}
      ${title(data.title, data.subtitle)}
      <div style="padding:20px 48px 100px;display:grid;grid-template-columns:repeat(${cols},1fr);gap:16px;align-content:start;min-height:640px;">
        ${cards}
      </div>
      ${footer()}
    </div>
  `;
}

// ============================================================
// TEMPLATE 3: VS COMPARISON
// ============================================================
export interface VsComparison {
  title: string;
  leftLabel: string;
  rightLabel: string;
  rows: Array<{ aspect: string; left: string; right: string }>;
  winner?: "left" | "right" | "tie";
  /** Full-width recommendation below the table */
  verdict?: string;
}

export function vsComparisonTemplate(data: VsComparison): string {
  const rows = data.rows.slice(0, 6);
  const rowsHTML = rows
    .map(
      (row, i) => `
      <div style="display:grid;grid-template-columns:1fr 140px 1fr;gap:0;border-bottom:1px solid ${COLORS.border};">
        <div style="padding:16px 20px;font-size:13px;color:${COLORS.text};line-height:1.4;background:${i % 2 === 0 ? COLORS.coralLight : COLORS.bg};">${escapeHtml(row.left)}</div>
        <div style="padding:16px 12px;font-size:12px;font-weight:600;color:${COLORS.textMuted};text-align:center;display:flex;align-items:center;justify-content:center;background:${COLORS.bgAlt};">${escapeHtml(row.aspect)}</div>
        <div style="padding:16px 20px;font-size:13px;color:${COLORS.text};line-height:1.4;background:${i % 2 === 0 ? COLORS.tealLight : COLORS.bg};">${escapeHtml(row.right)}</div>
      </div>
    `
    )
    .join("");

  return `
    <div style="width:1080px;height:1080px;background:${COLORS.bg};position:relative;font-family:'Inter',sans-serif;">
      ${header("COMPARISON")}
      ${title(data.title)}
      <div style="margin:20px 48px 0;border-radius:16px;overflow:hidden;border:1.5px solid ${COLORS.border};">
        <div style="display:grid;grid-template-columns:1fr 140px 1fr;gap:0;border-bottom:2px solid ${COLORS.border};">
          <div style="padding:18px 20px;font-size:16px;font-weight:800;color:${COLORS.coral};background:${COLORS.coralLight};">${escapeHtml(data.leftLabel)}</div>
          <div style="padding:18px 12px;font-size:12px;font-weight:600;color:${COLORS.textMuted};text-align:center;display:flex;align-items:center;justify-content:center;background:${COLORS.bgAlt};">VS</div>
          <div style="padding:18px 20px;font-size:16px;font-weight:800;color:${COLORS.teal};text-align:right;background:${COLORS.tealLight};">${escapeHtml(data.rightLabel)}</div>
        </div>
        ${rowsHTML}
      </div>
      ${data.winner ? `
        <div style="margin:20px 48px 0;text-align:center;">
          <span style="background:${data.winner === "left" ? COLORS.coralLight : COLORS.tealLight};color:${data.winner === "left" ? COLORS.coral : COLORS.teal};padding:8px 24px;border-radius:20px;font-size:13px;font-weight:700;">
            ${data.winner === "tie" ? "It depends on your use case" : `${escapeHtml(data.winner === "left" ? data.leftLabel : data.rightLabel)} wins for most cases`}
          </span>
        </div>
      ` : ""}
      ${data.verdict ? `
        <div style="margin:16px 48px 0;padding:22px 26px;background:${COLORS.bgAlt};border:1.5px solid ${COLORS.border};border-radius:16px;">
          <div style="font-size:11px;font-weight:700;color:${COLORS.accent};letter-spacing:1px;margin-bottom:8px;">VERDICT</div>
          <div style="font-size:15px;color:${COLORS.text};line-height:1.55;">${escapeHtml(data.verdict)}</div>
        </div>
      ` : ""}
      <div style="height:100px;"></div>
      ${footer()}
    </div>
  `;
}

// ============================================================
// TEMPLATE 4: FACT CARD
// ============================================================
export interface FactCard {
  title: string;
  bigNumber: string;
  unit?: string;
  description: string;
  source?: string;
  facts?: string[];
}

export function factCardTemplate(data: FactCard): string {
  const factsHTML = (data.facts || [])
    .slice(0, 4)
    .map(
      (fact, i) => `
      <div style="display:flex;gap:14px;align-items:flex-start;padding:18px 0;${i > 0 ? `border-top:1px solid ${COLORS.border};` : ""}">
        <div style="width:26px;height:26px;background:${COLORS.accentLight};border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <div style="width:9px;height:9px;background:${COLORS.accent};border-radius:2px;"></div>
        </div>
        <div style="font-size:15px;color:${COLORS.text};line-height:1.55;flex:1;">${escapeHtml(fact)}</div>
      </div>
    `
    )
    .join("");

  return `
    <div style="width:1080px;height:1080px;background:${COLORS.bg};position:relative;font-family:'Inter',sans-serif;">
      ${header("DID YOU KNOW")}
      ${title(data.title)}
      <div style="padding:20px 48px 0;display:flex;flex-direction:column;align-items:center;">
        <div style="background:linear-gradient(135deg,${COLORS.accentLight},${COLORS.coralLight});border-radius:24px;padding:52px 60px;text-align:center;margin-bottom:20px;width:calc(100% - 96px);max-width:920px;box-sizing:border-box;">
          <div style="font-size:72px;font-weight:900;color:${COLORS.accent};letter-spacing:-2px;line-height:1;">${escapeHtml(data.bigNumber)}</div>
          ${data.unit ? `<div style="font-size:18px;font-weight:600;color:${COLORS.accentDark};margin-top:6px;">${escapeHtml(data.unit)}</div>` : ""}
        </div>
        <div style="font-size:16px;color:${COLORS.textMuted};text-align:center;max-width:640px;line-height:1.6;padding:0 8px;">${escapeHtml(data.description)}</div>
      </div>
      ${factsHTML ? `<div style="padding:12px 48px 8px;min-height:280px;display:flex;flex-direction:column;justify-content:space-evenly;">${factsHTML}</div>` : `<div style="min-height:200px;"></div>`}
      ${data.source ? `<div style="padding:8px 48px 0;font-size:11px;color:${COLORS.textLight};text-align:center;">Source: ${escapeHtml(data.source)}</div>` : ""}
      <div style="height:88px;"></div>
      ${footer()}
    </div>
  `;
}

// ============================================================
// TEMPLATE 5: CODE TIP
// ============================================================
export interface CodeTip {
  title: string;
  language: string;
  badCode?: string;
  goodCode: string;
  explanation: string;
  proTip?: string;
}

export function codeTipTemplate(data: CodeTip): string {
  function codeBlock(code: string, label?: string, isBad?: boolean): string {
    const bgColor = isBad ? "#2D1B1B" : "#1C1C1E";
    const labelColor = isBad ? "#EF4444" : "#10B981";
    const labelText = escapeHtml(label || (isBad ? "AVOID" : "BETTER"));
    const codeEsc = escapeHtml(code);
    return `
      <div style="border-radius:14px;overflow:hidden;border:1.5px solid ${isBad ? "#7F1D1D" : "#374151"};">
        <div style="padding:10px 16px;background:${bgColor};display:flex;align-items:center;gap:10px;border-bottom:1px solid ${isBad ? "#7F1D1D" : "#374151"};">
          <div style="display:flex;gap:6px;">
            <div style="width:10px;height:10px;border-radius:50%;background:#EF4444;"></div>
            <div style="width:10px;height:10px;border-radius:50%;background:#F59E0B;"></div>
            <div style="width:10px;height:10px;border-radius:50%;background:#10B981;"></div>
          </div>
          <div style="font-size:11px;font-weight:600;color:${labelColor};letter-spacing:1px;">${labelText}</div>
          <div style="margin-left:auto;font-size:11px;color:#6B7280;">${escapeHtml(data.language)}</div>
        </div>
        <pre style="padding:16px 20px;background:${bgColor};font-family:'JetBrains Mono',monospace;font-size:13px;color:#E5E7EB;line-height:1.7;white-space:pre-wrap;overflow:hidden;">${codeEsc}</pre>
      </div>
    `;
  }

  return `
    <div style="width:1080px;height:1080px;background:${COLORS.bg};position:relative;font-family:'Inter',sans-serif;">
      ${header("CODE TIP")}
      ${title(data.title)}
      <div style="padding:20px 48px 0;display:flex;flex-direction:column;gap:16px;">
        ${data.badCode ? codeBlock(data.badCode, "AVOID", true) : ""}
        ${codeBlock(data.goodCode, data.badCode ? "BETTER" : data.language, false)}
      </div>
      <div style="padding:20px 48px 0;">
        <div style="background:${COLORS.accentLight};border-radius:12px;padding:16px 20px;display:flex;gap:12px;align-items:flex-start;">
          <div style="width:24px;height:24px;background:${COLORS.accent};border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <div style="width:10px;height:10px;background:white;border-radius:50%;"></div>
          </div>
          <div style="font-size:13px;color:${COLORS.accentDark};line-height:1.5;">${escapeHtml(data.explanation)}</div>
        </div>
      </div>
      ${data.proTip ? `
      <div style="padding:16px 48px 100px;">
        <div style="background:${COLORS.tealLight};border:1px solid ${COLORS.teal};border-radius:14px;padding:18px 22px;display:flex;gap:12px;align-items:flex-start;">
          <div style="font-size:12px;font-weight:800;color:${COLORS.teal};letter-spacing:0.5px;flex-shrink:0;">PRO TIP</div>
          <div style="font-size:14px;color:${COLORS.text};line-height:1.5;">${escapeHtml(data.proTip)}</div>
        </div>
      </div>
      ` : `<div style="height:100px;"></div>`}
      ${footer()}
    </div>
  `;
}

// ============================================================
// TEMPLATE 6: TIMELINE
// ============================================================
export interface TimelineEvent {
  date: string;
  title: string;
  desc?: string;
}

export interface Timeline {
  title: string;
  subtitle?: string;
  events: TimelineEvent[];
}

export function timelineTemplate(data: Timeline): string {
  const events = data.events.slice(0, 7);
  const EVENT_H = 102;
  const START_Y = 180;
  const DOT = 26;
  const LINE_X = 539;
  const DOT_LEFT = LINE_X + 1 - DOT / 2;

  const eventsHTML = events
    .map((evt, i) => {
      const y = START_Y + i * EVENT_H;
      const isLeft = i % 2 === 0;
      const roleKey = ["user", "service", "output", "api", "cache", "queue", "cdn"][i % 7];
      const role = COLORS.roles[roleKey];
      const dotTop = y + 20;

      return `
        <div style="position:absolute;top:${y}px;${isLeft ? "left:48px;right:560px;" : "left:560px;right:48px;"}">
          <div style="background:${role.bg};border:1.5px solid ${role.border};border-radius:12px;padding:18px 20px;">
            <div style="font-size:11px;font-weight:700;color:${role.text};opacity:0.7;">${escapeHtml(evt.date)}</div>
            <div style="font-size:15px;font-weight:700;color:${role.text};margin-top:4px;">${escapeHtml(evt.title)}</div>
            ${evt.desc ? `<div style="font-size:12px;color:${role.text};opacity:0.65;margin-top:4px;line-height:1.4;">${escapeHtml(evt.desc)}</div>` : ""}
          </div>
        </div>
        <div style="position:absolute;top:${dotTop}px;left:${DOT_LEFT}px;width:${DOT}px;height:${DOT}px;background:${role.border};border:4px solid ${COLORS.bg};border-radius:50%;z-index:2;box-sizing:border-box;"></div>
      `;
    })
    .join("");

  return `
    <div style="width:1080px;height:1080px;background:${COLORS.bg};position:relative;font-family:'Inter',sans-serif;">
      ${header("TIMELINE")}
      ${title(data.title, data.subtitle)}
      <div style="position:absolute;top:${START_Y}px;left:${LINE_X}px;width:2px;height:${Math.max(0, events.length * EVENT_H - 24)}px;background:${COLORS.border};"></div>
      ${eventsHTML}
      <div style="height:96px;"></div>
      ${footer()}
    </div>
  `;
}
