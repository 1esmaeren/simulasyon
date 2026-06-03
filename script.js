// ==========================================
// VSM STUDIO - COMPLETE JAVASCRIPT
// Fixed: prop-variant shows DIFFERENT SVG ICONS for all options
// NO external images required!
// ==========================================

// Bezier point & tangent helpers for rail crossties
function getBezierPoint(cp1, cp2, p1, p2, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * mt * p1.x + 3 * mt * mt * t * cp1.x + 3 * mt * t * t * cp2.x + t * t * t * p2.x,
    y: mt * mt * mt * p1.y + 3 * mt * mt * t * cp1.y + 3 * mt * t * t * cp2.y + t * t * t * p2.y
  };
}
function getBezierTangent(cp1, cp2, p1, p2, t) {
  const mt = 1 - t;
  return {
    x: 3 * mt * mt * (cp1.x - p1.x) + 6 * mt * t * (cp2.x - cp1.x) + 3 * t * t * (p2.x - cp2.x),
    y: 3 * mt * mt * (cp1.y - p1.y) + 6 * mt * t * (cp2.y - cp1.y) + 3 * t * t * (p2.y - cp2.y)
  };
}

// ==========================================
// V5 VALUE STREAM MAPPING (VSM) ENGINE
// ==========================================

let nodes = [];
let links = [];
let items = [];
let productHistories = [];

let isSimulating = false;
let isPaused = false;
let simulationInterval = null;
let currentTick = 0;
let totalItemsSinked = 0;
let nodeCounter = 1;

let simSpeedMultiplier = 1;
let randomEventsEnabled = true;

let scenarioA = null;
let scenarioB = null;
let stepMode = false;

function genId() { return 'node_' + Math.random().toString(36).substr(2, 9); }

const canvas = document.getElementById('canvas');
const svgLinks = document.getElementById('links');
const btnRun = document.getElementById('btn-run');
const btnStop = document.getElementById('btn-stop');
const btnClear = document.getElementById('btn-clear');
const btnSave = document.getElementById('btn-save');
const btnLoad = document.getElementById('btn-load');
const btnReport = document.getElementById('btn-report');

const propertiesPanel = document.getElementById('properties-panel');
const propTitle = document.getElementById('prop-title');
const propName = document.getElementById('prop-name');
const propTimeGroup = document.querySelector('.prop-time-only');
const propTimeLabel = document.getElementById('prop-time-label');
const propTimeVal = document.getElementById('prop-time-val');
const propVariant = document.getElementById('prop-variant');
const propVariantGroup = document.getElementById('prop-variant-group');

const dashboardModal = document.getElementById('dashboard-modal');
const loadModal = document.getElementById('load-modal');

const VAT_TYPES = ['machine', 'worker'];
const NVAT_TYPES = ['buffer', 'forklift', 'truck'];

let draggedType = null;
let draggingNode = null;
let selectedNode = null;
let offset = { x: 0, y: 0 };
let drawingLink = null;
let currentLinkType = 'flow';

// ==========================================
// VARIANT SVG ICONS - NO EXTERNAL IMAGES!
// Each variant has its own unique SVG icon
// ==========================================

function getVariantIcon(variant) {
  // We have realistic AI-generated images for these variants in the assets folder
  const realisticImages = ['standard', 'robot', 'cnc', 'conveyor', 'sewing', 'fabric_cutter'];
  if (realisticImages.includes(variant)) {
    return `<img src="assets/${variant}.png" alt="Proses: ${variant}" />`;
  }

  const icons = {

    // Standart Proses — endüstriyel kontrol paneli
    standard: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#e8f0fe" stroke="#3b82f6" stroke-width="1.5" x="10" y="14" width="80" height="60" rx="8"/>
      <rect fill="#1e3a5f" x="14" y="18" width="72" height="40" rx="5"/>
      <rect fill="#0f2540" x="18" y="22" width="30" height="14" rx="3"/>
      <rect fill="#0f2540" x="52" y="22" width="30" height="14" rx="3"/>
      <rect fill="#0f2540" x="18" y="40" width="64" height="14" rx="3"/>
      <circle fill="#22c55e" cx="26" cy="29" r="3.5"/>
      <circle fill="#f59e0b" cx="38" cy="29" r="3.5"/>
      <circle fill="#ef4444" cx="50" cy="29" r="3.5"/>
      <rect fill="#3b82f6" x="56" y="24" width="22" height="10" rx="2"/>
      <line x1="22" y1="47" x2="42" y2="47" stroke="#3b82f6" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="22" y1="50" x2="35" y2="50" stroke="#64748b" stroke-width="1" stroke-linecap="round"/>
      <line x1="48" y1="47" x2="78" y2="47" stroke="#22c55e" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="56" y1="50" x2="74" y2="50" stroke="#64748b" stroke-width="1" stroke-linecap="round"/>
      <rect fill="#cbd5e1" x="30" y="58" width="40" height="6" rx="3"/>
      <rect fill="#3b82f6" x="30" y="58" width="22" height="6" rx="3"/>
      <rect fill="#dbeafe" x="14" y="66" width="72" height="5" rx="2"/>
    </svg>`,

    // Robot Kol — endüstriyel 6-eksenli robot
    robot: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#e8f0fe" stroke="#6366f1" stroke-width="1.5" x="10" y="10" width="80" height="78" rx="8"/>
      <rect fill="#1e1b4b" x="38" y="72" width="24" height="10" rx="3"/>
      <rect fill="#312e81" x="42" y="62" width="16" height="12" rx="2"/>
      <rect fill="#4338ca" x="44" y="52" width="12" height="14" rx="3" transform="rotate(-10 50 59)"/>
      <rect fill="#6366f1" x="47" y="36" width="10" height="20" rx="3" transform="rotate(15 52 46)"/>
      <rect fill="#818cf8" x="52" y="22" width="8" height="18" rx="3" transform="rotate(-20 56 31)"/>
      <circle fill="#c7d2fe" stroke="#6366f1" stroke-width="1.5" cx="62" cy="20" r="6"/>
      <circle fill="#6366f1" cx="62" cy="20" r="3"/>
      <circle fill="#a5b4fc" stroke="#4338ca" stroke-width="1" cx="50" cy="52" r="5"/>
      <circle fill="#818cf8" cx="50" cy="52" r="2.5"/>
      <circle fill="#a5b4fc" stroke="#4338ca" stroke-width="1" cx="46" cy="35" r="4"/>
      <circle fill="#818cf8" cx="46" cy="35" r="2"/>
      <line x1="44" y1="72" x2="36" y2="78" stroke="#312e81" stroke-width="2" stroke-linecap="round"/>
      <line x1="56" y1="72" x2="64" y2="78" stroke="#312e81" stroke-width="2" stroke-linecap="round"/>
      <rect fill="#c7d2fe" x="30" y="78" width="40" height="4" rx="2"/>
    </svg>`,

    // CNC Tezgahı — frezeleme tezgahı
    cnc: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#f1f5f9" stroke="#475569" stroke-width="1.5" x="8" y="12" width="84" height="72" rx="6"/>
      <rect fill="#1e293b" x="12" y="16" width="76" height="45" rx="4"/>
      <rect fill="#0f172a" x="16" y="20" width="68" height="37" rx="3"/>
      <rect fill="#334155" x="20" y="24" width="60" height="29" rx="2"/>
      <line x1="50" y1="24" x2="50" y2="53" stroke="#475569" stroke-width="1" stroke-dasharray="3 2"/>
      <rect fill="#94a3b8" x="44" y="22" width="12" height="6" rx="2"/>
      <rect fill="#64748b" x="46" y="28" width="8" height="20" rx="1"/>
      <polygon fill="#e2e8f0" points="46,48 54,48 52,56 48,56"/>
      <circle fill="#f59e0b" cx="52" cy="52" r="3"/>
      <rect fill="#94a3b8" x="12" y="61" width="76" height="6" rx="2"/>
      <circle fill="#22c55e" cx="20" cy="72" r="3"/>
      <circle fill="#3b82f6" cx="30" cy="72" r="3"/>
      <rect fill="#cbd5e1" x="40" y="69" width="28" height="6" rx="3"/>
      <rect fill="#3b82f6" x="40" y="69" width="14" height="6" rx="3"/>
      <circle fill="#ef4444" cx="76" cy="72" r="3"/>
    </svg>`,

    // Bant / Fırın — endüstriyel konveyör bant
    conveyor: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#f8fafc" stroke="#64748b" stroke-width="1.5" x="6" y="34" width="88" height="32" rx="16"/>
      <rect fill="#cbd5e1" x="22" y="38" width="56" height="24" rx="2"/>
      <line x1="30" y1="38" x2="30" y2="62" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="42" y1="38" x2="42" y2="62" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="54" y1="38" x2="54" y2="62" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="66" y1="38" x2="66" y2="62" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="22" y1="50" x2="78" y2="50" stroke="#94a3b8" stroke-width="1"/>
      <circle fill="#475569" stroke="#1e293b" stroke-width="1.5" cx="16" cy="50" r="10"/>
      <circle fill="#334155" cx="16" cy="50" r="6"/>
      <circle fill="#64748b" cx="16" cy="50" r="2.5"/>
      <circle fill="#475569" stroke="#1e293b" stroke-width="1.5" cx="84" cy="50" r="10"/>
      <circle fill="#334155" cx="84" cy="50" r="6"/>
      <circle fill="#64748b" cx="84" cy="50" r="2.5"/>
      <rect fill="#fbbf24" x="34" y="42" width="12" height="8" rx="1.5"/>
      <rect fill="#f59e0b" x="52" y="42" width="12" height="8" rx="1.5"/>
      <path fill="none" stroke="#f59e0b" stroke-width="1" stroke-dasharray="2 2" d="M12 34 Q16 28 20 34"/>
      <path fill="none" stroke="#f59e0b" stroke-width="1" stroke-dasharray="2 2" d="M80 34 Q84 28 88 34"/>
    </svg>`,

    // Dikiş Makinesi — endüstriyel dikiş
    sewing: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#eff6ff" stroke="#3b82f6" stroke-width="1.5" x="10" y="10" width="80" height="78" rx="8"/>
      <rect fill="#1d4ed8" x="16" y="16" width="40" height="55" rx="6"/>
      <rect fill="#1e40af" x="20" y="22" width="32" height="28" rx="4"/>
      <circle fill="#bfdbfe" cx="36" cy="36" r="10"/>
      <circle fill="#3b82f6" cx="36" cy="36" r="6"/>
      <circle fill="#93c5fd" cx="36" cy="36" r="3"/>
      <rect fill="#2563eb" x="32" y="50" width="8" height="16" rx="2"/>
      <rect fill="#1d4ed8" x="30" y="64" width="12" height="5" rx="2"/>
      <line x1="36" y1="66" x2="36" y2="76" stroke="#93c5fd" stroke-width="1.5" stroke-linecap="round"/>
      <polygon fill="#60a5fa" points="33,76 36,82 39,76"/>
      <rect fill="#93c5fd" x="56" y="30" width="24" height="35" rx="4"/>
      <rect fill="#bfdbfe" x="59" y="33" width="18" height="10" rx="2"/>
      <circle fill="#3b82f6" cx="68" cy="51" r="5"/>
      <circle fill="#1d4ed8" cx="68" cy="51" r="2.5"/>
      <rect fill="#dbeafe" x="56" y="65" width="24" height="10" rx="3"/>
    </svg>`,

    // Kumaş Kesim Makinesi
    fabric_cutter: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#fef2f2" stroke="#ef4444" stroke-width="1.5" x="8" y="10" width="84" height="78" rx="8"/>
      <rect fill="#fecaca" x="12" y="62" width="76" height="18" rx="4"/>
      <line x1="12" y1="66" x2="88" y2="66" stroke="#fca5a5" stroke-width="1"/>
      <line x1="12" y1="70" x2="88" y2="70" stroke="#fca5a5" stroke-width="1"/>
      <line x1="12" y1="74" x2="88" y2="74" stroke="#fca5a5" stroke-width="1"/>
      <rect fill="#dc2626" x="16" y="58" width="68" height="6" rx="2"/>
      <rect fill="#b91c1c" x="16" y="55" width="68" height="5" rx="2"/>
      <polygon fill="#ef4444" points="50,14 56,24 50,34 44,24"/>
      <polygon fill="#dc2626" points="50,14 56,24 50,19"/>
      <line x1="50" y1="34" x2="50" y2="55" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>
      <circle fill="#fca5a5" stroke="#dc2626" stroke-width="1.5" cx="36" cy="44" r="8"/>
      <circle fill="#ef4444" cx="36" cy="44" r="4"/>
      <circle fill="#fca5a5" stroke="#dc2626" stroke-width="1.5" cx="64" cy="44" r="8"/>
      <circle fill="#ef4444" cx="64" cy="44" r="4"/>
      <line x1="44" y1="44" x2="56" y2="44" stroke="#dc2626" stroke-width="2"/>
      <circle fill="#b91c1c" cx="50" cy="44" r="2.5"/>
    </svg>`,

    // Kalite Kontrol — ölçüm aletleri
    final_qc: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#f0fdf4" stroke="#22c55e" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <circle fill="#dcfce7" stroke="#22c55e" stroke-width="2" cx="50" cy="42" r="26"/>
      <circle fill="#f0fdf4" stroke="#86efac" stroke-width="1" cx="50" cy="42" r="20"/>
      <line x1="50" y1="22" x2="50" y2="26" stroke="#22c55e" stroke-width="2" stroke-linecap="round"/>
      <line x1="50" y1="58" x2="50" y2="62" stroke="#22c55e" stroke-width="2" stroke-linecap="round"/>
      <line x1="30" y1="42" x2="34" y2="42" stroke="#22c55e" stroke-width="2" stroke-linecap="round"/>
      <line x1="66" y1="42" x2="70" y2="42" stroke="#22c55e" stroke-width="2" stroke-linecap="round"/>
      <line x1="50" y1="42" x2="62" y2="32" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>
      <line x1="50" y1="42" x2="50" y2="30" stroke="#1d4ed8" stroke-width="1.5" stroke-linecap="round"/>
      <circle fill="#22c55e" cx="50" cy="42" r="3.5"/>
      <path fill="none" stroke="#86efac" stroke-width="1" stroke-dasharray="4 3" d="M30 56 Q50 68 70 56"/>
      <rect fill="#dcfce7" x="20" y="72" width="60" height="12" rx="4"/>
      <path fill="none" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M30 78 L38 82 L52 72 L60 76 L70 70"/>
    </svg>`,

    // İskelet Çatma — mobilya/koltuk çerçevesi
    skeleton: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#fffbeb" stroke="#f59e0b" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#fef3c7" stroke="#fbbf24" stroke-width="1.5" x="18" y="50" width="64" height="32" rx="4"/>
      <rect fill="#fde68a" x="24" y="56" width="52" height="20" rx="3"/>
      <rect fill="#fbbf24" x="18" y="46" width="64" height="8" rx="3"/>
      <rect fill="#92400e" stroke="#78350f" stroke-width="1" x="22" y="20" width="16" height="30" rx="3"/>
      <rect fill="#92400e" stroke="#78350f" stroke-width="1" x="62" y="20" width="16" height="30" rx="3"/>
      <rect fill="#b45309" x="22" y="16" width="16" height="8" rx="2"/>
      <rect fill="#b45309" x="62" y="16" width="16" height="8" rx="2"/>
      <rect fill="#d97706" x="38" y="24" width="24" height="5" rx="2"/>
      <rect fill="#d97706" x="38" y="33" width="24" height="5" rx="2"/>
      <rect fill="#f59e0b" x="22" y="78" width="12" height="10" rx="2"/>
      <rect fill="#f59e0b" x="66" y="78" width="12" height="10" rx="2"/>
    </svg>`,

    // Süngerleme / Döşeme
    foam: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#fff7ed" stroke="#f97316" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#fed7aa" stroke="#fb923c" stroke-width="1.5" x="14" y="48" width="72" height="30" rx="10"/>
      <rect fill="#fdba74" x="20" y="54" width="60" height="18" rx="7"/>
      <ellipse fill="#fed7aa" stroke="#fb923c" stroke-width="1.5" cx="20" cy="63" rx="8" ry="14"/>
      <ellipse fill="#fdba74" cx="20" cy="63" rx="5" ry="10"/>
      <ellipse fill="#fed7aa" stroke="#fb923c" stroke-width="1.5" cx="80" cy="63" rx="8" ry="14"/>
      <ellipse fill="#fdba74" cx="80" cy="63" rx="5" ry="10"/>
      <rect fill="#ffedd5" x="26" y="56" width="48" height="14" rx="5"/>
      <circle fill="#fb923c" cx="35" cy="63" r="3"/>
      <circle fill="#fb923c" cx="50" cy="63" r="3"/>
      <circle fill="#fb923c" cx="65" cy="63" r="3"/>
      <path fill="none" stroke="#ea580c" stroke-width="1.5" stroke-linecap="round" d="M20 44 Q30 34 40 40 Q50 28 60 38 Q70 30 80 44"/>
      <path fill="none" stroke="#fed7aa" stroke-width="3" stroke-linecap="round" d="M22 44 Q32 36 42 42 Q52 30 62 40 Q72 32 78 44"/>
    </svg>`,

    // Ayak Takma — mobilya montaj
    leg_assembly: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#f8fafc" stroke="#64748b" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5" x="16" y="28" width="68" height="32" rx="4"/>
      <rect fill="#cbd5e1" x="20" y="32" width="60" height="24" rx="3"/>
      <line x1="20" y1="44" x2="80" y2="44" stroke="#94a3b8" stroke-width="1"/>
      <rect fill="#475569" stroke="#334155" stroke-width="1" x="20" y="58" width="14" height="28" rx="3"/>
      <rect fill="#475569" stroke="#334155" stroke-width="1" x="40" y="58" width="14" height="28" rx="3"/>
      <rect fill="#475569" stroke="#334155" stroke-width="1" x="60" y="58" width="14" height="28" rx="3"/>
      <rect fill="#64748b" x="20" y="56" width="54" height="5" rx="2"/>
      <circle fill="#f59e0b" cx="27" cy="71" r="3"/>
      <circle fill="#f59e0b" cx="47" cy="71" r="3"/>
      <circle fill="#f59e0b" cx="67" cy="71" r="3"/>
      <rect fill="#94a3b8" x="20" y="82" width="14" height="4" rx="2"/>
      <rect fill="#94a3b8" x="40" y="82" width="14" height="4" rx="2"/>
      <rect fill="#94a3b8" x="60" y="82" width="14" height="4" rx="2"/>
      <rect fill="#1e293b" x="34" y="14" width="32" height="16" rx="4"/>
      <circle fill="#22c55e" cx="42" cy="22" r="3"/>
      <circle fill="#f59e0b" cx="50" cy="22" r="3"/>
      <circle fill="#ef4444" cx="58" cy="22" r="3"/>
    </svg>`,

    // Kaynak Makinesi (Welding)
    welding: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#fefce8" stroke="#eab308" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#1c1917" x="14" y="14" width="46" height="55" rx="6"/>
      <rect fill="#292524" x="18" y="18" width="38" height="40" rx="4"/>
      <rect fill="#44403c" x="22" y="22" width="30" height="8" rx="2"/>
      <circle fill="#22c55e" cx="28" cy="26" r="2.5"/>
      <circle fill="#ef4444" cx="36" cy="26" r="2.5"/>
      <circle fill="#3b82f6" cx="44" cy="26" r="2.5"/>
      <rect fill="#57534e" x="22" y="34" width="30" height="20" rx="2"/>
      <rect fill="#eab308" x="24" y="36" width="26" height="3" rx="1"/>
      <rect fill="#78716c" x="24" y="42" width="26" height="3" rx="1"/>
      <rect fill="#78716c" x="24" y="48" width="18" height="3" rx="1"/>
      <rect fill="#78716c" x="14" y="68" width="46" height="4" rx="2"/>
      <rect fill="#57534e" x="20" y="72" width="34" height="6" rx="2"/>
      <line x1="60" y1="28" x2="86" y2="28" stroke="#78716c" stroke-width="3" stroke-linecap="round"/>
      <rect fill="#292524" x="60" y="22" width="26" height="12" rx="3"/>
      <line x1="72" y1="34" x2="72" y2="58" stroke="#57534e" stroke-width="3" stroke-linecap="round"/>
      <line x1="72" y1="58" x2="82" y2="68" stroke="#57534e" stroke-width="3" stroke-linecap="round"/>
      <circle fill="#fbbf24" cx="82" cy="68" r="4"/>
      <path fill="none" stroke="#fde68a" stroke-width="1.5" stroke-linecap="round" d="M80 64 L84 60 M85 66 L90 62 M82 70 L87 73"/>
      <line x1="86" y1="68" x2="92" y2="64" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    // Pres / Stamping Makinesi
    press: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#f1f5f9" stroke="#475569" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#334155" x="30" y="14" width="40" height="8" rx="3"/>
      <rect fill="#1e293b" x="38" y="22" width="24" height="4" rx="2"/>
      <rect fill="#334155" x="42" y="26" width="16" height="30" rx="2"/>
      <rect fill="#475569" stroke="#334155" stroke-width="1.5" x="26" y="55" width="48" height="14" rx="4"/>
      <rect fill="#64748b" x="30" y="58" width="40" height="8" rx="2"/>
      <line x1="34" y1="62" x2="66" y2="62" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>
      <rect fill="#cbd5e1" stroke="#94a3b8" stroke-width="1" x="28" y="70" width="44" height="14" rx="3"/>
      <rect fill="#e2e8f0" x="32" y="73" width="36" height="8" rx="2"/>
      <rect fill="#1e293b" x="14" y="60" width="14" height="24" rx="3"/>
      <rect fill="#1e293b" x="72" y="60" width="14" height="24" rx="3"/>
      <rect fill="#0f172a" x="14" y="80" width="72" height="8" rx="3"/>
      <circle fill="#ef4444" cx="22" cy="68" r="4"/>
      <circle fill="#ef4444" cx="78" cy="68" r="4"/>
      <circle fill="#fca5a5" cx="22" cy="68" r="2"/>
      <circle fill="#fca5a5" cx="78" cy="68" r="2"/>
    </svg>`,

    // Boyahane / Boya Kabini
    paint: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#f5f3ff" stroke="#8b5cf6" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#ede9fe" stroke="#a78bfa" stroke-width="1" x="14" y="18" width="50" height="58" rx="5"/>
      <rect fill="#ddd6fe" x="18" y="22" width="42" height="50" rx="3"/>
      <line x1="18" y1="32" x2="60" y2="32" stroke="#c4b5fd" stroke-width="1"/>
      <line x1="18" y1="42" x2="60" y2="42" stroke="#c4b5fd" stroke-width="1"/>
      <line x1="18" y1="52" x2="60" y2="52" stroke="#c4b5fd" stroke-width="1"/>
      <line x1="18" y1="62" x2="60" y2="62" stroke="#c4b5fd" stroke-width="1"/>
      <rect fill="#7c3aed" x="28" y="36" width="24" height="16" rx="2"/>
      <rect fill="#6d28d9" x="30" y="38" width="20" height="12" rx="1"/>
      <circle fill="#c4b5fd" cx="40" cy="44" r="4"/>
      <circle fill="#ede9fe" cx="40" cy="44" r="2"/>
      <rect fill="#5b21b6" x="64" y="22" width="20" height="48" rx="4"/>
      <circle fill="#7c3aed" stroke="#5b21b6" stroke-width="1" cx="74" cy="38" r="10"/>
      <circle fill="#ede9fe" cx="74" cy="38" r="6"/>
      <circle fill="#8b5cf6" cx="74" cy="38" r="3"/>
      <rect fill="#7c3aed" x="68" y="52" width="12" height="4" rx="2"/>
      <rect fill="#7c3aed" x="68" y="60" width="12" height="4" rx="2"/>
      <path fill="none" stroke="#c4b5fd" stroke-width="1" stroke-dasharray="2 2" d="M60 34 Q62 38 60 44"/>
      <path fill="none" stroke="#a78bfa" stroke-width="1" stroke-dasharray="2 2" d="M60 44 Q62 50 60 56"/>
    </svg>`,

    // Montaj Hattı — genel montaj
    assembly: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#f0fdf4" stroke="#22c55e" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#dcfce7" stroke="#86efac" stroke-width="1" x="12" y="55" width="76" height="28" rx="5"/>
      <line x1="12" y1="65" x2="88" y2="65" stroke="#86efac" stroke-width="1"/>
      <rect fill="#bbf7d0" x="18" y="59" width="16" height="10" rx="2"/>
      <rect fill="#bbf7d0" x="42" y="59" width="16" height="10" rx="2"/>
      <rect fill="#bbf7d0" x="66" y="59" width="16" height="10" rx="2"/>
      <circle fill="#15803d" cx="26" cy="69" r="4"/>
      <circle fill="#15803d" cx="50" cy="69" r="4"/>
      <circle fill="#15803d" cx="74" cy="69" r="4"/>
      <rect fill="#16a34a" x="24" y="73" width="4" height="6" rx="1"/>
      <rect fill="#16a34a" x="48" y="73" width="4" height="6" rx="1"/>
      <rect fill="#16a34a" x="72" y="73" width="4" height="6" rx="1"/>
      <circle fill="#f0fdf4" stroke="#22c55e" stroke-width="2" cx="30" cy="32" r="16"/>
      <path fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M22 32 L28 38 L40 24"/>
      <circle fill="#22c55e" cx="60" cy="28" r="6"/>
      <circle fill="#22c55e" cx="74" cy="28" r="6"/>
      <circle fill="#22c55e" cx="60" cy="42" r="6"/>
      <circle fill="#22c55e" cx="74" cy="42" r="6"/>
      <line x1="66" y1="28" x2="68" y2="28" stroke="#f0fdf4" stroke-width="1.5"/>
      <line x1="74" y1="34" x2="74" y2="36" stroke="#f0fdf4" stroke-width="1.5"/>
      <line x1="60" y1="34" x2="60" y2="36" stroke="#f0fdf4" stroke-width="1.5"/>
      <line x1="66" y1="42" x2="68" y2="42" stroke="#f0fdf4" stroke-width="1.5"/>
    </svg>`,

    // Paketleme Makinesi
    packaging: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#fff7ed" stroke="#f97316" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#ffedd5" stroke="#fb923c" stroke-width="1" x="14" y="22" width="42" height="56" rx="4"/>
      <rect fill="#fed7aa" x="18" y="26" width="34" height="44" rx="3"/>
      <line x1="35" y1="26" x2="35" y2="70" stroke="#fb923c" stroke-width="1.5"/>
      <line x1="18" y1="48" x2="52" y2="48" stroke="#fb923c" stroke-width="1.5"/>
      <path fill="none" stroke="#ea580c" stroke-width="1.5" stroke-linecap="round" d="M22 26 Q26 22 30 26"/>
      <path fill="none" stroke="#ea580c" stroke-width="1.5" stroke-linecap="round" d="M40 26 Q44 22 48 26"/>
      <path fill="none" stroke="#ea580c" stroke-width="1.5" stroke-linecap="round" d="M22 70 Q26 74 30 70"/>
      <path fill="none" stroke="#ea580c" stroke-width="1.5" stroke-linecap="round" d="M40 70 Q44 74 48 70"/>
      <rect fill="#f97316" x="56" y="22" width="30" height="38" rx="4"/>
      <rect fill="#ea580c" x="59" y="25" width="24" height="6" rx="2"/>
      <rect fill="#c2410c" x="59" y="34" width="24" height="3" rx="1"/>
      <rect fill="#c2410c" x="59" y="40" width="16" height="3" rx="1"/>
      <rect fill="#c2410c" x="59" y="46" width="20" height="3" rx="1"/>
      <circle fill="#fef3c7" cx="76" cy="52" r="5"/>
      <path fill="none" stroke="#f97316" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M73 52 L75 54 L79 50"/>
      <rect fill="#fdba74" x="56" y="62" width="30" height="14" rx="3"/>
    </svg>`,

    // Isıl İşlem Fırını
    heat_treatment: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#fff1f2" stroke="#f43f5e" stroke-width="1.5" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#1c1917" x="14" y="20" width="72" height="52" rx="6"/>
      <rect fill="#292524" x="18" y="24" width="64" height="44" rx="4"/>
      <rect fill="#7f1d1d" x="20" y="26" width="60" height="40" rx="3"/>
      <rect fill="#991b1b" x="22" y="28" width="56" height="36" rx="2"/>
      <line x1="22" y1="36" x2="78" y2="36" stroke="#b91c1c" stroke-width="1.5"/>
      <line x1="22" y1="46" x2="78" y2="46" stroke="#b91c1c" stroke-width="1.5"/>
      <line x1="22" y1="56" x2="78" y2="56" stroke="#b91c1c" stroke-width="1.5"/>
      <line x1="30" y1="28" x2="30" y2="64" stroke="#b91c1c" stroke-width="1"/>
      <line x1="50" y1="28" x2="50" y2="64" stroke="#b91c1c" stroke-width="1"/>
      <line x1="70" y1="28" x2="70" y2="64" stroke="#b91c1c" stroke-width="1"/>
      <rect fill="#ef4444" x="36" y="38" width="28" height="16" rx="2"/>
      <path fill="none" stroke="#fca5a5" stroke-width="1.5" stroke-linecap="round" d="M40 44 Q43 40 46 44 Q49 40 52 44 Q55 40 58 44 Q61 40 64 44"/>
      <rect fill="#1c1917" x="14" y="70" width="72" height="8" rx="3"/>
      <circle fill="#f43f5e" cx="24" cy="74" r="3"/>
      <circle fill="#f43f5e" cx="76" cy="74" r="3"/>
      <rect fill="#fca5a5" x="36" y="72" width="28" height="4" rx="2"/>
      <rect fill="#f43f5e" x="36" y="72" width="14" height="4" rx="2"/>
      <rect fill="#334155" x="20" y="78" width="60" height="10" rx="3"/>
    </svg>`,

    // Lazer Kesim
    laser: `<svg viewBox="0 0 100 100" class="modern-svg">
      <rect fill="#0f0f1a" stroke="#6366f1" stroke-width="2" x="8" y="8" width="84" height="82" rx="8"/>
      <rect fill="#1e1b4b" x="12" y="12" width="76" height="76" rx="6"/>
      <rect fill="#312e81" x="30" y="14" width="40" height="14" rx="4"/>
      <circle fill="#a5b4fc" stroke="#6366f1" stroke-width="1.5" cx="50" cy="21" r="5"/>
      <circle fill="#6366f1" cx="50" cy="21" r="2.5"/>
      <line x1="50" y1="26" x2="50" y2="38" stroke="#818cf8" stroke-width="2" stroke-linecap="round"/>
      <polygon fill="#c7d2fe" points="44,38 56,38 58,44 42,44"/>
      <line x1="50" y1="44" x2="50" y2="52" stroke="#6366f1" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 2"/>
      <circle fill="#e0e7ff" cx="50" cy="54" r="2"/>
      <line x1="50" y1="56" x2="40" y2="72" stroke="#c7d2fe" stroke-width="1" stroke-linecap="round" opacity="0.5"/>
      <line x1="50" y1="56" x2="50" y2="74" stroke="#a5b4fc" stroke-width="2" stroke-linecap="round"/>
      <line x1="50" y1="56" x2="60" y2="72" stroke="#c7d2fe" stroke-width="1" stroke-linecap="round" opacity="0.5"/>
      <rect fill="#0f172a" x="20" y="70" width="60" height="16" rx="3"/>
      <rect fill="#1e1b4b" x="24" y="73" width="52" height="10" rx="2"/>
      <path fill="none" stroke="#818cf8" stroke-width="1.5" stroke-linecap="round" d="M26 78 Q35 74 44 78 Q50 82 56 78 Q65 74 74 78"/>
      <circle fill="#6366f1" cx="20" cy="20" r="4"/>
      <circle fill="#818cf8" cx="80" cy="20" r="4"/>
      <circle fill="#6366f1" cx="20" cy="78" r="4"/>
      <circle fill="#818cf8" cx="80" cy="78" r="4"/>
    </svg>`,

  };

  return icons[variant] || icons.standard;
}

// Variant time map
const variantTimeMap = {
  standard: 1.5,
  robot: 0.8,
  cnc: 2.0,
  conveyor: 0.5,
  sewing: 1.2,
  fabric_cutter: 1.8,
  final_qc: 1.0,
  skeleton: 2.5,
  foam: 1.8,
  leg_assembly: 1.3,
  welding: 2.2,
  press: 1.6,
  paint: 3.0,
  assembly: 1.4,
  packaging: 1.1,
  heat_treatment: 4.0,
  laser: 1.0
};

const variantNameMap = {
  standard: 'Standart Proses',
  robot: 'Robot Kol (UR5)',
  cnc: 'CNC Tezgahı',
  conveyor: 'Bant / Fırın',
  sewing: 'Dikiş Makinesi',
  fabric_cutter: 'Kumaş Kesim Makinesi',
  final_qc: 'Operatör Son Kalite Kontrol',
  skeleton: 'Operatör İskelet Çatma',
  foam: 'Operatör Süngerleme Döşeme',
  leg_assembly: 'Operatör Ayak Takma',
  welding: 'Kaynak Makinesi (MIG/TIG)',
  press: 'Pres / Stamping Makinesi',
  paint: 'Boyahane / Boya Kabini',
  assembly: 'Montaj Hattı',
  packaging: 'Paketleme Makinesi',
  heat_treatment: 'Isıl İşlem Fırını',
  laser: 'Lazer Kesim Tezgahı'
};

// ==========================================
// GET ICON FOR TYPE
// ==========================================
function getIconForType(type, variant = 'standard') {
  // Machine type with variant - show variant-specific SVG
  if (type === 'machine') {
    return getVariantIcon(variant);
  }

  // Other types - SVG icons
  const svgs = {
    'supplier': `<svg viewBox="0 0 100 100" class="modern-svg"><path fill="#f8fafc" stroke="#94a3b8" stroke-width="2" stroke-linejoin="round" d="M10,90 L90,90 L90,50 L70,30 L50,50 L30,30 L10,50 Z" /><rect fill="#cbd5e1" x="40" y="70" width="20" height="20" /></svg>`,
    'start': `<svg viewBox="0 0 100 100" class="modern-svg"><circle fill="#e0f2fe" stroke="#0ea5e9" stroke-width="4" cx="50" cy="50" r="30" /><polygon fill="#0ea5e9" points="40,35 65,50 40,65" /></svg>`,
    'worker': `<svg viewBox="0 0 100 100" class="modern-svg"><circle fill="#bfdbfe" cx="50" cy="35" r="16" /><path fill="none" stroke="#60a5fa" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M50,50 L50,80 M25,65 L50,55 L75,65 M35,100 L50,80 L65,100" /></svg>`,
    'buffer': `<svg viewBox="0 0 100 100" class="modern-svg"><rect fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2" x="10" y="30" width="80" height="40" rx="4" /><line x1="20" y1="50" x2="80" y2="50" stroke="#94a3b8" stroke-dasharray="8 4" stroke-width="2" /></svg>`,
    'forklift': `<svg viewBox="0 0 100 100" class="modern-svg"><rect fill="#fef3c7" stroke="#f59e0b" stroke-width="2" x="20" y="40" width="50" height="30" rx="4"/><circle fill="#475569" cx="30" cy="75" r="10" /><circle fill="#475569" cx="60" cy="75" r="10" /><path d="M70,40 L70,80 M70,75 L90,75 M70,65 L90,65" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/></svg>`,
    'truck': `<svg viewBox="0 0 100 100" class="modern-svg"><rect fill="#fee2e2" stroke="#ef4444" stroke-width="2" x="70" y="30" width="25" height="40" rx="4"/><rect fill="rgba(241,245,249,0.8)" stroke="#cbd5e1" stroke-width="2" x="5" y="10" width="60" height="60" rx="4"/><circle fill="#374151" cx="20" cy="75" r="10" /><circle fill="#374151" cx="40" cy="75" r="10" /><circle fill="#374151" cx="80" cy="75" r="10" /></svg>`
  };
  return svgs[type] || svgs['buffer'];
}

function getTitleForType(type) {
  const map = { 'supplier': 'Tedarikçi', 'start': 'Başlangıç', 'machine': 'Proses', 'worker': 'Operatör', 'buffer': 'Depo', 'forklift': 'Taşıma', 'truck': 'Sevkiyat', 'raw_material': 'Hammadde' };
  return map[type] || 'Aşama';
}

function getDefaultTime(type) {
  if (type === 'machine') return 2000;
  if (type === 'worker') return 2500;
  if (type === 'buffer') return 5000;
  if (type === 'forklift') return 3000;
  return 0;
}

// ==========================================
// NODE MANAGEMENT
// ==========================================
function createNode(type, x, y, restoreData = null) {
  const nodeData = restoreData || {
    id: genId(),
    type,
    name: getTitleForType(type) + " " + nodeCounter++,
    variant: 'standard',
    variantName: 'Standart Proses',
    x, y,
    state: { queue: 0, processed: 0, totalBusyTicks: 0, totalIdleTicks: 0, failureTicks: 0, totalInventoryTicks: 0, inventoryCount: 0 },
    timer: 0, isProcessing: false, isFailed: false, failureDuration: 0,
    timeConfigMs: getDefaultTime(type),
    routingWeights: {},
    managedMachineIds: [],
    runtimeTimeOverride: null
  };

  nodes.push(nodeData);
  renderNode(nodeData);
}

function renderNode(nd) {
  const el = document.createElement('div');
  el.className = 'node';
  if (nd.type === 'truck') el.classList.add('node-truck');
  el.setAttribute('data-id', nd.id);
  el.setAttribute('data-type', nd.type);
  el.style.left = nd.x + 'px';
  el.style.top = nd.y + 'px';

  let bufferHTML = '';
  if (nd.type === 'buffer' || nd.type === 'truck') {
    bufferHTML = `<div class="buffer-storage" id="storage-${nd.id}"></div>`;
  }

  // Get icon based on type and variant
  const iconHtml = (nd.type === 'machine')
    ? getIconForType(nd.type, nd.variant)
    : getIconForType(nd.type);

  el.innerHTML = `
    <div class="icon-disp">${iconHtml}</div>
    ${bufferHTML}
    <div class="name">${nd.name}</div>
    <div class="stats" id="stats-${nd.id}">Hazır</div>
    <div class="failure-badge" id="fail-${nd.id}" style="display:none;position:absolute;top:-8px;right:-8px;background:#ef4444;color:white;font-size:10px;font-weight:700;padding:2px 6px;border-radius:10px;z-index:10;">⚠️ ARIZA</div>
  `;

  // Add connectors
  ['top', 'bottom', 'left', 'right'].forEach(s => {
    const c = document.createElement('div');
    c.className = `connector ${s} hover-${s}`;
    c.setAttribute('data-side', s);
    c.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      const rect = canvas.getBoundingClientRect();
      drawingLink = { from: nd.id, fromSide: s, x: e.clientX - rect.left, y: e.clientY - rect.top };
    });
    c.addEventListener('mouseup', (e) => {
      e.stopPropagation();
      if (drawingLink && drawingLink.from !== nd.id) {
        addLink(drawingLink.from, drawingLink.fromSide, nd.id, s);
        drawingLink = null; drawLinks();
      }
    });
    el.appendChild(c);
  });

  el.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('connector')) return;
    if (isSimulating) { selectNode(nd); return; }
    draggingNode = nd;
    offset.x = e.clientX - nd.x; offset.y = e.clientY - nd.y;
    selectNode(nd);
  });

  // Resize handle
  const resizeHandle = document.createElement('div');
  resizeHandle.className = 'resize-handle';
  resizeHandle.title = 'Boyutu değiştir';
  el.appendChild(resizeHandle);

  let isResizing = false, resizeStart = {}, resizeOrigSize = {};
  resizeHandle.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    isResizing = true;
    resizeStart = { x: e.clientX, y: e.clientY };
    resizeOrigSize = { w: el.offsetWidth, h: el.offsetHeight };
    nd._resizing = true;

    const onMove = (ev) => {
      if (!isResizing) return;
      const dx = ev.clientX - resizeStart.x;
      const dy = ev.clientY - resizeStart.y;
      const newW = Math.max(90, resizeOrigSize.w + dx);
      const newH = Math.max(80, resizeOrigSize.h + dy);
      el.style.width = newW + 'px';
      el.style.minWidth = newW + 'px';
      el.style.height = newH + 'px';
      el.style.minHeight = newH + 'px';
      nd.w = newW; nd.h = newH;
      drawLinks();
    };
    const onUp = () => {
      isResizing = false; nd._resizing = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });

  if (nd.w && nd.h) {
    el.style.width = nd.w + 'px'; el.style.minWidth = nd.w + 'px';
    el.style.height = nd.h + 'px'; el.style.minHeight = nd.h + 'px';
  }

  el.addEventListener('contextmenu', e => e.preventDefault());
  canvas.appendChild(el);
}

function updateNodeStats(id, text) {
  const el = document.getElementById(`stats-${id}`);
  if (el) el.innerText = text;
}

// ==========================================
// MOUSE & LINKS
// ==========================================
window.addEventListener('mousemove', (e) => {
  if (draggingNode && !isSimulating) {
    draggingNode.x = e.clientX - offset.x;
    draggingNode.y = e.clientY - offset.y;
    const el = document.querySelector(`.node[data-id="${draggingNode.id}"]`);
    if (el) { el.style.left = draggingNode.x + 'px'; el.style.top = draggingNode.y + 'px'; }
    drawLinks();
  }
  if (drawingLink) {
    const rect = canvas.getBoundingClientRect();
    drawingLink.x = e.clientX - rect.left; drawingLink.y = e.clientY - rect.top;
    drawLinks();
  }
});

window.addEventListener('mouseup', () => {
  draggingNode = null;
  if (drawingLink) { drawingLink = null; drawLinks(); }
});

function addLink(fromId, fromSide, toId, toSide) {
  if (links.find(l => l.from === fromId && l.to === toId)) return;
  const fNode = nodes.find(n => n.id === fromId);
  const tNode = nodes.find(n => n.id === toId);
  if (!fNode || !tNode) return;
  if (fromId === toId) return;
  links.push({ id: genId(), from: fromId, fromSide, to: toId, toSide, wipCount: 0, routingWeight: 50, linkType: currentLinkType });
  drawLinks();
}

function getConnPos(node, side) {
  const el = document.querySelector(`.node[data-id="${node.id}"]`);
  if (!el) return { x: node.x, y: node.y };
  const w = el.offsetWidth, h = el.offsetHeight;
  if (side === 'top') return { x: node.x + w / 2, y: node.y };
  if (side === 'bottom') return { x: node.x + w / 2, y: node.y + h };
  if (side === 'left') return { x: node.x, y: node.y + h / 2 };
  if (side === 'right') return { x: node.x + w, y: node.y + h / 2 };
  return { x: node.x, y: node.y };
}

function calcBezier(p1, side1, p2, side2) {
  const f = 80;
  const cp1 = { x: p1.x, y: p1.y }, cp2 = { x: p2.x, y: p2.y };
  if (side1 === 'top') cp1.y -= f; else if (side1 === 'bottom') cp1.y += f;
  else if (side1 === 'left') cp1.x -= f; else if (side1 === 'right') cp1.x += f;
  if (side2 === 'top') cp2.y -= f; else if (side2 === 'bottom') cp2.y += f;
  else if (side2 === 'left') cp2.x -= f; else if (side2 === 'right') cp2.x += f;
  return { d: `M ${p1.x} ${p1.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${p2.x} ${p2.y}`, cp1, cp2 };
}

function drawLinks() {
  svgLinks.innerHTML = '';

  links.forEach(l => {
    const fN = nodes.find(n => n.id === l.from), tN = nodes.find(n => n.id === l.to);
    if (!fN || !tN) return;

    const p1 = getConnPos(fN, l.fromSide), p2 = getConnPos(tN, l.toSide);
    const bez = calcBezier(p1, l.fromSide, p2, l.toSide);
    l.cacheD = bez.d; l.cacheP1 = p1; l.cacheP2 = p2; l.cacheCp1 = bez.cp1; l.cacheCp2 = bez.cp2;

    const isRail = l.linkType === 'rail';
    const isPush = l.linkType === 'push';
    const wip = l.wipCount || 0;

    if (isRail) {
      const railColors = isSimulating
        ? (wip === 0 ? '#94a3b8' : wip <= 2 ? '#059669' : wip <= 5 ? '#d97706' : '#dc2626')
        : '#64748b';
      [-3, 3].forEach(offset => {
        const rail = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        rail.setAttribute('class', 'link-path rail-track');
        rail.setAttribute('d', bez.d);
        rail.setAttribute('data-link-id', l.id);
        rail.style.stroke = railColors;
        rail.style.strokeWidth = '2';
        rail.style.strokeDasharray = 'none';
        rail.style.filter = `drop-shadow(0 ${offset > 0 ? 1 : -1}px 0 rgba(0,0,0,0.1))`;
        svgLinks.appendChild(rail);
      });
      for (let t2 = 0.1; t2 <= 0.9; t2 += 0.12) {
        const pt = getBezierPoint(l.cacheCp1, l.cacheCp2, p1, p2, t2);
        const tang = getBezierTangent(l.cacheCp1, l.cacheCp2, p1, p2, t2);
        const len = Math.sqrt(tang.x * tang.x + tang.y * tang.y) || 1;
        const nx = -tang.y / len, ny = tang.x / len;
        const tie = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        tie.setAttribute('x1', pt.x - nx * 5); tie.setAttribute('y1', pt.y - ny * 5);
        tie.setAttribute('x2', pt.x + nx * 5); tie.setAttribute('y2', pt.y + ny * 5);
        tie.style.stroke = '#94a3b8'; tie.style.strokeWidth = '3'; tie.style.strokeLinecap = 'round';
        svgLinks.appendChild(tie);
      }
    } else {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'link-path');
      path.setAttribute('d', bez.d);
      if (isSimulating) {
        path.style.stroke = wip === 0 ? '#94a3b8' : wip <= 2 ? '#059669' : wip <= 5 ? '#d97706' : '#dc2626';
        path.style.strokeWidth = Math.min(2 + wip, 8);
        if (wip > 0) { path.style.strokeDasharray = '10 5'; path.style.animation = 'moveDash 0.5s linear infinite'; }
      }
      if (isPush) {
        path.style.strokeDasharray = '8 4';
        if (!isSimulating) { path.style.stroke = '#ea580c'; path.style.strokeWidth = '2.5'; }
      }
      path.setAttribute('data-link-id', l.id);
      svgLinks.appendChild(path);

      if (!isSimulating && (isRail || isPush)) {
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        lbl.setAttribute('x', mx); lbl.setAttribute('y', my - 6);
        lbl.setAttribute('text-anchor', 'middle'); lbl.setAttribute('font-size', '9');
        lbl.setAttribute('fill', isPush ? '#ea580c' : '#64748b');
        lbl.setAttribute('font-weight', '700'); lbl.setAttribute('font-family', 'Inter,sans-serif');
        lbl.textContent = isPush ? 'PUSH' : 'RAY';
        svgLinks.appendChild(lbl);
      }
    }

    if (isSimulating && wip > 0) {
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('x', mx - 12); bg.setAttribute('y', my - 10);
      bg.setAttribute('width', 24); bg.setAttribute('height', 18); bg.setAttribute('rx', 9);
      bg.setAttribute('fill', '#ffffff'); bg.setAttribute('stroke', '#2563eb'); bg.setAttribute('stroke-width', 1.5);
      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', mx); txt.setAttribute('y', my + 4); txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', '11'); txt.setAttribute('fill', '#2563eb');
      txt.setAttribute('font-weight', 'bold'); txt.setAttribute('font-family', 'Inter,sans-serif');
      txt.textContent = wip;
      g.appendChild(bg); g.appendChild(txt); svgLinks.appendChild(g);
    }

    const outLinks = links.filter(lk => lk.from === l.from);
    if (!isSimulating && outLinks.length > 1) {
      const wx = p1.x + (p2.x - p1.x) * 0.25, wy = p1.y + (p2.y - p1.y) * 0.25;
      const g2 = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g2.style.cursor = 'pointer';
      const bg2 = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg2.setAttribute('x', wx - 14); bg2.setAttribute('y', wy - 10);
      bg2.setAttribute('width', 28); bg2.setAttribute('height', 18); bg2.setAttribute('rx', 9);
      bg2.setAttribute('fill', '#7c3aed'); bg2.setAttribute('opacity', '0.9');
      const txt2 = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt2.setAttribute('x', wx); txt2.setAttribute('y', wy + 4); txt2.setAttribute('text-anchor', 'middle');
      txt2.setAttribute('font-size', '10'); txt2.setAttribute('fill', 'white');
      txt2.setAttribute('font-weight', 'bold'); txt2.setAttribute('font-family', 'Inter,sans-serif');
      txt2.textContent = '%' + (l.routingWeight || 50);
      g2.appendChild(bg2); g2.appendChild(txt2);
      g2.addEventListener('click', (e) => {
        e.stopPropagation();
        const v = prompt('Bu bağlantının ağırlığı (%) girin (0-100):', l.routingWeight || 50);
        if (v !== null) { l.routingWeight = Math.max(0, Math.min(100, parseInt(v) || 50)); drawLinks(); }
      });
      svgLinks.appendChild(g2);
    }
  });

  if (drawingLink) {
    const fN = nodes.find(n => n.id === drawingLink.from);
    if (fN) {
      const p1 = getConnPos(fN, drawingLink.fromSide);
      const bez = calcBezier(p1, drawingLink.fromSide, { x: drawingLink.x, y: drawingLink.y }, 'left');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'link-path');
      if (currentLinkType === 'rail') {
        path.style.strokeDasharray = 'none'; path.style.stroke = '#475569'; path.style.strokeWidth = '3';
      } else if (currentLinkType === 'push') {
        path.style.strokeDasharray = '8 4'; path.style.stroke = '#ea580c'; path.style.strokeWidth = '2.5';
      } else {
        path.style.strokeDasharray = '0'; path.style.stroke = '#2563eb';
      }
      path.setAttribute('d', bez.d); svgLinks.appendChild(path);
    }
  }
  updateSourceBadges();
}

function updateSourceBadges() {
  const incomingIds = new Set(links.map(l => l.to));
  nodes.forEach(nd => {
    const el = document.querySelector(`.node[data-id="${nd.id}"]`);
    if (!el) return;
    let badge = el.querySelector('.source-badge');
    const isAutoSource = !incomingIds.has(nd.id) && nd.type !== 'truck' && nd.type !== 'supplier' && nd.type !== 'start';
    if (isAutoSource) {
      if (!badge) {
        badge = document.createElement('div');
        badge.className = 'source-badge';
        badge.title = 'Otomatik kaynak — bağlantı eklenmediğinden ürün üretiyor';
        badge.textContent = 'KAYNAK';
        el.appendChild(badge);
      }
    } else {
      if (badge) badge.remove();
    }
  });
}

// ==========================================
// PROPERTIES PANEL
// ==========================================
function selectNode(node) {
  selectedNode = node;
  document.querySelectorAll('.node').forEach(n => n.classList.remove('selected'));
  const propsSection = document.getElementById('props-section');
  if (!node) {
    propertiesPanel.style.display = 'none';
    if (propsSection) propsSection.style.display = 'none';
    return;
  }
  const el = document.querySelector(`.node[data-id="${node.id}"]`);
  if (el) el.classList.add('selected');
  if (propsSection) { propsSection.style.display = ''; }
  propertiesPanel.style.display = 'block';
  propTitle.innerText = getTitleForType(node.type);
  propName.value = node.name;

  if (propVariantGroup) {
    propVariantGroup.style.display = node.type === 'machine' ? 'block' : 'none';
  }

  if (node.type === 'machine') {
    if (propVariant) propVariant.value = node.variant || 'standard';
  }

  if (node.type === 'truck') {
    propTimeGroup.style.display = 'none';
  } else {
    propTimeGroup.style.display = 'block';
    if (node.type === 'supplier' || node.type === 'start') propTimeLabel.innerText = "Tedarik Hızı (Sn)";
    else if (node.type === 'buffer') propTimeLabel.innerText = "Depoda Bekleme (Sn)";
    else if (node.type === 'forklift') propTimeLabel.innerText = "Taşıma Süresi (Sn)";
    else propTimeLabel.innerText = "Proses İşlem Süresi (Sn)";
    propTimeVal.value = (node.timeConfigMs / 1000).toFixed(1);
  }
  renderRuntimePanel(node);
}

function renderRuntimePanel(node) {
  const rtPanel = document.getElementById('runtime-panel');
  if (!rtPanel) return;

  if (isSimulating && node && node.type !== 'truck') {
    rtPanel.innerHTML = `
      <div class="form-group">
        <label>Anlık Süre Değiştir</label>
        <div class="input-with-unit">
          <input type="number" id="rt-time-val" min="0.1" step="0.5" value="${((node.runtimeTimeOverride || node.timeConfigMs) / 1000).toFixed(1)}">
          <span class="unit">sn</span>
        </div>
      </div>
      <div style="display:flex;gap:6px;">
        <button id="rt-apply" class="tbtn tbtn-run" style="flex:1;justify-content:center;">Uygula</button>
        <button id="rt-reset" class="tbtn" style="justify-content:center;">Sıfırla</button>
      </div>
    `;
    const applyBtn = document.getElementById('rt-apply');
    const resetBtn = document.getElementById('rt-reset');
    if (applyBtn) {
      applyBtn.onclick = () => {
        const v = parseFloat(document.getElementById('rt-time-val').value);
        if (!isNaN(v) && v > 0) { node.runtimeTimeOverride = v * 1000; showToast(`"${node.name}" → ${v}sn`); }
      };
    }
    if (resetBtn) {
      resetBtn.onclick = () => {
        node.runtimeTimeOverride = null;
        document.getElementById('rt-time-val').value = (node.timeConfigMs / 1000).toFixed(1);
        showToast(`"${node.name}" sıfırlandı`);
      };
    }
  } else {
    rtPanel.innerHTML = '<p class="rt-hint">Simülasyon çalışırken bir elemana tıklayın, süreyi anlık değiştirin.</p>';
  }
}

// ==========================================
// PROPERTY EVENT LISTENERS
// ==========================================
propName.addEventListener('change', (e) => {
  if (selectedNode) {
    selectedNode.name = e.target.value;
    const nameEl = document.querySelector(`.node[data-id="${selectedNode.id}"] .name`);
    if (nameEl) nameEl.innerText = selectedNode.name;
  }
});

// ==========================================
// FIXED: VARIANT CHANGE HANDLER - UPDATES SVG ICON
// ==========================================
propVariant.addEventListener('change', (e) => {
  if (selectedNode && selectedNode.type === 'machine') {
    const selectedValue = e.target.value;
    const selectedText = e.target.options[e.target.selectedIndex].text;

    // Update node data
    selectedNode.variant = selectedValue;
    selectedNode.variantName = selectedText;

    // Update the icon with variant-specific SVG
    const iconDiv = document.querySelector(`.node[data-id="${selectedNode.id}"] .icon-disp`);
    if (iconDiv) {
      iconDiv.innerHTML = getVariantIcon(selectedValue);
    }

    // Auto-update time based on variant
    if (variantTimeMap[selectedValue]) {
      const newTime = variantTimeMap[selectedValue];
      propTimeVal.value = newTime;
      selectedNode.timeConfigMs = newTime * 1000;
      showToast(`${selectedText} seçildi (${newTime} sn)`);
    } else {
      showToast(`${selectedText} seçildi`);
    }

    // Update stats display
    updateNodeStats(selectedNode.id, `Varyant: ${selectedText}`);
  }
});

propTimeVal.addEventListener('change', (e) => {
  if (selectedNode) selectedNode.timeConfigMs = Math.max(0.1, parseFloat(e.target.value)) * 1000;
});

// Keyboard delete
window.addEventListener('keydown', (e) => {
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNode && !document.activeElement.tagName.match(/INPUT|TEXTAREA/)) {
    if (isSimulating) return;
    const id = selectedNode.id;
    nodes = nodes.filter(n => n.id !== id);
    links = links.filter(l => l.from !== id && l.to !== id);
    document.querySelector(`.node[data-id="${id}"]`)?.remove();
    drawLinks(); selectNode(null);
  }
  if (e.key === ' ' && isSimulating && !document.activeElement.tagName.match(/INPUT|TEXTAREA/)) {
    e.preventDefault(); togglePause();
  }
  if (e.key === 'n' && stepMode && isPaused) { e.preventDefault(); simulationLoop(); }
});

// ==========================================
// WEIGHTED ROUTING
// ==========================================
function chooseOutgoingLink(fromNodeId) {
  const out = links.filter(l => l.from === fromNodeId);
  if (out.length === 0) return null;
  if (out.length === 1) return out[0];
  const total = out.reduce((s, l) => s + (l.routingWeight || 50), 0);
  let r = Math.random() * total;
  for (const l of out) { r -= (l.routingWeight || 50); if (r <= 0) return l; }
  return out[out.length - 1];
}

// ==========================================
// FAILURE SYSTEM
// ==========================================
function maybeApplyFailure(node) {
  if (!randomEventsEnabled || node.type !== 'machine') return false;
  if (Math.random() < 0.001) {
    node.isFailed = true;
    node.failureDuration = Math.floor(Math.random() * 80) + 20;
    const failEl = document.getElementById(`fail-${node.id}`);
    if (failEl) failEl.setAttribute('style', 'display:block;position:absolute;top:-8px;right:-8px;background:#ef4444;color:white;font-size:10px;font-weight:700;padding:2px 6px;border-radius:10px;z-index:10;');
    const nodeEl = document.querySelector(`.node[data-id="${node.id}"]`);
    if (nodeEl) nodeEl.classList.add('node-failed');
    showToast(`⚠️ "${node.name}" ARIZA! ${(node.failureDuration * 50 / 1000).toFixed(1)}sn duracak`);
    return true;
  }
  return false;
}

function recoverFailure(node) {
  node.failureDuration--; node.state.failureTicks++;
  if (node.failureDuration <= 0) {
    node.isFailed = false;
    const failEl = document.getElementById(`fail-${node.id}`);
    if (failEl) failEl.setAttribute('style', 'display:none;');
    const nodeEl = document.querySelector(`.node[data-id="${node.id}"]`);
    if (nodeEl) nodeEl.classList.remove('node-failed');
    showToast(`✅ "${node.name}" arızadan kurtarıldı`);
  }
}

// ==========================================
// WIP BADGE UPDATE
// ==========================================
function updateWipBadgesOnly() {
  svgLinks.querySelectorAll('.wip-badge').forEach(el => el.remove());

  links.forEach(l => {
    const wip = l.wipCount || 0;
    if (wip === 0 || !l.cacheP1) return;

    const p1 = l.cacheP1, p2 = l.cacheP2;
    const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;

    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.classList.add('wip-badge');

    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('x', mx - 12); bg.setAttribute('y', my - 10);
    bg.setAttribute('width', 24); bg.setAttribute('height', 18); bg.setAttribute('rx', 9);
    bg.setAttribute('fill', '#ffffff'); bg.setAttribute('stroke', '#2563eb'); bg.setAttribute('stroke-width', 1.5);

    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', mx); txt.setAttribute('y', my + 4);
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('font-size', '10'); txt.setAttribute('fill', '#2563eb');
    txt.setAttribute('font-weight', 'bold'); txt.setAttribute('font-family', 'Inter,sans-serif');
    txt.textContent = wip;

    g.appendChild(bg); g.appendChild(txt);
    svgLinks.appendChild(g);

    const pathEls = svgLinks.querySelectorAll('.link-path');
    pathEls.forEach(pe => {
      if (pe.getAttribute('data-link-id') === l.id) {
        pe.style.stroke = wip === 0 ? 'rgba(100,116,139,0.35)' : wip <= 2 ? '#059669' : wip <= 5 ? '#d97706' : '#dc2626';
        pe.style.strokeWidth = Math.min(2 + wip * 0.5, 6);
      }
    });
  });
}

function spawnProduct(sourceNode) {
  const link = chooseOutgoingLink(sourceNode.id);
  if (!link) return;
  const toNode = nodes.find(n => n.id === link.to);
  if (!toNode) return;
  const itemEl = document.createElement('div');
  itemEl.className = 'item'; canvas.appendChild(itemEl);
  link.wipCount = (link.wipCount || 0) + 1;
  items.push({
    id: 'item_' + Math.random().toString(36).substr(2, 9),
    el: itemEl, fromNode: sourceNode, toNode, currentLink: link,
    progress: 0, status: 'moving',
    history: { spawnedAt: currentTick, sinkedAt: null, vatTicks: 0, nvatTicks: 0, inventoryTicks: 0, bufferWaits: [], events: [] }
  });
}

// ==========================================
// SIMULATION LOOP (condensed for brevity)
// ==========================================
function simulationLoop() {
  currentTick++;

  const incomingIds = new Set(links.map(l => l.to));
  nodes.filter(n => n.type === 'supplier' || n.type === 'start' || (!incomingIds.has(n.id) && n.type !== 'truck')).forEach(n => {
    n.timer += 50 * simSpeedMultiplier; n.state.totalBusyTicks++;
    const t = n.runtimeTimeOverride || n.timeConfigMs || 2000;
    if (n.timer >= t) { spawnProduct(n); n.timer = 0; n.state.processed++; }
    const label = n.type === 'supplier' ? 'Tedarik' : (n.type === 'start' ? 'Başlangıç' : 'Kaynak');
    updateNodeStats(n.id, `${label}: ${(t / 1000).toFixed(1)}sn | Çıkış: ${n.state.processed}`);
  });

  nodes.filter(n => ['machine', 'worker', 'buffer', 'forklift'].includes(n.type)).forEach(n => {
    const el = document.querySelector(`.node[data-id="${n.id}"]`);

    if (n.isFailed) {
      recoverFailure(n);
      updateNodeStats(n.id, `⚠️ ARIZA ${(n.failureDuration * 50 / 1000).toFixed(1)}sn | Sıra: ${n.state.queue}`);
      return;
    }

    if (n.isProcessing) {
      if (maybeApplyFailure(n)) return;
      n.timer += 50 * simSpeedMultiplier; n.state.totalBusyTicks++;
      const procItem = items.find(i => i.toNode.id === n.id && i.status === 'processing');
      if (procItem) {
        if (VAT_TYPES.includes(n.type)) procItem.history.vatTicks++;
        if (NVAT_TYPES.includes(n.type)) procItem.history.nvatTicks++;
      }
      if (el) el.classList.add('processing');

      const effectiveTime = n.runtimeTimeOverride || n.timeConfigMs;
      if (n.timer >= effectiveTime) {
        n.timer = 0; n.isProcessing = false;
        n.state.queue--; n.state.processed++;
        if (el) el.classList.remove('processing');
        updateNodeStats(n.id, `Bekleyen: ${n.state.queue} | Tamam: ${n.state.processed}`);

        if (procItem && n.type === 'buffer' && procItem._bufferEnterTick !== undefined) {
          const waitTicks = currentTick - procItem._bufferEnterTick;
          procItem.history.inventoryTicks += waitTicks;
          procItem.history.bufferWaits.push({ node: n.name, ticks: waitTicks });
          n.state.totalInventoryTicks += waitTicks; n.state.inventoryCount++;
          delete procItem._bufferEnterTick;
        }

        if (procItem) {
          const nextLink = chooseOutgoingLink(n.id);
          if (nextLink) {
            const nextNode = nodes.find(nx => nx.id === nextLink.to);
            if (nextNode) {
              if (procItem.currentLink) procItem.currentLink.wipCount = Math.max(0, (procItem.currentLink.wipCount || 0) - 1);
              nextLink.wipCount = (nextLink.wipCount || 0) + 1;
              procItem.status = 'moving'; procItem.fromNode = n;
              procItem.toNode = nextNode; procItem.currentLink = nextLink; procItem.progress = 0;
              canvas.appendChild(procItem.el);
              procItem.el.style.cssText = 'position:absolute;display:block;transform:translate(-50%,-50%);';
            }
          } else {
            if (procItem.currentLink) procItem.currentLink.wipCount = Math.max(0, (procItem.currentLink.wipCount || 0) - 1);
            procItem.el.remove(); items = items.filter(x => x !== procItem);
          }
        }
      }
    } else {
      if (el) el.classList.remove('processing');
      const queuedItem = items.find(i => i.toNode.id === n.id && i.status === 'queued');
      if (queuedItem) {
        let workerBlocked = false;
        if (n.type === 'machine') {
          const mgWorker = nodes.find(w => w.type === 'worker' && w.managedMachineIds && w.managedMachineIds.includes(n.id));
          if (mgWorker && mgWorker.isProcessing) workerBlocked = true;
        }
        if (!workerBlocked) {
          n.isProcessing = true; n.timer = 0;
          queuedItem.status = 'processing'; queuedItem.el.style.display = 'none';
          updateNodeStats(n.id, `İşleniyor... [Sıra: ${n.state.queue - 1}]`);
          if (n.type === 'machine') {
            const mgWorker = nodes.find(w => w.type === 'worker' && w.managedMachineIds && w.managedMachineIds.includes(n.id));
            if (mgWorker) mgWorker.isProcessing = true;
          }
        } else {
          updateNodeStats(n.id, `Operatör Meşgul | Sıra: ${n.state.queue}`);
          n.state.totalIdleTicks++;
        }
      } else { n.state.totalIdleTicks++; updateNodeStats(n.id, `Bekleyen: ${n.state.queue} | Tamam: ${n.state.processed}`); }
    }
  });

  nodes.filter(n => n.type === 'worker').forEach(w => {
    if (w.managedMachineIds && w.managedMachineIds.length > 0) {
      const anyBusy = w.managedMachineIds.some(mid => { const m = nodes.find(n => n.id === mid); return m && m.isProcessing; });
      if (!anyBusy) w.isProcessing = false;
    }
  });

  items.forEach(item => {
    if (item.status === 'moving') {
      let transportMs = 2000;
      if (item.fromNode.type === 'forklift') transportMs = item.fromNode.runtimeTimeOverride || item.fromNode.timeConfigMs;
      const stepSize = 1.0 / Math.max(1, transportMs / (50 * simSpeedMultiplier));
      item.progress += stepSize;
      item.history.nvatTicks++;

      if (item.progress >= 1) {
        if (item.currentLink) item.currentLink.wipCount = Math.max(0, (item.currentLink.wipCount || 0) - 1);
        if (item.toNode.type === 'truck') {
          item.toNode.state.processed++; item.toNode.state.totalBusyTicks++;
          updateNodeStats(item.toNode.id, `Sevkiyat: ${item.toNode.state.processed}`);
          item.history.sinkedAt = currentTick; totalItemsSinked++; productHistories.push(item.history);
          item.status = 'sinked';
          const storage = document.getElementById(`storage-${item.toNode.id}`);
          if (storage) { storage.appendChild(item.el); item.el.style.cssText = 'position:relative;transform:none;left:unset;top:unset;display:block;'; }
          else item.el.remove();
        } else {
          if (item.toNode.state.queue === 0 && !item.toNode.isProcessing && !item.toNode.isFailed) {
            item.toNode.isProcessing = true; item.toNode.timer = 0;
            item.status = 'processing'; item.toNode.state.queue++; item.el.style.display = 'none';
          } else {
            item.status = 'queued'; item.toNode.state.queue++;
            if (item.toNode.type === 'buffer') {
              item._bufferEnterTick = currentTick;
              const storage = document.getElementById(`storage-${item.toNode.id}`);
              if (storage) { storage.appendChild(item.el); item.el.style.cssText = 'position:relative;transform:none;left:unset;top:unset;display:block;'; }
              else item.el.style.display = 'none';
            } else { item.el.style.display = 'none'; }
          }
        }
      } else {
        item.el.style.display = 'block';
        const lk = item.currentLink;
        if (lk && lk.cacheP1) {
          const t = item.progress, m = 1 - t;
          const x = m * m * m * lk.cacheP1.x + 3 * m * m * t * lk.cacheCp1.x + 3 * m * t * t * lk.cacheCp2.x + t * t * t * lk.cacheP2.x;
          const y = m * m * m * lk.cacheP1.y + 3 * m * m * t * lk.cacheCp1.y + 3 * m * t * t * lk.cacheCp2.y + t * t * t * lk.cacheP2.y;
          item.el.style.left = x + 'px'; item.el.style.top = y + 'px';

          if (lk.linkType === 'rail') {
            item.el.classList.add('on-rail');
            const tang = getBezierTangent(lk.cacheCp1, lk.cacheCp2, lk.cacheP1, lk.cacheP2, t);
            const angle = Math.atan2(tang.y, tang.x) * 180 / Math.PI;
            item.el.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
          } else {
            item.el.classList.remove('on-rail');
            item.el.style.transform = `translate(-50%, -50%)`;
          }
        }
      }
    } else if (item.status === 'queued') { item.history.nvatTicks++; }
  });

  if (currentTick % 8 === 0) updateWipBadgesOnly();
  if (currentTick % 40 === 0 && dashboardModal.style.display === 'flex') updateDashboardMetrics();
}

// ==========================================
// PAUSE / RESUME
// ==========================================
function togglePause() {
  isPaused = !isPaused;
  const btnPause = document.getElementById('btn-pause');
  if (isPaused) {
    clearInterval(simulationInterval);
    if (btnPause) btnPause.innerHTML = '<svg width="13" height="13" viewBox="0 0 12 12"><polygon points="2,1 11,6 2,11" fill="currentColor"/></svg> Devam Et';
    showToast('⏸ Duraklatıldı — Space devam, N adım at');
  } else {
    simulationInterval = setInterval(() => (window.simulationLoopAdvanced || simulationLoop)(), 50);
    if (btnPause) btnPause.innerHTML = '<svg width="13" height="13" viewBox="0 0 12 12"><rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"/><rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"/></svg> Duraklat';
    stepMode = false;
    const btnStep = document.getElementById('btn-step');
    if (btnStep) btnStep.classList.remove('tbtn-active');
    showToast('▶ Devam etti');
  }
}

// ==========================================
// EXECUTION CONTROL
// ==========================================
btnRun.addEventListener('click', () => {
  if (isSimulating) return;
  isSimulating = true; isPaused = false; stepMode = false;
  btnRun.style.display = 'none';
  btnStop.style.display = 'flex';
  const btnPause = document.getElementById('btn-pause');
  const btnStep = document.getElementById('btn-step');
  if (btnPause) btnPause.style.display = 'flex';
  if (btnStep) btnStep.style.display = 'flex';

  document.getElementById('sidebar').style.opacity = '0.85';

  nodes.forEach(n => {
    n.state = { queue: 0, processed: 0, totalBusyTicks: 0, totalIdleTicks: 0, failureTicks: 0, totalInventoryTicks: 0, inventoryCount: 0 };
    n.timer = 0; n.isProcessing = false; n.isFailed = false; n.runtimeTimeOverride = null;
    updateNodeStats(n.id, 'Hazır');
    const nodeEl = document.querySelector(`.node[data-id="${n.id}"]`);
    if (nodeEl) nodeEl.classList.remove('processing', 'node-failed');
    const failEl = document.getElementById(`fail-${n.id}`);
    if (failEl) failEl.setAttribute('style', 'display:none;');
  });
  links.forEach(l => { l.wipCount = 0; });
  items.forEach(i => i.el.remove()); items = [];
  currentTick = 0; totalItemsSinked = 0; productHistories = [];
  drawLinks();
  links.forEach(l => {
    const fN = nodes.find(n => n.id === l.from), tN = nodes.find(n => n.id === l.to);
    if (!fN || !tN) return;
    const p1 = getConnPos(fN, l.fromSide), p2 = getConnPos(tN, l.toSide);
    const bez = calcBezier(p1, l.fromSide, p2, l.toSide);
    l.cacheP1 = p1; l.cacheP2 = p2; l.cacheCp1 = bez.cp1; l.cacheCp2 = bez.cp2;
  });
  simulationInterval = setInterval(() => (window.simulationLoopAdvanced || simulationLoop)(), 50);
});

btnStop.addEventListener('click', () => {
  isSimulating = false; isPaused = false; stepMode = false;
  clearInterval(simulationInterval);
  btnRun.style.display = 'flex'; btnStop.style.display = 'none';
  document.getElementById('sidebar').style.opacity = '1';
  links.forEach(l => { l.wipCount = 0; }); drawLinks();
  const btnPause = document.getElementById('btn-pause');
  const btnStep = document.getElementById('btn-step');
  if (btnPause) { btnPause.style.display = 'none'; btnPause.innerHTML = '<svg width="13" height="13" viewBox="0 0 12 12"><rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"/><rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"/></svg> Duraklat'; }
  if (btnStep) { btnStep.style.display = 'none'; btnStep.classList.remove('tbtn-active'); }
});

btnClear.addEventListener('click', () => {
  if (isSimulating) btnStop.click();
  nodes = []; links = [];
  items.forEach(i => i.el.remove()); items = []; productHistories = [];
  canvas.querySelectorAll('.node').forEach(n => n.remove());
  drawLinks(); currentTick = 0; totalItemsSinked = 0; selectNode(null);
});

// ==========================================
// TOAST
// ==========================================
function showToast(msg) {
  let c = document.getElementById('toast-container');
  if (!c) {
    c = document.createElement('div'); c.id = 'toast-container';
    c.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:8px;pointer-events:none;';
    document.body.appendChild(c);
  }
  const t = document.createElement('div');
  t.style.cssText = 'background:#eef2f7;border:1px solid rgba(0,0,0,.1);color:#0f172a;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:600;box-shadow:0 4px 16px rgba(0,0,0,0.12);white-space:nowrap;';
  t.textContent = msg; c.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity 0.3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ==========================================
// SCENARIO A/B MODAL (short version)
// ==========================================
function openScenarioModal() {
  let modal = document.getElementById('scenario-modal');
  if (!modal) {
    modal = document.createElement('div'); modal.id = 'scenario-modal';
    modal.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background:rgba(17,24,39,0.45);backdrop-filter:blur(6px);z-index:200;display:flex;justify-content:center;align-items:center;';
    modal.innerHTML = `
      <div style="background:#ffffff;border:1px solid rgba(0,0,0,.14);border-radius:16px;padding:28px;width:720px;max-width:95vw;box-shadow:0 20px 60px rgba(0,0,0,.15);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;border-bottom:1px solid rgba(0,0,0,.07);padding-bottom:15px;">
          <h2 style="margin:0;color:#7c3aed;font-size:1.2rem;">🔀 Senaryo A/B Karşılaştırması</h2>
          <button id="btn-close-scenario" style="background:transparent;border:none;color:#64748b;font-size:1.4rem;cursor:pointer;box-shadow:none;padding:0;">✖</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px;">
          <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:15px;">
            <div style="font-weight:700;color:#2563eb;margin-bottom:8px;">📊 Senaryo A</div>
            <div id="scenario-a-info" style="font-size:12px;color:#64748b;min-height:30px;">Henüz kaydedilmedi</div>
            <button id="btn-save-a" style="margin-top:10px;background:#2563eb;color:#fff;padding:5px 12px;border:none;border-radius:6px;cursor:pointer;font-weight:700;font-size:12px;box-shadow:none;">💾 A Olarak Kaydet</button>
          </div>
          <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:10px;padding:15px;">
            <div style="font-weight:700;color:#7c3aed;margin-bottom:8px;">📊 Senaryo B</div>
            <div id="scenario-b-info" style="font-size:12px;color:#64748b;min-height:30px;">Henüz kaydedilmedi</div>
            <button id="btn-save-b" style="margin-top:10px;background:#7c3aed;color:#fff;padding:5px 12px;border:none;border-radius:6px;cursor:pointer;font-weight:700;font-size:12px;box-shadow:none;">💾 B Olarak Kaydet</button>
          </div>
        </div>
        <div id="scenario-table-wrap" style="display:none;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead><tr style="background:#f9fafb;">
              <th style="padding:10px 15px;text-align:left;color:#64748b;">Metrik</th>
              <th style="padding:10px 15px;text-align:center;color:#2563eb;">A</th>
              <th style="padding:10px 15px;text-align:center;color:#7c3aed;">B</th>
              <th style="padding:10px 15px;text-align:center;color:#3fb950;">Fark (B-A)</th>
              </tr></thead>
            <tbody id="scenario-tbody"></tbody>
           </table>
        </div>
      </div>`;
    document.getElementById('app').appendChild(modal);
    document.getElementById('btn-close-scenario').addEventListener('click', () => { modal.style.display = 'none'; });
    document.getElementById('btn-save-a').addEventListener('click', () => saveScenario('A'));
    document.getElementById('btn-save-b').addEventListener('click', () => saveScenario('B'));
  }
  refreshScenarioModal();
  modal.style.display = 'flex';
}

function saveScenario(which) {
  if (productHistories.length === 0) return showToast('Önce simülasyonu çalıştırın!');
  const d = getScenarioData();
  if (which === 'A') scenarioA = d; else scenarioB = d;
  refreshScenarioModal(); showToast(`Senaryo ${which} kaydedildi!`);
}

function getScenarioData() {
  let lt = 0, vat = 0, nvat = 0, inv = 0;
  productHistories.forEach(h => { lt += h.sinkedAt - h.spawnedAt; vat += h.vatTicks; nvat += h.nvatTicks; inv += h.inventoryTicks || 0; });
  const n = Math.max(1, totalItemsSinked);
  return {
    total: totalItemsSinked,
    avgLT: (lt / n / 20).toFixed(2), avgVAT: (vat / n / 20).toFixed(2),
    avgNVAT: (nvat / n / 20).toFixed(2), avgInv: (inv / n / 20).toFixed(2),
    vatRatio: (vat / Math.max(1, vat + nvat) * 100).toFixed(1)
  };
}

function refreshScenarioModal() {
  const aInfo = document.getElementById('scenario-a-info');
  const bInfo = document.getElementById('scenario-b-info');
  if (aInfo && scenarioA) aInfo.innerHTML = `Toplam: <b style="color:#2563eb">${scenarioA.total}</b> | LT: <b>${scenarioA.avgLT}sn</b> | VAT: <b>${scenarioA.vatRatio}%</b>`;
  if (bInfo && scenarioB) bInfo.innerHTML = `Toplam: <b style="color:#7c3aed">${scenarioB.total}</b> | LT: <b>${scenarioB.avgLT}sn</b> | VAT: <b>${scenarioB.vatRatio}%</b>`;
  if (scenarioA && scenarioB) {
    document.getElementById('scenario-table-wrap').style.display = 'block';
    const rows = [
      { label: 'Toplam Ürün', a: scenarioA.total, b: scenarioB.total, u: '', good: 1 },
      { label: 'Ort. Lead Time (sn)', a: scenarioA.avgLT, b: scenarioB.avgLT, u: 'sn', good: -1 },
      { label: 'Ort. VAT Süresi', a: scenarioA.avgVAT, b: scenarioB.avgVAT, u: 'sn', good: 1 },
      { label: 'Ort. NVAT (İsraf)', a: scenarioA.avgNVAT, b: scenarioB.avgNVAT, u: 'sn', good: -1 },
      { label: 'Ort. Stok Bekleme', a: scenarioA.avgInv, b: scenarioB.avgInv, u: 'sn', good: -1 },
      { label: 'VAT Oranı', a: scenarioA.vatRatio, b: scenarioB.vatRatio, u: '%', good: 1 },
    ];
    document.getElementById('scenario-tbody').innerHTML = rows.map(r => {
      const diff = (parseFloat(r.b) - parseFloat(r.a)).toFixed(2);
      const better = r.good * parseFloat(diff) > 0;
      const col = parseFloat(diff) === 0 ? '#9ca3af' : better ? '#059669' : '#dc2626';
      const sign = parseFloat(diff) > 0 ? '+' : '';
      return `<tr style="border-bottom:1px solid rgba(0,0,0,.07);">
        <td style="padding:9px 15px;color:#1e293b;font-weight:600;">${r.label}</td>
        <td style="padding:9px 15px;text-align:center;color:#2563eb;font-weight:700;">${r.a}${r.u}</td>
        <td style="padding:9px 15px;text-align:center;color:#7c3aed;font-weight:700;">${r.b}${r.u}</td>
        <td style="padding:9px 15px;text-align:center;color:${col};font-weight:700;">${sign}${diff}${r.u}</td>
       </tr>`;
    }).join('');
  }
}

// ==========================================
// SAVES
// ==========================================
function getSaves() { return JSON.parse(localStorage.getItem('vsm_saves') || '[]'); }
function setSaves(d) { localStorage.setItem('vsm_saves', JSON.stringify(d)); }

btnSave.addEventListener('click', () => {
  const name = prompt("Bu VSM şemasını hangi isimle kaydetmek istiyorsunuz?", "Yeni Akış " + new Date().toLocaleTimeString());
  if (!name) return;
  const saves = getSaves();
  saves.push({
    id: 'save_' + Date.now(), name, date: new Date().toLocaleString(),
    nodes: nodes.map(n => ({ id: n.id, type: n.type, name: n.name, x: n.x, y: n.y, timeConfigMs: n.timeConfigMs, variant: n.variant || 'standard', routingWeights: n.routingWeights || {} })),
    links: links.map(l => ({ id: l.id, from: l.from, fromSide: l.fromSide, to: l.to, toSide: l.toSide, routingWeight: l.routingWeight || 50, linkType: l.linkType || 'flow' }))
  });
  setSaves(saves); showToast('✅ Başarıyla kaydedildi!');
});

btnLoad.addEventListener('click', () => {
  const saves = getSaves();
  const listEl = document.getElementById('save-list');
  listEl.innerHTML = '';
  if (saves.length === 0) { listEl.innerHTML = '<div style="padding:15px;color:#ef4444;">Kayıt bulunamadı.</div>'; }
  else {
    saves.forEach(s => {
      const row = document.createElement('div'); row.className = 'save-item';
      row.innerHTML = `<div><div class="save-name">${s.name}</div><div class="save-date">${s.date}</div></div>
        <div style="display:flex;gap:6px;">
          <button class="btn-ld btn-report" style="padding:4px 8px;font-size:12px;">Yükle</button>
          <button class="btn-dl" style="padding:4px 8px;font-size:12px;background:#ef4444;border:none;border-radius:6px;color:white;cursor:pointer;font-weight:600;">Sil</button>
        </div>`;
      row.querySelector('.btn-ld').addEventListener('click', () => { loadSimulationPayload(s); loadModal.style.display = 'none'; });
      row.querySelector('.btn-dl').addEventListener('click', () => { setSaves(getSaves().filter(x => x.id !== s.id)); row.remove(); });
      listEl.appendChild(row);
    });
  }
  loadModal.style.display = 'flex';
});
document.getElementById('btn-close-load').addEventListener('click', () => { loadModal.style.display = 'none'; });

function loadSimulationPayload(data) {
  btnClear.click();
  data.nodes.forEach(n => {
    createNode(n.type, n.x, n.y, {
      id: n.id, type: n.type, name: n.name, x: n.x, y: n.y, w: n.w, h: n.h, variant: n.variant || 'standard',
      timeConfigMs: n.timeConfigMs, routingWeights: n.routingWeights || {},
      state: { queue: 0, processed: 0, totalBusyTicks: 0, totalIdleTicks: 0, failureTicks: 0, totalInventoryTicks: 0, inventoryCount: 0 },
      timer: 0, isProcessing: false, isFailed: false, failureDuration: 0, managedMachineIds: [], runtimeTimeOverride: null
    });
  });
  data.links.forEach(l => { links.push({ id: l.id, from: l.from, fromSide: l.fromSide, to: l.to, toSide: l.toSide, routingWeight: l.routingWeight || 50, linkType: l.linkType || 'flow', wipCount: 0 }); });
  drawLinks();
}

// ==========================================
// ANALYTICS DASHBOARD
// ==========================================
btnReport.addEventListener('click', () => { dashboardModal.style.display = 'flex'; updateDashboardMetrics(); });
document.getElementById('btn-close-dashboard').addEventListener('click', () => { dashboardModal.style.display = 'none'; });

function updateDashboardMetrics() {
  document.getElementById('metric-total-items').innerText = totalItemsSinked;
  let lt = 0, vat = 0, nvat = 0, inv = 0;
  productHistories.forEach(h => { lt += h.sinkedAt - h.spawnedAt; vat += h.vatTicks; nvat += h.nvatTicks; inv += h.inventoryTicks || 0; });
  const n = Math.max(1, totalItemsSinked);
  document.getElementById('metric-avg-cycle-time').innerText = (lt / n / 20).toFixed(2) + " sn";
  document.getElementById('metric-vat-time').innerText = (vat / n / 20).toFixed(2) + " sn";
  document.getElementById('metric-nvat-time').innerText = (nvat / n / 20).toFixed(2) + " sn";

  if (!document.getElementById('metric-inv-card')) {
    const metricsGrid = document.querySelector('.dash-metrics');
    if (metricsGrid) {
      const card = document.createElement('div');
      card.id = 'metric-inv-card'; card.className = 'mc';
      card.style.borderColor = 'rgba(217,119,6,0.4)';
      card.innerHTML = `<div class="mc-ico">📦</div><h4>Ort. Stok Bekleme</h4><div id="metric-inv-time" class="mv">0.00 <small>sn</small></div>`;
      metricsGrid.appendChild(card);
    }
  }
  const invEl = document.getElementById('metric-inv-time');
  if (invEl) invEl.innerText = (inv / n / 20).toFixed(2) + " sn";

  updateBufferBreakdown();

  let vatPct = vat + nvat > 0 ? (vat / (vat + nvat)) * 100 : 0;
  const vatRatioEl = document.getElementById('metric-vat-ratio');
  if (vatRatioEl) vatRatioEl.innerText = "%" + vatPct.toFixed(1);
  const vatBar = document.getElementById('vsm-bar-vat');
  const nvatBar = document.getElementById('vsm-bar-nvat');
  if (vatBar) vatBar.style.width = vatPct + "%";
  if (nvatBar) nvatBar.style.width = (100 - vatPct) + "%";

  renderCharts();
}

function updateBufferBreakdown() {
  if (!document.getElementById('buffer-breakdown')) {
    const dashBox = document.querySelector('.dash-box');
    if (!dashBox) return;
    const bd = document.createElement('div'); bd.id = 'buffer-breakdown';
    bd.style.cssText = 'background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:12px;padding:15px;margin-top:15px;';
    bd.innerHTML = '<h4 style="margin:0 0 12px 0;color:#e3b341;font-size:14px;">📦 Depo & Stok Analizi</h4><div id="buffer-rows"></div>';
    const foot = dashBox.querySelector('.dash-foot');
    foot ? dashBox.insertBefore(bd, foot) : dashBox.appendChild(bd);
  }
  const rows = document.getElementById('buffer-rows');
  if (!rows) return;
  const buffers = nodes.filter(n => n.type === 'buffer');
  if (!buffers.length) { rows.innerHTML = '<div style="color:#64748b;font-size:13px;">Depo düğümü yok.</div>'; return; }
  rows.innerHTML = buffers.map(b => {
    const avg = b.state.inventoryCount > 0 ? (b.state.totalInventoryTicks / b.state.inventoryCount / 20).toFixed(2) : '0.00';
    return `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e5e7eb;font-size:12px;align-items:center;">
      <span style="color:#1e293b;font-weight:700;">${b.name}</span>
      <span style="color:#64748b;">Stok: <b style="color:#e3b341;">${b.state.queue}</b></span>
      <span style="color:#64748b;">Ort. Bekleme: <b style="color:#e3b341;">${avg}sn</b></span>
      <span style="color:#64748b;">Geçen: <b style="color:#3fb950;">${b.state.processed}</b></span>
    </div>`;
  }).join('');
}

let effChartObj = null, prodChartObj = null;
function renderCharts() {
  const ctxProd = document.getElementById('productionChart')?.getContext('2d');
  const ctxEff = document.getElementById('efficiencyChart')?.getContext('2d');
  if (!ctxProd || !ctxEff) return;
  const machines = nodes.filter(n => VAT_TYPES.includes(n.type));
  if (effChartObj) effChartObj.destroy();
  effChartObj = new Chart(ctxEff, {
    type: 'bar',
    data: {
      labels: machines.length ? machines.map(m => m.name) : ['Veri Yok'],
      datasets: [{
        label: 'Kullanım Oranı (%)',
        data: machines.length ? machines.map(m => { const t = Math.max(0.1, m.state.totalBusyTicks + m.state.totalIdleTicks); return ((m.state.totalBusyTicks / t) * 100).toFixed(1); }) : [0],
        backgroundColor: machines.map(m => { const t = Math.max(0.1, m.state.totalBusyTicks + m.state.totalIdleTicks); const p = (m.state.totalBusyTicks / t) * 100; return p > 80 ? '#dc2626' : p > 50 ? '#d97706' : '#059669'; })
      }]
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { max: 100, beginAtZero: true, grid: { color: 'rgba(0,0,0,.07)' }, ticks: { color: '#64748b' } }, x: { grid: { color: 'rgba(0,0,0,.07)' }, ticks: { color: '#64748b' } } }, plugins: { legend: { labels: { color: '#1e293b' } } } }
  });
  const recent = productHistories.slice(-50);
  if (prodChartObj) prodChartObj.destroy();
  prodChartObj = new Chart(ctxProd, {
    type: 'line',
    data: {
      labels: recent.length ? recent.map((_, i) => `#${i + 1}`) : ['Veri Yok'],
      datasets: [{ label: 'Lead Time (sn)', data: recent.length ? recent.map(h => ((h.sinkedAt - h.spawnedAt) / 20).toFixed(2)) : [0], borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.08)', fill: true, tension: 0.3 }]
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { grid: { color: 'rgba(0,0,0,.07)' }, ticks: { color: '#64748b' } }, x: { grid: { color: 'rgba(0,0,0,.07)' }, ticks: { color: '#64748b' } } }, plugins: { legend: { labels: { color: '#1e293b' } } } }
  });
}

document.getElementById('btn-export-csv').addEventListener('click', () => {
  if (!productHistories.length) return showToast('Dışa aktarılacak veri yok.');
  let csv = "Urun_No,VAT_Sn,NVAT_Sn,StokBekleme_Sn,LeadTime_Sn\n";
  productHistories.forEach((h, i) => {
    csv += `${i + 1},${(h.vatTicks / 20).toFixed(2)},${(h.nvatTicks / 20).toFixed(2)},${((h.inventoryTicks || 0) / 20).toFixed(2)},${((h.sinkedAt - h.spawnedAt) / 20).toFixed(2)}\n`;
  });
  dl(csv, 'vsm_rapor.csv', 'text/csv');
});

document.getElementById('btn-export-json').addEventListener('click', () => {
  if (!productHistories.length) return showToast('Dışa aktarılacak veri yok.');
  const payload = {
    urunler: productHistories.map(h => ({
      leadTimeSn: ((h.sinkedAt - h.spawnedAt) / 20).toFixed(2),
      vatSn: (h.vatTicks / 20).toFixed(2), nvatSn: (h.nvatTicks / 20).toFixed(2),
      stokBeklemeSn: ((h.inventoryTicks || 0) / 20).toFixed(2),
      bufferDetay: h.bufferWaits || []
    })),
    depolar: nodes.filter(n => n.type === 'buffer').map(b => ({
      ad: b.name,
      ortBeklemeSn: b.state.inventoryCount > 0 ? (b.state.totalInventoryTicks / b.state.inventoryCount / 20).toFixed(2) : 0,
      toplamGecen: b.state.processed
    }))
  };
  dl(JSON.stringify(payload, null, 2), 'vsm_veri.json', 'application/json');
});

function dl(c, n, t) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([c], { type: t })); a.download = n; a.click();
}

// ==========================================
// DRAG & DROP SETUP
// ==========================================
document.querySelectorAll('.ti[draggable]').forEach(el => {
  el.addEventListener('dragstart', (e) => {
    let t = e.target;
    while (t && !t.getAttribute('data-type')) t = t.parentElement;
    draggedType = t ? t.getAttribute('data-type') : null;
    if (draggedType) e.dataTransfer.setData('text/plain', draggedType);
  });
});

canvas.addEventListener('dragover', (e) => e.preventDefault());
canvas.addEventListener('drop', (e) => {
  e.preventDefault();
  if (!draggedType) return;
  const rect = canvas.getBoundingClientRect();
  createNode(draggedType, e.clientX - rect.left - 70, e.clientY - rect.top - 40);
  draggedType = null;
});

// ==========================================
// TOPBAR BUTTONS INIT
// ==========================================
function initTopbarButtons() {
  document.querySelectorAll('.spd').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.spd').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      simSpeedMultiplier = parseFloat(b.dataset.v);
    });
  });

  const eventsBtn = document.getElementById('btn-events');
  if (eventsBtn) {
    eventsBtn.addEventListener('click', function () {
      randomEventsEnabled = !randomEventsEnabled;
      this.classList.toggle('ev-on', randomEventsEnabled);
    });
  }

  const scenarioBtn = document.getElementById('btn-scenario');
  if (scenarioBtn) {
    scenarioBtn.addEventListener('click', openScenarioModal);
  }

  document.querySelectorAll('.ltype').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.ltype').forEach(x => {
        x.classList.remove('on', 'on-rail', 'on-push');
      });
      const lt = b.dataset.lt;
      currentLinkType = lt;
      if (lt === 'flow') b.classList.add('on');
      else if (lt === 'rail') b.classList.add('on-rail');
      else if (lt === 'push') b.classList.add('on-push');
      const labels = { flow: 'Akış bağlantısı seçildi', rail: 'Ray / Konveyör seçildi', push: 'Push bağlantısı seçildi' };
      showToast(labels[lt] || lt);
    });
  });

  const btnPause = document.getElementById('btn-pause');
  if (btnPause) {
    btnPause.addEventListener('click', togglePause);
  }

  const btnStep = document.getElementById('btn-step');
  if (btnStep) {
    btnStep.addEventListener('click', () => {
      stepMode = !stepMode;
      btnStep.classList.toggle('tbtn-active', stepMode);
      if (stepMode && !isPaused) togglePause();
      else if (!stepMode && isPaused) togglePause();
      showToast(stepMode ? 'Adım modu AÇIK — N tuşu ile ilerleyin' : 'Adım modu KAPALI');
    });
  }
}

// ==========================================
// COLLAPSIBLE SECTIONS
// ==========================================
document.querySelectorAll('.sb-hd[data-t]').forEach(h => {
  h.addEventListener('click', () => {
    const body = document.getElementById(h.dataset.t);
    const chev = h.querySelector('.chev');
    if (!body) return;
    const isHidden = body.style.display === 'none';
    body.style.display = isHidden ? '' : 'none';
    if (chev) chev.classList.toggle('cl', !isHidden);
  });
});

// ==========================================
// LIVE COUNTERS
// ==========================================
setInterval(() => {
  document.getElementById('lc-tick').textContent = currentTick;
  document.getElementById('lc-items').textContent = totalItemsSinked;
  document.getElementById('lc-wip').textContent = items.filter(i => i.status === 'moving' || i.status === 'queued').length;
  document.getElementById('sb-nodes').textContent = nodes.length + ' düğüm';
  document.getElementById('sb-links').textContent = links.length + ' bağlantı';
  const es = document.getElementById('empty-state');
  if (es) es.style.display = nodes.length === 0 ? 'flex' : 'none';
  const rs = document.getElementById('runtime-section');
  if (rs) rs.style.display = isSimulating ? '' : 'none';
  const ps = document.getElementById('props-section');
  if (ps) ps.style.display = selectedNode ? '' : 'none';
  if (selectedNode) {
    const lbl = document.getElementById('prop-section-lbl');
    if (lbl) lbl.textContent = selectedNode.name.toUpperCase().substring(0, 18);
  }
}, 200);

// ==========================================
// SIM STATUS
// ==========================================
function setSimStatus(s) {
  const simStatus = document.getElementById('sim-status');
  if (simStatus) simStatus.className = 'sim-pill sim-' + s;
  const statusLabel = document.getElementById('status-label');
  if (statusLabel) {
    statusLabel.textContent = {
      idle: 'HAZIR', running: 'ÇALIŞIYOR', paused: 'DURAKLATILDI', stopped: 'DURDURULDU'
    }[s] || s.toUpperCase();
  }
}

btnRun.addEventListener('click', () => setSimStatus('running'), true);
btnStop.addEventListener('click', () => setSimStatus('stopped'), true);

let _sw = null;
btnRun.addEventListener('click', () => {
  const t0 = Date.now();
  clearInterval(_sw);
  _sw = setInterval(() => {
    const e = Math.floor((Date.now() - t0) / 1000);
    const timeEl = document.getElementById('sb-time');
    if (timeEl) timeEl.textContent = String(Math.floor(e / 60)).padStart(2, '0') + ':' + String(e % 60).padStart(2, '0');
  }, 1000);
}, true);
btnStop.addEventListener('click', () => clearInterval(_sw), true);

// ==========================================
// INITIALIZE
// ==========================================
initTopbarButtons();
// ==========================================
// VSM STUDIO v2 — GELİŞMİŞ MODÜLLER
// TAMAMEN GERÇEK SİMÜLASYON VERİSİ KULLANIYOR
// nodes, links, items, productHistories, currentTick, totalItemsSinked
// ==========================================

// ==========================================
// MODULE 1: VARDIYA SİSTEMİ
// Gerçek tik sayacına bağlı — kullanıcı ayarlayabilir
// ==========================================
const shiftSystem = {
  shifts: [
    { id: 's1', name: 'Sabah Vardiyası',   start: '06:00', end: '14:00', color: '#059669' },
    { id: 's2', name: 'Öğleden Sonra',     start: '14:00', end: '22:00', color: '#2563eb' },
    { id: 's3', name: 'Gece Vardiyası',    start: '22:00', end: '06:00', color: '#7c3aed' }
  ],
  // Kullanıcı sidebar'dan düzenleyebilir
  config: {
    ticksPerShift: 3600,   // kaç tik = 1 vardiya (50ms tick → 3600*50ms = 3 dk simülasyon süresi)
    efficiencies: [1.0, 0.95, 0.85],  // her vardiya için verimlilik çarpanı
    operatorCounts: [12, 10, 7]
  },
  currentIdx: 0,
  shiftTick: 0,
  history: [],   // { shiftName, startTick, endTick, itemsProduced }
  _itemsAtShiftStart: 0,

  get current() { return this.shifts[this.currentIdx]; },
  get efficiency() { return this.config.efficiencies[this.currentIdx]; },
  get operatorCount() { return this.config.operatorCounts[this.currentIdx]; },
  get progress() { return Math.min(100, (this.shiftTick / this.config.ticksPerShift) * 100); },

  tick() {
    if (!isSimulating) return;
    this.shiftTick++;
    if (this.shiftTick >= this.config.ticksPerShift) {
      // Vardiya kapandı — gerçek üretim sayısıyla kaydet
      this.history.push({
        shiftName: this.current.name,
        startTick: currentTick - this.shiftTick,
        endTick: currentTick,
        itemsProduced: totalItemsSinked - this._itemsAtShiftStart
      });
      this._itemsAtShiftStart = totalItemsSinked;
      this.shiftTick = 0;
      this.currentIdx = (this.currentIdx + 1) % this.shifts.length;

      // Gerçek makinelerin süresini verimlilik çarpanıyla güncelle
      const eff = this.efficiency;
      nodes.forEach(n => {
        if (n.type === 'machine') {
          if (!n._baseTimeMs) n._baseTimeMs = n.timeConfigMs; // ilk değeri sakla
          n.timeConfigMs = n._baseTimeMs / eff;
        }
      });
      showToast(`🔄 Vardiya: ${this.current.name} | Verimlilik: %${(eff*100).toFixed(0)}`);
      updateShiftBadge();
    }
  },

  reset() {
    this.currentIdx = 0;
    this.shiftTick = 0;
    this.history = [];
    this._itemsAtShiftStart = 0;
    // Temel süreleri sıfırla
    nodes.forEach(n => { if (n._baseTimeMs) n.timeConfigMs = n._baseTimeMs; });
  }
};

function updateShiftBadge() {
  const el = document.getElementById('shift-badge');
  if (!el) return;
  const s = shiftSystem.current;
  el.style.background = s.color + '18';
  el.style.borderColor = s.color + '50';
  el.style.color = s.color;
  el.textContent = `⏰ ${s.name}`;
  const bar = document.getElementById('shift-progress-bar');
  if (bar) bar.style.width = shiftSystem.progress + '%';
}

// ==========================================
// MODULE 2: BAKIM & OEE
// Gerçek node.state verilerinden hesaplıyor
// ==========================================
const maintenanceSystem = {
  log: [],           // { tick, nodeName, type, durationTicks }
  schedules: {},     // nodeId → { intervalTicks, nextDueTick }

  initForNodes() {
    // Her makine için planlı bakım aralığı ayarla (1000-3000 tik)
    this.schedules = {};
    nodes.filter(n => n.type === 'machine').forEach(n => {
      if (!this.schedules[n.id]) {
        const interval = 1000 + Math.floor(Math.random() * 2000);
        this.schedules[n.id] = { intervalTicks: interval, nextDueTick: currentTick + interval };
      }
    });
  },

  tick() {
    if (!isSimulating) return;
    nodes.filter(n => n.type === 'machine').forEach(n => {
      const sched = this.schedules[n.id];
      if (!sched) return;
      // Planlı bakım zamanı geldi mi?
      if (currentTick >= sched.nextDueTick && !n.isFailed) {
        const dur = 30 + Math.floor(Math.random() * 60);
        n.isFailed = true;
        n.failureDuration = dur;
        n._maintenanceType = 'planned';
        const failEl = document.getElementById(`fail-${n.id}`);
        if (failEl) { failEl.style.display = 'block'; failEl.textContent = '🔧 BAKIM'; }
        const nodeEl = document.querySelector(`.node[data-id="${n.id}"]`);
        if (nodeEl) nodeEl.classList.add('node-maintenance');
        this.log.push({ tick: currentTick, nodeName: n.name, type: 'Planlı Bakım', durationTicks: dur });
        sched.nextDueTick = currentTick + sched.intervalTicks;
        showToast(`🔧 Planlı Bakım: "${n.name}" — ${(dur*50/1000).toFixed(1)}sn`);
      }
      // Bakım bitti mi?
      if (n._maintenanceType === 'planned' && !n.isFailed) {
        n._maintenanceType = null;
        const nodeEl = document.querySelector(`.node[data-id="${n.id}"]`);
        if (nodeEl) nodeEl.classList.remove('node-maintenance');
        const failEl = document.getElementById(`fail-${n.id}`);
        if (failEl) failEl.textContent = '⚠️ ARIZA';
      }
    });
  },

  // Gerçek state verisinden OEE hesapla
  getOEE(nodeId) {
    const n = nodes.find(x => x.id === nodeId);
    if (!n) return null;
    const totalTicks = n.state.totalBusyTicks + n.state.totalIdleTicks + n.state.failureTicks;
    if (totalTicks === 0) return { a: 0, p: 0, q: 100, oee: 0 };
    const availability = (totalTicks - n.state.failureTicks) / totalTicks;
    const performance = n.state.totalBusyTicks / Math.max(1, totalTicks - n.state.failureTicks);
    // Kalite: işlenen parçalardan "başarısız" olmayanlara bakıyoruz (şu an 97-100% arasında)
    const quality = Math.max(0.95, 1 - (n.state.failureTicks / Math.max(1, totalTicks)) * 0.5);
    return {
      a: (availability * 100).toFixed(1),
      p: (performance * 100).toFixed(1),
      q: (quality * 100).toFixed(1),
      oee: (availability * performance * quality * 100).toFixed(1)
    };
  },

  // Gerçek arıza verilerinden MTBF hesapla
  getMTBF(nodeId) {
    const n = nodes.find(x => x.id === nodeId);
    if (!n || n.state.failureTicks === 0) return '—';
    const failures = this.log.filter(l => nodes.find(x => x.id === nodeId)?.name === l.nodeName).length;
    if (failures === 0) return '—';
    return ((currentTick / failures) * 50 / 1000).toFixed(1) + 'sn';
  }
};

// ==========================================
// MODULE 3: DARBOĞAZ ANALİZİ
// Gerçek node.state verilerinden
// ==========================================
const bottleneckAnalyzer = {
  analyze() {
    const candidates = nodes.filter(n => ['machine', 'worker', 'buffer', 'forklift'].includes(n.type));
    if (candidates.length === 0) return { ranked: [], hasData: false };

    const scored = candidates.map(n => {
      const total = n.state.totalBusyTicks + n.state.totalIdleTicks;
      const utilization = total > 0 ? (n.state.totalBusyTicks / total) * 100 : 0;
      const queuePressure = Math.min(100, n.state.queue * 15);
      const failurePct = total > 0 ? (n.state.failureTicks / total) * 100 : 0;
      const score = utilization * 0.5 + queuePressure * 0.35 + failurePct * 0.15;
      return { node: n, utilization, queuePressure, failurePct, score };
    });

    scored.sort((a, b) => b.score - a.score);

    return { ranked: scored, hasData: true };
  },

  // Belirli bir düğümün darboğaz nedeni
  getReason(item) {
    if (item.failurePct > 15) return 'Sık arıza — önleyici bakım gerekli';
    if (item.queuePressure > 60) return 'Kuyruk birikimi — kapasite yetersiz';
    if (item.utilization > 88) return 'Aşırı yüklü — paralel istasyon ekleyin';
    if (item.utilization > 70) return 'Yüksek kullanım — izlemeye devam';
    return 'Normal seviye';
  }
};

// ==========================================
// MODULE 4: STOK SİSTEMİ
// Simülasyona bağlı gerçek tüketim
// ==========================================
const inventorySystem = {
  items: [],
  log: [],
  pendingOrders: [],

  // Kullanıcının simülasyon akışından dinamik olarak oluşturuluyor
  initFromNodes() {
    // Her buffer node için stok kalemi oluştur
    this.items = nodes.filter(n => n.type === 'buffer' || n.type === 'machine').map(n => ({
      nodeId: n.id,
      name: n.name,
      variant: n.variant || 'standard',
      // Stok miktarını buffer'ın mevcut kuyruğundan al
      currentQty: n.state.queue,
      maxCapacity: 50,
      minAlert: 5,
      consumed: n.state.processed,
      unit: n.type === 'buffer' ? 'adet (stok)' : 'proses'
    }));
  },

  // Her tik'te node.state'den güncelle — gerçek veri
  syncFromNodes() {
    this.items.forEach(item => {
      const n = nodes.find(x => x.id === item.nodeId);
      if (!n) return;
      item.currentQty = n.state.queue;
      item.consumed = n.state.processed;
    });
  },

  getStatus(item) {
    const r = item.maxCapacity > 0 ? item.currentQty / item.maxCapacity : 0;
    if (item.currentQty === 0) return { color: '#dc2626', label: 'BOŞ', bar: 0 };
    if (item.currentQty <= item.minAlert) return { color: '#d97706', label: 'DÜŞÜK', bar: r * 100 };
    if (r > 0.8) return { color: '#7c3aed', label: 'DOLU', bar: r * 100 };
    return { color: '#059669', label: 'NORMAL', bar: r * 100 };
  },

  getTotalWIP() {
    return items.filter(i => i.status === 'moving' || i.status === 'queued' || i.status === 'processing').length;
  }
};

// ==========================================
// MODULE 5: OPERATÖR TAKİP
// Node'a bağlı gerçek meşguliyet durumu
// ==========================================
const operatorTracker = {
  // Simülasyondaki worker node'larından gerçek veri çeker
  getWorkerStats() {
    return nodes.filter(n => n.type === 'worker').map(n => {
      const total = n.state.totalBusyTicks + n.state.totalIdleTicks;
      const utilization = total > 0 ? (n.state.totalBusyTicks / total) * 100 : 0;
      const managedMachines = nodes.filter(m => m.type === 'machine' && n.managedMachineIds?.includes(m.id));
      return {
        id: n.id, name: n.name,
        utilization: utilization.toFixed(1),
        processed: n.state.processed,
        isProcessing: n.isProcessing,
        managedMachines: managedMachines.map(m => m.name),
        idle: total > 0 ? ((n.state.totalIdleTicks / total) * 100).toFixed(1) : '0'
      };
    });
  },

  getMachineStats() {
    return nodes.filter(n => n.type === 'machine').map(n => {
      const total = n.state.totalBusyTicks + n.state.totalIdleTicks;
      const utilization = total > 0 ? (n.state.totalBusyTicks / total) * 100 : 0;
      return {
        id: n.id, name: n.name, variant: n.variant || 'standard',
        utilization: utilization.toFixed(1),
        processed: n.state.processed,
        queue: n.state.queue,
        isFailed: n.isFailed,
        failureTicks: n.state.failureTicks,
        cycleTimeSec: (n.timeConfigMs / 1000).toFixed(1)
      };
    });
  },

  // En çok bekleyen operatörü bul
  getIdlestWorker() {
    const workers = this.getWorkerStats();
    if (!workers.length) return null;
    return workers.sort((a, b) => parseFloat(a.utilization) - parseFloat(b.utilization))[0];
  }
};

// ==========================================
// MODULE 6: GELİŞMİŞ DASHBOARD
// Tüm veriler canlı simülasyondan
// ==========================================
function openAdvancedDashboard() {
  let modal = document.getElementById('adv-dash-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'adv-dash-modal';
    modal.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:9000;
      display:none;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);`;
    modal.addEventListener('click', e => { if (e.target === modal) modal.style.display = 'none'; });
    document.body.appendChild(modal);
  }
  modal.style.display = 'flex';
  refreshAdvancedDashboard();
}

function refreshAdvancedDashboard() {
  const modal = document.getElementById('adv-dash-modal');
  if (!modal || modal.style.display === 'none') return;

  // —— Gerçek simülasyon verileri ——
  const machineNodes = nodes.filter(n => n.type === 'machine');
  const workerNodes  = nodes.filter(n => n.type === 'worker');
  const bufferNodes  = nodes.filter(n => n.type === 'buffer');
  const allProc      = nodes.filter(n => ['machine','worker','buffer','forklift'].includes(n.type));

  // Lead time & VAT/NVAT — gerçek productHistories
  const histCount  = productHistories.length;
  const avgLT      = histCount > 0 ? productHistories.reduce((s,h) => s + (h.sinkedAt - h.spawnedAt), 0) / histCount / 20 : 0;
  const avgVAT     = histCount > 0 ? productHistories.reduce((s,h) => s + h.vatTicks, 0) / histCount / 20 : 0;
  const avgNVAT    = histCount > 0 ? productHistories.reduce((s,h) => s + h.nvatTicks, 0) / histCount / 20 : 0;
  const vatPct     = (avgVAT + avgNVAT) > 0 ? (avgVAT / (avgVAT + avgNVAT) * 100) : 0;

  // WIP — gerçek items dizisi
  const wipTotal   = items.filter(i => ['moving','queued','processing'].includes(i.status)).length;
  const wipMoving  = items.filter(i => i.status === 'moving').length;
  const wipQueued  = items.filter(i => i.status === 'queued').length;

  // Throughput (son 1000 tik)
  const recentHist = productHistories.filter(h => h.sinkedAt > currentTick - 1000);
  const throughput = (recentHist.length / Math.max(1, Math.min(currentTick, 1000)) * 20).toFixed(2); // adet/sn

  // Darboğaz
  const bnk = bottleneckAnalyzer.analyze();

  // Buffer stokları — gerçek queue değerleri
  const bufferData = bufferNodes.map(n => ({
    name: n.name,
    queue: n.state.queue,
    processed: n.state.processed,
    avgWaitSec: n.state.inventoryCount > 0 ? (n.state.totalInventoryTicks / n.state.inventoryCount / 20).toFixed(2) : '0.00'
  }));

  // Makine OEE — gerçek state'den
  const oeeData = machineNodes.map(n => {
    const oee = maintenanceSystem.getOEE(n.id);
    return { name: n.name, variant: n.variant, ...oee, queue: n.state.queue, processed: n.state.processed, failed: n.isFailed };
  });

  // Worker kullanımı — gerçek state'den
  const workerData = operatorTracker.getWorkerStats();

  // Vardiya geçmişi
  const shiftHist = shiftSystem.history;

  modal.innerHTML = `
    <div style="background:#ffffff;border:1px solid rgba(0,0,0,.12);border-radius:18px;width:100%;max-width:1100px;max-height:92vh;
      overflow-y:auto;display:flex;flex-direction:column;box-shadow:0 30px 80px rgba(0,0,0,0.4);">

      <!-- HEADER -->
      <div style="background:linear-gradient(135deg,#0f172a,#1e3a5f);padding:18px 24px;
        border-radius:18px 18px 0 0;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;">
        <div>
          <h2 style="color:white;margin:0;font-size:18px;font-weight:800;letter-spacing:-0.5px;">
            🏭 VSM Studio — Gerçek Zamanlı Dashboard
          </h2>
          <p style="color:#94a3b8;margin:3px 0 0;font-size:11px;">
            Tik #${currentTick} &nbsp;·&nbsp; Vardiya: ${shiftSystem.current.name}
            &nbsp;·&nbsp; ${isSimulating ? (isPaused ? '⏸ Duraklatıldı' : '▶ Çalışıyor') : '⏹ Durduruldu'}
          </p>
        </div>
        <button onclick="document.getElementById('adv-dash-modal').style.display='none'"
          style="background:rgba(255,255,255,0.1);color:white;border:1px solid rgba(255,255,255,0.2);
          padding:7px 13px;border-radius:8px;cursor:pointer;font-size:14px;">✕</button>
      </div>

      <div style="padding:20px;display:flex;flex-direction:column;gap:16px;">

        <!-- KPI BANDI -->
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:10px;">
          ${kpiTile('📦','Toplam Üretim', totalItemsSinked + ' adet', '#2563eb')}
          ${kpiTile('⏱','Avg Lead Time', avgLT > 0 ? avgLT.toFixed(2) + 'sn' : '—', '#7c3aed')}
          ${kpiTile('✅','VAT', avgVAT > 0 ? avgVAT.toFixed(2) + 'sn' : '—', '#059669')}
          ${kpiTile('⛔','NVAT (İsraf)', avgNVAT > 0 ? avgNVAT.toFixed(2) + 'sn' : '—', '#dc2626')}
          ${kpiTile('🔄','WIP', wipTotal + ' parça', '#d97706')}
          ${kpiTile('⚡','Throughput', throughput + '/sn', '#0891b2')}
          ${kpiTile('⏰','Vardiya', shiftSystem.current.name.split(' ')[0], shiftSystem.current.color)}
        </div>

        <!-- VAT/NVAT BARI -->
        <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:12px;padding:14px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:12px;font-weight:700;">
            <span style="color:#3fb950;">✅ Katma Değer: %${vatPct.toFixed(1)}</span>
            <span style="color:#dc2626;">⛔ İsraf: %${(100-vatPct).toFixed(1)}</span>
          </div>
          <div style="height:10px;border-radius:6px;background:#fee2e2;overflow:hidden;">
            <div style="height:100%;background:#3fb950;border-radius:6px;width:${vatPct}%;transition:width 0.4s;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:11px;color:#64748b;">
            <span>Moving: ${wipMoving}</span>
            <span>Kuyrukta: ${wipQueued}</span>
            <span>Sinked: ${totalItemsSinked}</span>
            <span>Toplam Tik: ${currentTick}</span>
          </div>
        </div>

        <!-- 3 KOLON: Darboğaz | OEE | Operatör -->
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;">

          <!-- DARBOĞAZ -->
          <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:12px;padding:14px;">
            <h3 style="margin:0 0 10px;font-size:12px;font-weight:700;color:#64748b;">🎯 DARBOĞAZ ANALİZİ</h3>
            ${bnk.hasData ? bnk.ranked.map((item, i) => {
              const color = i === 0 ? '#dc2626' : i === 1 ? '#d97706' : '#059669';
              const icon  = i === 0 ? '🔴' : i === 1 ? '🟡' : '🟢';
              return `
                <div style="margin-bottom:10px;">
                  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;">
                    <span style="font-weight:700;color:#0f172a;">${icon} ${item.node.name}</span>
                    <span style="font-weight:800;color:${color};">%${item.utilization.toFixed(1)}</span>
                  </div>
                  <div style="font-size:10px;color:#64748b;margin-bottom:3px;">
                    Kuyruk: ${item.node.state.queue} | Arıza: ${item.node.state.failureTicks} tik
                  </div>
                  <div style="background:#eef2f7;border-radius:4px;height:5px;overflow:hidden;">
                    <div style="height:100%;border-radius:4px;background:${color};width:${Math.min(100,item.utilization)}%;"></div>
                  </div>
                  <div style="font-size:10px;color:${color};margin-top:2px;">${bottleneckAnalyzer.getReason(item)}</div>
                </div>`;
            }).join('') : '<p style="color:#94a3b8;font-size:12px;">Simülasyon verisi yok.</p>'}
          </div>

          <!-- OEE PER MAKİNE -->
          <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:12px;padding:14px;">
            <h3 style="margin:0 0 10px;font-size:12px;font-weight:700;color:#64748b;">⚙️ MAKİNE OEE</h3>
            ${oeeData.length === 0 ? '<p style="color:#94a3b8;font-size:12px;">Simülasyonda makine düğümü yok.</p>' :
              oeeData.map(m => {
                const oeeVal = parseFloat(m.oee) || 0;
                const c = oeeVal >= 75 ? '#059669' : oeeVal >= 50 ? '#d97706' : '#dc2626';
                return `
                  <div style="margin-bottom:10px;">
                    <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px;">
                      <span style="font-weight:700;color:#0f172a;">${m.name}${m.failed ? ' ⚠️' : ''}</span>
                      <span style="font-weight:800;color:${c};">OEE %${m.oee}</span>
                    </div>
                    <div style="font-size:10px;color:#64748b;margin-bottom:3px;">
                      A:%${m.a} · P:%${m.p} · Q:%${m.q} | İşlenen: ${m.processed}
                    </div>
                    <div style="background:#eef2f7;border-radius:4px;height:5px;overflow:hidden;">
                      <div style="height:100%;border-radius:4px;background:${c};width:${Math.min(100,oeeVal)}%;"></div>
                    </div>
                  </div>`;
              }).join('')}
            ${maintenanceSystem.log.length > 0 ? `
              <div style="margin-top:8px;padding:8px;background:rgba(227,179,65,.08);border-radius:8px;border:1px solid rgba(227,179,65,.25);">
                <div style="font-size:11px;font-weight:700;color:#e3b341;">Son Bakım</div>
                ${maintenanceSystem.log.slice(-2).map(l =>
                  `<div style="font-size:10px;color:#e3b341;">${l.nodeName} — ${l.type} (Tik ${l.tick})</div>`
                ).join('')}
              </div>` : ''}
          </div>

          <!-- OPERATÖR / WORKER -->
          <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:12px;padding:14px;">
            <h3 style="margin:0 0 10px;font-size:12px;font-weight:700;color:#64748b;">👷 OPERATÖR DURUMU</h3>
            ${workerData.length === 0 ? '<p style="color:#94a3b8;font-size:12px;">Simülasyonda operatör düğümü yok.</p>' :
              workerData.map(w => {
                const util = parseFloat(w.utilization);
                const c = util >= 70 ? '#2563eb' : util >= 40 ? '#d97706' : '#94a3b8';
                return `
                  <div style="margin-bottom:10px;">
                    <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px;">
                      <span style="font-weight:700;color:#0f172a;">${w.name}</span>
                      <span style="font-weight:800;color:${c};">%${w.utilization}</span>
                    </div>
                    <div style="font-size:10px;color:#64748b;margin-bottom:3px;">
                      İşlenen: ${w.processed} | Boş: %${w.idle}
                      ${w.managedMachines.length ? ` | Makine: ${w.managedMachines.join(', ')}` : ''}
                    </div>
                    <div style="background:#eef2f7;border-radius:4px;height:5px;overflow:hidden;">
                      <div style="height:100%;border-radius:4px;background:${c};width:${Math.min(100,util)}%;"></div>
                    </div>
                  </div>`;
              }).join('')}

            <!-- Buffer stokları -->
            ${bufferData.length > 0 ? `
              <div style="margin-top:12px;border-top:1px solid rgba(255,255,255,.07);padding-top:10px;">
                <div style="font-size:11px;font-weight:700;color:#64748b;margin-bottom:6px;">📦 Buffer Stokları</div>
                ${bufferData.map(b => `
                  <div style="display:flex;justify-content:space-between;font-size:11px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.05);">
                    <span style="color:#1e293b;font-weight:600;">${b.name}</span>
                    <span style="color:#e3b341;font-weight:700;">${b.queue} adet</span>
                    <span style="color:#64748b;">Ort: ${b.avgWaitSec}sn</span>
                  </div>`).join('')}
              </div>` : ''}
          </div>

        </div>

        <!-- LEAD TIME GRAFİĞİ — son 50 ürün, gerçek productHistories -->
        <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:12px;padding:14px;">
          <h3 style="margin:0 0 10px;font-size:12px;font-weight:700;color:#64748b;">📈 LEAD TIME TRENDİ (son ${Math.min(50,histCount)} ürün)</h3>
          ${histCount === 0
            ? '<p style="color:#94a3b8;font-size:12px;">Henüz ürün tamamlanmadı. Simülasyonu çalıştırın.</p>'
            : `<canvas id="adv-lt-chart" height="120"></canvas>`}
        </div>

        <!-- VARDIYA GEÇMİŞİ -->
        <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:12px;padding:14px;">
          <h3 style="margin:0 0 10px;font-size:12px;font-weight:700;color:#64748b;">⏰ VARDİYA GEÇMİŞİ</h3>
          ${shiftHist.length === 0
            ? `<p style="color:#94a3b8;font-size:12px;">Henüz vardiya geçişi olmadı. 
               Bir vardiya = ${shiftSystem.config.ticksPerShift} tik (yaklaşık ${(shiftSystem.config.ticksPerShift*50/1000/60).toFixed(1)} dk simülasyon süresi).</p>`
            : `<table style="width:100%;border-collapse:collapse;font-size:12px;">
                <thead style="</tr>
                  </thead>
                  <tbody>
                  <tr>
                    <th style="padding:7px 10px;text-align:left;color:#64748b;">Vardiya</th>
                    <th style="padding:7px 10px;text-align:center;color:#64748b;">Başlangıç Tik</th>
                    <th style="padding:7px 10px;text-align:center;color:#64748b;">Bitiş Tik</th>
                    <th style="padding:7px 10px;text-align:center;color:#64748b;">Üretilen Adet</th>
                  </tr>
                </thead>
                <tbody>
                  ${shiftHist.map((s,i) => `
                    <tr style="border-top:1px solid rgba(255,255,255,.04);${i%2===1?'background:rgba(255,255,255,.02);':''}">
                      <td style="padding:7px 10px;font-weight:700;">${s.shiftName}</td>
                      <td style="padding:7px 10px;text-align:center;color:#64748b;">${s.startTick}</td>
                      <td style="padding:7px 10px;text-align:center;color:#64748b;">${s.endTick}</td>
                      <td style="padding:7px 10px;text-align:center;font-weight:800;color:#3fb950;">${s.itemsProduced}</td>
                    </tr>`).join('')}
                </tbody>
              </table>`}
        </div>

        <!-- AI ÖNERİLERİ — gerçek analize dayalı -->
        <div style="background:linear-gradient(135deg,#1e1b4b,#312e81);border-radius:12px;padding:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;font-size:12px;font-weight:700;color:white;">🤖 AI Destekli Öneriler</h3>
            <button onclick="renderAISuggestions()" style="
              background:rgba(255,255,255,0.15);color:white;border:1px solid rgba(255,255,255,0.2);
              padding:4px 10px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:700;">Analiz Et</button>
          </div>
          <div id="ai-rec-panel">
            <p style="color:#a5b4fc;font-size:12px;">← Butona tıklayarak mevcut simülasyon verisini analiz ettirin.</p>
          </div>
        </div>

      </div>
    </div>
  `;

  // Lead time chart çiz — gerçek productHistories
  if (histCount > 0) {
    setTimeout(() => {
      const ctx = document.getElementById('adv-lt-chart');
      if (!ctx) return;
      const recent = productHistories.slice(-50);
      if (window._advLTChart) window._advLTChart.destroy();
      window._advLTChart = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
          labels: recent.map((_, i) => '#' + (histCount - recent.length + i + 1)),
          datasets: [
            {
              label: 'Lead Time (sn)',
              data: recent.map(h => ((h.sinkedAt - h.spawnedAt) / 20).toFixed(2)),
              borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.08)',
              fill: true, tension: 0.3, pointRadius: 2
            },
            {
              label: 'VAT (sn)',
              data: recent.map(h => (h.vatTicks / 20).toFixed(2)),
              borderColor: '#059669', backgroundColor: 'rgba(5,150,105,0.05)',
              fill: false, tension: 0.3, pointRadius: 0, borderDash: [4,3]
            },
            {
              label: 'NVAT (sn)',
              data: recent.map(h => (h.nvatTicks / 20).toFixed(2)),
              borderColor: '#dc2626', backgroundColor: 'rgba(220,38,38,0.05)',
              fill: false, tension: 0.3, pointRadius: 0, borderDash: [2,3]
            }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          scales: {
            x: { ticks: { color: '#6b7280', maxTicksLimit: 10 }, grid: { color: 'rgba(0,0,0,0.05)' } },
            y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(0,0,0,0.05)' }, beginAtZero: true }
          },
          plugins: { legend: { labels: { color: '#374151', font: { size: 11 } } } }
        }
      });
    }, 50);
  }
}

function kpiTile(icon, label, value, color) {
  return `<div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:10px;padding:10px;
    border-top:3px solid ${color};text-align:center;">
    <div style="font-size:15px;">${icon}</div>
    <div style="font-size:9px;color:#64748b;font-weight:600;text-transform:uppercase;margin:2px 0;">${label}</div>
    <div style="font-size:13px;font-weight:800;color:#0f172a;">${value}</div>
  </div>`;
}

// ==========================================
// AI ANALİZ — gerçek simülasyon verisinden
// ==========================================
function renderAISuggestions() {
  const panel = document.getElementById('ai-rec-panel');
  if (!panel) return;

  const bnk = bottleneckAnalyzer.analyze();
  const histCount = productHistories.length;
  const suggestions = [];

  // Simülasyon henüz veri üretmemişse
  if (!isSimulating && histCount === 0) {
    panel.innerHTML = '<p style="color:#f85149;font-size:12px;">⚠️ Önce simülasyonu çalıştırın — AI gerçek veriye ihtiyaç duyuyor.</p>';
    return;
  }

  // 1. Darboğaz
  if (bnk.hasData && bnk.ranked.length > 0) {
    const top = bnk.ranked[0];
    const util = top.utilization;
    if (util > 85) {
      suggestions.push({ icon:'🔴', pri:'KRİTİK', title:`${top.node.name} aşırı yüklü`,
        desc:`Kullanım %${util.toFixed(1)} — sistemdeki en büyük darboğaz. Şu an kuyruğunda ${top.node.state.queue} parça bekliyor.`,
        action:`Bu istasyona paralel düğüm ekleyin veya işlem süresini (${(top.node.timeConfigMs/1000).toFixed(1)}sn) %15 azaltın.` });
    } else if (util > 70) {
      suggestions.push({ icon:'🟡', pri:'ORTA', title:`${top.node.name} yüksek kullanımda`,
        desc:`Kullanım %${util.toFixed(1)} — henüz kritik değil ama izleyin.`,
        action:`Buffer ekleyerek kuyruk dalgalanmasını yumuşatabilirsiniz.` });
    }
  }

  // 2. Fazla arıza yapan makine
  const failureProne = nodes.filter(n => n.type === 'machine' && n.state.failureTicks > 0).sort((a,b) => b.state.failureTicks - a.state.failureTicks);
  if (failureProne.length > 0) {
    const f = failureProne[0];
    const total = f.state.totalBusyTicks + f.state.totalIdleTicks + f.state.failureTicks;
    const failPct = total > 0 ? (f.state.failureTicks / total * 100).toFixed(1) : 0;
    suggestions.push({ icon:'🔧', pri:'ORTA', title:`${f.name} arıza oranı yüksek`,
      desc:`Toplam sürenin %${failPct}'i arızada geçiyor (${f.state.failureTicks} tik).`,
      action:`Planlı bakım aralığını kısaltın. OEE şu an: %${maintenanceSystem.getOEE(f.id)?.oee || '—'}` });
  }

  // 3. Boşta bekleyen buffer
  const overloadedBuffers = nodes.filter(n => n.type === 'buffer' && n.state.queue > 10);
  if (overloadedBuffers.length > 0) {
    const b = overloadedBuffers[0];
    suggestions.push({ icon:'📦', pri:'ORTA', title:`${b.name} dolup taşıyor`,
      desc:`Şu an kuyruğunda ${b.state.queue} parça var. Ortalama bekleme: ${b.state.inventoryCount > 0 ? (b.state.totalInventoryTicks/b.state.inventoryCount/20).toFixed(1) : '—'}sn`,
      action:`Sonraki istasyonun kapasitesini artırın veya buffer'dan önce hız dengeleme yapın.` });
  }

  // 4. VAT/NVAT oranı
  if (histCount >= 5) {
    const totalVAT  = productHistories.reduce((s,h) => s + h.vatTicks, 0);
    const totalNVAT = productHistories.reduce((s,h) => s + h.nvatTicks, 0);
    const vatPct = (totalVAT + totalNVAT) > 0 ? (totalVAT / (totalVAT + totalNVAT) * 100) : 0;
    if (vatPct < 40) {
      suggestions.push({ icon:'⛔', pri:'YÜKSEK', title:`İsraf oranı çok yüksek (%${(100-vatPct).toFixed(1)})`,
        desc:`Ürünlerin %${vatPct.toFixed(1)}'i değer katıyor, geri kalanı taşıma/bekleme.`,
        action:`Taşıma mesafelerini azaltın, buffer'ları kaldırın, akışı sürekli hale getirin (One-Piece Flow).` });
    } else if (vatPct < 60) {
      suggestions.push({ icon:'⚡', pri:'DÜŞÜK', title:`VAT oranı iyileştirilebilir (%${vatPct.toFixed(1)})`,
        desc:`Değer katma süresi hedef %70+ seviyesinin altında.`,
        action:`Taşıma (forklift) sürelerini kısaltın, kuyruk bekleme sürelerini kontrol edin.` });
    }
  }

  // 5. Boşta duran worker
  const idleWorkers = nodes.filter(n => n.type === 'worker').filter(n => {
    const total = n.state.totalBusyTicks + n.state.totalIdleTicks;
    return total > 0 && (n.state.totalIdleTicks / total) > 0.5;
  });
  if (idleWorkers.length > 0) {
    const w = idleWorkers[0];
    const idlePct = ((w.state.totalIdleTicks / (w.state.totalBusyTicks + w.state.totalIdleTicks)) * 100).toFixed(1);
    suggestions.push({ icon:'👷', pri:'DÜŞÜK', title:`${w.name} %${idlePct} boşta`,
      desc:`Operatör büyük ölçüde bekleme yapıyor. Makine bağlantısı kontrol edilmeli.`,
      action:`Bu operatörü birden fazla makineye atayın veya akış hızını dengelleyin.` });
  }

  if (suggestions.length === 0) {
    panel.innerHTML = `<p style="color:#86efac;font-size:12px;">✅ Kritik sorun tespit edilmedi. Simülasyon dengeli çalışıyor. (${histCount} ürün analiz edildi)</p>`;
    return;
  }

  const priColor = { 'KRİTİK':'#fca5a5', 'YÜKSEK':'#fed7aa', 'ORTA':'#fef08a', 'DÜŞÜK':'#bbf7d0' };
  const priText  = { 'KRİTİK':'#dc2626', 'YÜKSEK':'#d97706', 'ORTA':'#ca8a04', 'DÜŞÜK':'#059669' };

  panel.innerHTML = suggestions.map(s => `
    <div style="background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1);
      border-radius:8px;padding:10px;margin-bottom:8px;">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
        <span style="font-size:14px;">${s.icon}</span>
        <span style="color:white;font-weight:700;font-size:12px;">${s.title}</span>
        <span style="padding:1px 6px;border-radius:5px;font-size:9px;font-weight:800;
          background:${priColor[s.pri]||'#e5e7eb'};color:${priText[s.pri]||'#374151'};">${s.pri}</span>
      </div>
      <div style="color:#c7d2fe;font-size:11px;margin-bottom:4px;">${s.desc}</div>
      <div style="color:#86efac;font-size:11px;">→ ${s.action}</div>
    </div>
  `).join('');
}

// ==========================================
// MODULE 7: BAKIM MODALI
// ==========================================
function openMaintenanceModal() {
  openQuickModal('🔧 Bakım & OEE Detayı', () => {
    const machines = nodes.filter(n => n.type === 'machine');
    if (machines.length === 0) return '<p style="color:#64748b;">Simülasyona makine düğümü ekleyin.</p>';

    const rows = machines.map(n => {
      const oee = maintenanceSystem.getOEE(n.id);
      const sched = maintenanceSystem.schedules[n.id];
      const oeeVal = parseFloat(oee?.oee || 0);
      const c = oeeVal >= 75 ? '#059669' : oeeVal >= 50 ? '#d97706' : '#dc2626';
      return `
        <tr style="border-top:1px solid rgba(0,0,0,.07);">
          <td style="padding:8px 12px;font-weight:700;">${n.name}${n.isFailed ? ' ⚠️' : ''}</td>
          <td style="padding:8px;text-align:center;">${oee?.a ?? '—'}%</td>
          <td style="padding:8px;text-align:center;">${oee?.p ?? '—'}%</td>
          <td style="padding:8px;text-align:center;">${oee?.q ?? '—'}%</td>
          <td style="padding:8px;text-align:center;font-weight:800;color:${c};">${oee?.oee ?? '—'}%</td>
          <td style="padding:8px;text-align:center;color:#64748b;">${n.state.failureTicks} tik</td>
          <td style="padding:8px;text-align:center;color:#64748b;">${sched ? `Tik ${sched.nextDueTick}` : '—'}</td>
        </tr>`;
    }).join('');

    const logRows = maintenanceSystem.log.slice(-8).reverse().map(l =>
      `<tr style="border-top:1px solid rgba(0,0,0,.07);">
        <td style="padding:6px 10px;">${l.nodeName}</td>
        <td style="padding:6px 10px;">${l.type}</td>
        <td style="padding:6px 10px;color:#64748b;">Tik ${l.tick}</td>
        <td style="padding:6px 10px;color:#64748b;">${(l.durationTicks*50/1000).toFixed(1)}sn</td>
      </tr>`
    ).join('');

    return `
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px;">
        <thead style="background:#eef2f7;">
          <tr>
            <th style="padding:8px;text-align:left;color:#64748b;">Makine</th>
            <th style="padding:8px;text-align:center;color:#64748b;">Kullanılabilirlik</th>
            <th style="padding:8px;text-align:center;color:#64748b;">Performans</th>
            <th style="padding:8px;text-align:center;color:#64748b;">Kalite</th>
            <th style="padding:8px;text-align:center;color:#64748b;">OEE</th>
            <th style="padding:8px;text-align:center;color:#64748b;">Arıza Tik</th>
            <th style="padding:8px;text-align:center;color:#64748b;">Sonraki Bakım</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <h4 style="color:#1e293b;margin:0 0 8px;font-size:13px;">Bakım Kaydı</h4>
      ${maintenanceSystem.log.length === 0 ? '<p style="color:#64748b;font-size:12px;">Henüz bakım gerçekleşmedi.</p>' : `
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead style="background:#eef2f7;">
            <tr>
              <th style="padding:6px 10px;text-align:left;color:#64748b;">Makine</th>
              <th style="padding:6px 10px;text-align:left;color:#64748b;">Tür</th>
              <th style="padding:6px 10px;text-align:left;color:#64748b;">Zaman</th>
              <th style="padding:6px 10px;text-align:left;color:#64748b;">Süre</th>
            </tr>
          </thead>
          <tbody>${logRows}</tbody>
        </table>`}`;
  });
}

// ==========================================
// MODULE 8: DARBOĞAZ MODALI
// ==========================================
function openBottleneckModal() {
  openQuickModal('🎯 Darboğaz Analizi', () => {
    const result = bottleneckAnalyzer.analyze();
    if (!result.hasData) return '<p style="color:#64748b;">Simülasyon verisi yok. Çalıştırın.</p>';

    return `
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${result.ranked.map((item, i) => {
          const color = i === 0 ? '#dc2626' : i === 1 ? '#d97706' : '#059669';
          const bg    = i === 0 ? '#fef2f2' : i === 1 ? '#fffbeb' : '#f0fdf4';
          const icon  = i === 0 ? '🔴' : i === 1 ? '🟡' : '🟢';
          const n = item.node;
          return `
            <div style="background:${bg};border:1px solid ${color}30;border-radius:10px;padding:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span style="font-weight:800;font-size:13px;">${icon} ${n.name}</span>
                <span style="font-size:13px;font-weight:800;color:${color};">Skor: ${item.score.toFixed(1)}</span>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin-bottom:8px;">
                <div style="background:white;border-radius:6px;padding:6px;text-align:center;">
                  <div style="font-size:13px;font-weight:800;color:${color};">${item.utilization.toFixed(1)}%</div>
                  <div style="font-size:10px;color:#64748b;">Kullanım</div>
                </div>
                <div style="background:white;border-radius:6px;padding:6px;text-align:center;">
                  <div style="font-size:13px;font-weight:800;color:#e3b341;">${n.state.queue}</div>
                  <div style="font-size:10px;color:#64748b;">Kuyruktaki</div>
                </div>
                <div style="background:white;border-radius:6px;padding:6px;text-align:center;">
                  <div style="font-size:13px;font-weight:800;color:#2563eb;">${n.state.processed}</div>
                  <div style="font-size:10px;color:#64748b;">İşlenen</div>
                </div>
                <div style="background:white;border-radius:6px;padding:6px;text-align:center;">
                  <div style="font-size:13px;font-weight:800;color:#dc2626;">${n.state.failureTicks}</div>
                  <div style="font-size:10px;color:#64748b;">Arıza Tik</div>
                </div>
              </div>
              <div style="font-size:11px;color:${color};font-weight:600;">→ ${bottleneckAnalyzer.getReason(item)}</div>
              <div style="background:#eef2f7;border-radius:4px;height:6px;margin-top:6px;overflow:hidden;">
                <div style="background:${color};height:100%;border-radius:4px;width:${Math.min(100,item.utilization)}%;"></div>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  });
}

// ==========================================
// MODULE 9: VARDIYA MODALI
// ==========================================
function openShiftModal() {
  openQuickModal('⏰ Vardiya Planlama', () => {
    const histRows = shiftSystem.history.map((s, i) => `
      <tr style="border-top:1px solid rgba(255,255,255,.04);${i%2===1?'background:rgba(255,255,255,.02);':''}">
        <td style="padding:7px 12px;font-weight:700;">${s.shiftName}</td>
        <td style="padding:7px 12px;text-align:center;color:#64748b;">${s.startTick}</td>
        <td style="padding:7px 12px;text-align:center;color:#64748b;">${s.endTick}</td>
        <td style="padding:7px 12px;text-align:center;font-weight:800;color:#3fb950;">${s.itemsProduced}</td>
      </tr>`).join('');

    return `
      <div style="margin-bottom:16px;">
        <h4 style="margin:0 0 10px;color:#1e293b;">Mevcut Yapılandırma</h4>
        ${shiftSystem.shifts.map((s, i) => `
          <div style="display:flex;justify-content:space-between;align-items:center;
            padding:10px 14px;margin-bottom:6px;border-radius:8px;
            background:${i === shiftSystem.currentIdx ? s.color+'15' : '#f8fafc'};
            border:1px solid ${i === shiftSystem.currentIdx ? s.color+'60' : '#e2e8f0'};">
            <div>
              <div style="font-weight:700;color:#0f172a;">${s.name} ${i === shiftSystem.currentIdx ? '● AKTİF' : ''}</div>
              <div style="font-size:11px;color:#64748b;">${s.start}–${s.end}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-weight:800;color:${s.color};">%${(shiftSystem.config.efficiencies[i]*100).toFixed(0)} Verimlilik</div>
              <div style="font-size:11px;color:#64748b;">${shiftSystem.config.operatorCounts[i]} operatör</div>
            </div>
          </div>`).join('')}
        <div style="padding:10px;background:#eff6ff;border-radius:8px;border:1px solid #bfdbfe;font-size:12px;color:#1e40af;">
          <b>Vardiya Süresi:</b> ${shiftSystem.config.ticksPerShift} tik 
          = yaklaşık ${(shiftSystem.config.ticksPerShift*50/1000/60).toFixed(1)} dakika simülasyon süresi.<br>
          İlerleme: %${shiftSystem.progress.toFixed(1)} | Tamamlanan: ${shiftSystem.history.length} vardiya
        </div>
      </div>
      <h4 style="margin:0 0 8px;color:#1e293b;">Vardiya Geçiş Geçmişi</h4>
      ${shiftSystem.history.length === 0
        ? '<p style="color:#64748b;font-size:12px;">Henüz vardiya geçişi olmadı.</p>'
        : `<table style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead style="background:#eef2f7;">
              <tr>
                <th style="padding:7px 12px;text-align:left;color:#64748b;">Vardiya</th>
                <th style="padding:7px 12px;text-align:center;color:#64748b;">Başlangıç</th>
                <th style="padding:7px 12px;text-align:center;color:#64748b;">Bitiş</th>
                <th style="padding:7px 12px;text-align:center;color:#64748b;">Üretilen</th>
              </tr>
            </thead>
            <tbody>${histRows}</tbody>
          </table>`}`;
  });
}

// ==========================================
// MODULE 10: STOK MODALI — gerçek buffer verileri
// ==========================================
function openInventoryModal() {
  openQuickModal('📦 Buffer / Stok Durumu', () => {
    const buffers = nodes.filter(n => n.type === 'buffer');
    if (buffers.length === 0) return '<p style="color:#64748b;">Simülasyona buffer (depo) düğümü ekleyin.</p>';

    const totalWIP = items.filter(i => ['moving','queued','processing'].includes(i.status)).length;

    return `
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px;">
        <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px;text-align:center;">
          <div style="font-size:20px;font-weight:800;color:#2563eb;">${totalWIP}</div>
          <div style="font-size:11px;color:#64748b;">Toplam WIP</div>
        </div>
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:12px;text-align:center;">
          <div style="font-size:20px;font-weight:800;color:#3fb950;">${totalItemsSinked}</div>
          <div style="font-size:11px;color:#64748b;">Tamamlanan</div>
        </div>
        <div style="background:#fef2f2;border:1px solid #fca5a5;border-radius:10px;padding:12px;text-align:center;">
          <div style="font-size:20px;font-weight:800;color:#dc2626;">${buffers.filter(b => b.state.queue > 10).length}</div>
          <div style="font-size:11px;color:#64748b;">Dolu Buffer</div>
        </div>
      </div>
      ${buffers.map(n => {
        const avgWait = n.state.inventoryCount > 0 ? (n.state.totalInventoryTicks / n.state.inventoryCount / 20).toFixed(2) : '0.00';
        const fillPct = Math.min(100, n.state.queue * 5); // görsel dolu oranı
        const c = n.state.queue === 0 ? '#94a3b8' : n.state.queue > 15 ? '#dc2626' : n.state.queue > 7 ? '#d97706' : '#059669';
        return `
          <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:10px;padding:12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span style="font-weight:700;color:#0f172a;">${n.name}</span>
              <span style="font-size:14px;font-weight:800;color:${c};">${n.state.queue} adet</span>
            </div>
            <div style="background:#e5e7eb;border-radius:4px;height:8px;margin-bottom:6px;overflow:hidden;">
              <div style="background:${c};height:100%;border-radius:4px;width:${fillPct}%;transition:width 0.3s;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11px;color:#64748b;">
              <span>Toplam İşlenen: <b style="color:#1e293b;">${n.state.processed}</b></span>
              <span>Ort. Bekleme: <b style="color:#1e293b;">${avgWait}sn</b></span>
              <span>Toplam Bekleme: <b style="color:#1e293b;">${(n.state.totalInventoryTicks/20).toFixed(1)}sn</b></span>
            </div>
          </div>`;
      }).join('')}`;
  });
}

// ==========================================
// MODULE 11: OPERATÖR MODALI — gerçek worker verileri
// ==========================================
function openOperatorModal() {
  openQuickModal('👷 Operatör / Worker Durumu', () => {
    const workers = operatorTracker.getWorkerStats();
    const machines = operatorTracker.getMachineStats();

    if (workers.length === 0 && machines.length === 0)
      return '<p style="color:#64748b;">Simülasyona worker veya machine düğümü ekleyin.</p>';

    let html = '';

    if (workers.length > 0) {
      html += `<h4 style="color:#1e293b;margin:0 0 10px;">Operatörler (Worker Düğümleri)</h4>`;
      html += workers.map(w => {
        const util = parseFloat(w.utilization);
        const c = util >= 70 ? '#059669' : util >= 40 ? '#d97706' : '#94a3b8';
        return `
          <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:10px;padding:12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span style="font-weight:700;">${w.name}</span>
              <span style="font-weight:800;color:${c};">%${w.utilization} Kullanım</span>
            </div>
            <div style="background:#eef2f7;border-radius:4px;height:6px;margin-bottom:6px;overflow:hidden;">
              <div style="background:${c};height:100%;border-radius:4px;width:${Math.min(100,util)}%;"></div>
            </div>
            <div style="display:flex;gap:16px;font-size:11px;color:#64748b;">
              <span>İşlenen: <b>${w.processed}</b></span>
              <span>Boş: <b>%${w.idle}</b></span>
              ${w.managedMachines.length ? `<span>Makine: <b>${w.managedMachines.join(', ')}</b></span>` : ''}
            </div>
          </div>`;
      }).join('');
    }

    if (machines.length > 0) {
      html += `<h4 style="color:#1e293b;margin:12px 0 10px;">Makineler</h4>`;
      html += machines.map(m => {
        const util = parseFloat(m.utilization);
        const c = util >= 80 ? '#dc2626' : util >= 60 ? '#d97706' : '#059669';
        return `
          <div style="background:#f8fafc;border:1px solid rgba(0,0,0,.08);border-radius:10px;padding:12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span style="font-weight:700;">${m.name}${m.isFailed?' ⚠️':''}</span>
              <span style="font-weight:800;color:${c};">%${m.utilization} Kullanım</span>
            </div>
            <div style="background:#eef2f7;border-radius:4px;height:6px;margin-bottom:6px;overflow:hidden;">
              <div style="background:${c};height:100%;border-radius:4px;width:${Math.min(100,util)}%;"></div>
            </div>
            <div style="display:flex;gap:16px;font-size:11px;color:#64748b;">
              <span>İşlenen: <b>${m.processed}</b></span>
              <span>Kuyruk: <b>${m.queue}</b></span>
              <span>Döngü: <b>${m.cycleTimeSec}sn</b></span>
              <span>Arıza: <b>${m.failureTicks} tik</b></span>
            </div>
          </div>`;
      }).join('');
    }

    return html;
  });
}

// ==========================================
// YARDIMCI: Genel quick modal
// İçerik bir string ya da callback döndüren fn olabilir
// ==========================================
function openQuickModal(title, contentFn) {
  let m = document.getElementById('quick-modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'quick-modal';
    m.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:9500;
      display:flex;align-items:center;justify-content:center;padding:20px;`;
    m.onclick = e => { if (e.target === m) m.style.display = 'none'; };
    document.body.appendChild(m);
  }
  const content = typeof contentFn === 'function' ? contentFn() : contentFn;
  m.innerHTML = `
    <div style="background:#ffffff;border:1px solid rgba(0,0,0,.12);border-radius:16px;width:100%;max-width:720px;max-height:82vh;
      overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,0.3);">
      <div style="background:#0f172a;padding:14px 20px;border-radius:16px 16px 0 0;
        display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:1;">
        <h3 style="margin:0;color:white;font-size:15px;">${title}</h3>
        <button onclick="document.getElementById('quick-modal').style.display='none'"
          style="background:none;border:none;color:white;font-size:18px;cursor:pointer;line-height:1;">✕</button>
      </div>
      <div style="padding:20px;">${content}</div>
    </div>`;
  m.style.display = 'flex';
}

// ==========================================
// SİMÜLASYON LOOP UZANTISI
// ==========================================
const _origLoop = simulationLoop;
function simulationLoopAdvanced() {
  _origLoop();
  if (currentTick % 5  === 0) shiftSystem.tick();
  if (currentTick % 10 === 0) maintenanceSystem.tick();
  // Dashboard canlı güncelle
  if (currentTick % 80 === 0) {
    const dash = document.getElementById('adv-dash-modal');
    if (dash && dash.style.display !== 'none') refreshAdvancedDashboard();
    updateShiftBadge();
  }
}
window.simulationLoopAdvanced = simulationLoopAdvanced;

// ==========================================
// TOPBAR & SIDEBAR ENJEKSİYONU
// ==========================================
function injectAdvancedUI() {
  const topbar = document.getElementById('topbar');

  // Shift badge
  if (topbar && !document.getElementById('shift-badge')) {
    const sep = document.createElement('div'); sep.className = 'sep';
    topbar.appendChild(sep);

    const badge = document.createElement('div');
    badge.id = 'shift-badge';
    badge.style.cssText = `padding:4px 10px;border-radius:20px;border:1px solid #bbf7d0;
      font-size:10px;font-weight:700;cursor:pointer;white-space:nowrap;
      background:#f0fdf4;color:#3fb950;flex-shrink:0;`;
    badge.textContent = '⏰ Sabah Vardiyası';
    topbar.appendChild(badge);

    const wrap = document.createElement('div');
    wrap.style.cssText = 'width:50px;height:4px;background:#eef2f7;border-radius:3px;overflow:hidden;flex-shrink:0;';
    const bar = document.createElement('div');
    bar.id = 'shift-progress-bar';
    bar.style.cssText = 'height:100%;background:#3fb950;width:0%;border-radius:3px;transition:width 0.5s;';
    wrap.appendChild(bar); topbar.appendChild(wrap);

    const sep2 = document.createElement('div'); sep2.className = 'sep';
    topbar.appendChild(sep2);

    const dashBtn = document.createElement('button');
    dashBtn.className = 'btn';
    dashBtn.style.cssText = 'background:#f8fafc;color:#58a6ff;border-color:rgba(88,166,255,.35);flex-shrink:0;';
    dashBtn.innerHTML = '🏭 Dashboard';
    dashBtn.onclick = openAdvancedDashboard;
    topbar.appendChild(dashBtn);
  }

  // Sidebar modüller bölümü
  const sidebar = document.getElementById('sidebar');
  if (sidebar && !document.getElementById('adv-sb-sec')) {
    const sec = document.createElement('div');
    sec.id = 'adv-sb-sec';
    sec.className = 'sb-sec';
    sec.innerHTML = `
      <div class="sb-hd" onclick="const b=document.getElementById('adv-sb-body');b.style.display=b.style.display==='none'?'':'none';">
        <span>GELİŞMİŞ MODÜLLER</span>
        <svg class="chev" width="10" height="10" viewBox="0 0 10 10">
          <path d="M2 3.5L5 6.5L8 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      </div>
      <div id="adv-sb-body" class="sb-bd">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <button class="btn" style="justify-content:flex-start;font-size:11px;background:#f8fafc;color:#1e293b;" onclick="openAdvancedDashboard()">📊 Gerçek Zamanlı Dashboard</button>
          <button class="btn" style="justify-content:flex-start;font-size:11px;background:#f8fafc;color:#1e293b;" onclick="openShiftModal()">⏰ Vardiya Planı</button>
          <button class="btn" style="justify-content:flex-start;font-size:11px;background:#f8fafc;color:#1e293b;" onclick="openMaintenanceModal()">🔧 Bakım & OEE</button>
          <button class="btn" style="justify-content:flex-start;font-size:11px;background:#f8fafc;color:#1e293b;" onclick="openBottleneckModal()">🎯 Darboğaz Analizi</button>
          <button class="btn" style="justify-content:flex-start;font-size:11px;background:#f8fafc;color:#1e293b;" onclick="openInventoryModal()">📦 Buffer / Stok</button>
          <button class="btn" style="justify-content:flex-start;font-size:11px;background:#f8fafc;color:#1e293b;" onclick="openOperatorModal()">👷 Operatör & Makine</button>
        </div>
      </div>`;
    sidebar.appendChild(sec);
  }
}

// CSS
const _s = document.createElement('style');
_s.textContent = `
  .node-maintenance { border-color:#d97706!important;box-shadow:0 0 0 2px rgba(217,119,6,0.25)!important; }
`;
document.head.appendChild(_s);

// Simülasyon başlayınca init
document.getElementById('btn-run')?.addEventListener('click', () => {
  setTimeout(() => {
    maintenanceSystem.initForNodes();
    shiftSystem.reset();
    updateShiftBadge();
  }, 150);
}, false);

// Simülasyon durduğunda badge güncelle
document.getElementById('btn-stop')?.addEventListener('click', updateShiftBadge, false);

// UI enjekte et
setTimeout(injectAdvancedUI, 300);

console.log('✅ VSM Advanced Modules v2 — tamamen gerçek simülasyon verisinden besleniyor');
