// 키오스크 SOS 프로토타입 — SOS 호출→AI 가이드→화면연동→본인 발급 클로즈드루프 시연

// ── 시나리오 상태 머신 ─────────────────────────────────────
// idle → stuck(막힘) → sos-ai(AI 1차) → consent(동의) → linked(화면연동) → privacy(본인확인 차단) → done
let stage = 'idle';
let aiTried = false;

const $ = id => document.getElementById(id);

function setStage(next) {
  stage = next;
  renderKiosk();
  renderSupport();
  renderTimeline();
}

// ── 진행 타임라인 ─────────────────────────────────────────
const TIMELINE = [
  { key: 'idle',    label: '발급 진행' },
  { key: 'stuck',   label: '막힘 발생' },
  { key: 'sos-ai',  label: 'SOS → AI 1차 가이드' },
  { key: 'consent', label: '사람 연결 · 화면연동 동의' },
  { key: 'linked',  label: '화면연동 안내 (오버레이)' },
  { key: 'privacy', label: '본인확인 — 연동 자동차단' },
  { key: 'done',    label: '발급 완료 · 로그 폐기' },
];
const STAGE_ORDER = TIMELINE.map(t => t.key);

function renderTimeline() {
  const idx = STAGE_ORDER.indexOf(stage);
  $('timeline').innerHTML = TIMELINE.map((t, i) => `
    <div class="tl-step ${i < idx ? 'past' : ''} ${i === idx ? 'now' : ''}">
      <span class="tl-dot">${i < idx ? '✓' : i + 1}</span>
      <span class="tl-label">${t.label}</span>
    </div>`).join('<div class="tl-line"></div>');
}

// ── 키오스크 화면 ─────────────────────────────────────────
function renderKiosk() {
  const screen = $('kiosk-screen');
  const sosVisible = ['idle', 'stuck'].includes(stage);
  const overlayOn = stage === 'linked';
  const privacyOn = stage === 'privacy';

  if (stage === 'idle' || stage === 'stuck' || stage === 'sos-ai' || stage === 'consent' || stage === 'linked') {
    screen.innerHTML = `
      <div class="k-head">
        <span class="k-title">주민등록표 등본 발급</span>
        <span class="k-step">3/5 단계 · 발급 옵션 선택</span>
      </div>
      <div class="k-body">
        <p class="k-q">수수료 면제 대상에 해당하십니까?</p>
        <div class="k-options">
          <button class="k-opt" data-opt="a">국민기초생활수급자</button>
          <button class="k-opt" data-opt="b">국가유공자 본인·유족</button>
          <button class="k-opt ${overlayOn ? 'guided' : ''}" data-opt="c" id="k-target">
            해당 없음 (일반 발급 · 400원)
            ${overlayOn ? '<span class="guide-ring"></span><span class="guide-tip">상담원 안내: 이 버튼을 눌러주세요</span>' : ''}
          </button>
          <button class="k-opt" data-opt="d">장애인등록 본인</button>
        </div>
        ${stage === 'stuck' ? '<p class="k-stuck">…화면이 어렵다면 우측 하단 <b>SOS</b>를 눌러보세요</p>' : ''}
      </div>
      ${overlayOn ? '<div class="overlay-banner">🔗 화면연동 중 — 상담원에게 <b>안내용 오버레이</b>만 공유됩니다 (입력값·개인정보 미전송)</div>' : ''}
      <button class="sos-btn ${stage === 'stuck' ? 'pulse' : ''}" id="sos" ${['sos-ai','consent','linked'].includes(stage) ? 'disabled' : ''}>
        SOS<small>도움 요청</small>
      </button>`;
    const target = $('k-target');
    if (target && overlayOn) target.addEventListener('click', () => setStage('privacy'));
    const sos = $('sos');
    if (sos && !sos.disabled) sos.addEventListener('click', () => setStage('sos-ai'));
    document.querySelectorAll('.k-opt:not(#k-target)').forEach(b => {
      b.addEventListener('click', () => { if (stage === 'idle') setStage('stuck'); });
    });
    if (stage === 'idle') {
      // 데모 자동 진입: 첫 화면에서 3초 후 막힘 상태 유도 문구
      setTimeout(() => { if (stage === 'idle') setStage('stuck'); }, 2600);
    }
  }

  if (privacyOn) {
    screen.innerHTML = `
      <div class="k-head">
        <span class="k-title">주민등록표 등본 발급</span>
        <span class="k-step">4/5 단계 · 본인확인</span>
      </div>
      <div class="k-body">
        <div class="privacy-box">
          <span class="lock">🔒</span>
          <p><b>화면연동이 자동 일시차단되었습니다</b></p>
          <p class="privacy-sub">본인확인·발급 단계는 전 과정 <b>본인 단독</b>으로 진행됩니다.<br>상담원에게는 "본인확인 진행 중" 상태만 표시됩니다.</p>
        </div>
        <p class="k-q">지문을 스캐너에 올려주세요</p>
        <button class="k-opt primary" id="k-finger">지문 인식 완료 (시연)</button>
      </div>`;
    $('k-finger').addEventListener('click', () => setStage('done'));
  }

  if (stage === 'done') {
    screen.innerHTML = `
      <div class="k-head">
        <span class="k-title">주민등록표 등본 발급</span>
        <span class="k-step">5/5 단계 · 완료</span>
      </div>
      <div class="k-body center">
        <span class="done-icon">✓</span>
        <p class="k-q">발급이 완료되었습니다</p>
        <p class="done-sub">출력구에서 등본을 수령하세요 (수수료 400원)</p>
        <div class="log-box">
          <b>세션 종료 처리</b>
          <ul>
            <li>화면연동 세션 로그 — <b>비식별화 후 미보관</b></li>
            <li>막힘 세션 완료율 KPI에 1건 반영 (현장 마무리 성공)</li>
            <li>110·창구 재방문 없이 종결</li>
          </ul>
        </div>
        <button class="k-opt" id="k-restart">처음부터 다시 시연</button>
      </div>`;
    $('k-restart').addEventListener('click', () => { aiTried = false; setStage('idle'); });
    bumpKpi();
  }
}

// ── 지원 패널 (AI 가이드 / 상담원) ─────────────────────────
function renderSupport() {
  const panel = $('support-body');

  if (stage === 'idle' || stage === 'stuck') {
    panel.innerHTML = `
      <div class="sp-empty">
        <p>대기 중 — 이용자가 <b>SOS</b>를 누르면 1차로 AI 음성가이드가,
        미해결 시 상담원이 연결됩니다.</p>
        <p class="sp-cost">연결 인력: 110 정부민원안내콜센터 · 지자체 콜센터 · 디지털배움터 도우미 (한시 연계, 신규 채용 없음)</p>
      </div>`;
    return;
  }

  if (stage === 'sos-ai') {
    panel.innerHTML = `
      <div class="chat">
        <div class="bubble ai">
          <span class="who">AI 음성가이드 <i>♪ 음성 동시 안내</i></span>
          지금 <b>수수료 면제 대상 선택</b> 화면에 계세요.
          기초생활수급자·국가유공자 등이 아니시라면
          <b>'해당 없음 (일반 발급)'</b>을 누르시면 됩니다. 수수료는 400원이에요.
        </div>
        <div class="bubble ai small">
          글씨가 작게 보이면 <b>쉬움 모드</b>(글씨확대·고대비·천천히)로 바꿔드릴 수도 있어요.
        </div>
      </div>
      <div class="sp-actions">
        <button class="sp-btn ok" id="ai-solved">해결됐어요 → 계속 진행</button>
        <button class="sp-btn esc" id="ai-human">잘 모르겠어요 → 사람 연결</button>
      </div>
      <p class="sp-note">1차 AI 자동안내 = 저비용 필터 — 여기서 해결되면 상담인력 부하 없이 종결됩니다 (KPI ⓑ AI 자체해결률).</p>`;
    $('ai-solved').addEventListener('click', () => { aiTried = true; setStage('privacy'); });
    $('ai-human').addEventListener('click', () => { aiTried = true; setStage('consent'); });
    return;
  }

  if (stage === 'consent') {
    panel.innerHTML = `
      <div class="consent-card">
        <h4>화면연동 원격지원 동의 (이번 1건에 한함)</h4>
        <ul>
          <li>상담원이 <b>안내용 가이드 오버레이</b>로 같은 화면을 봅니다 — 화면 미러링이 아니며 입력값·개인정보는 전송되지 않습니다.</li>
          <li>입력보조는 메뉴 이동·언어변경·글자크기 등 <b>비민감 단순조작</b>에 한정됩니다.</li>
          <li><b>본인확인·발급버튼은 전 과정 본인이 직접</b> 진행합니다 (해당 단계 연동 자동차단).</li>
          <li>세션 종료 시 로그는 비식별화되어 보관하지 않습니다.</li>
        </ul>
        <div class="sp-actions">
          <button class="sp-btn ok" id="consent-yes">동의하고 상담원 연결</button>
          <button class="sp-btn" id="consent-no">동의 안 함 (음성상담만)</button>
        </div>
      </div>`;
    $('consent-yes').addEventListener('click', () => setStage('linked'));
    $('consent-no').addEventListener('click', () => setStage('sos-ai'));
    return;
  }

  if (stage === 'linked') {
    panel.innerHTML = `
      <div class="agent-head">
        <span class="agent-avatar">상담원</span>
        <span class="agent-name">110 콜센터 박민서 상담사 <i class="live">● 화면연동 중</i></span>
      </div>
      <div class="chat">
        <div class="bubble agent">
          화면 함께 보고 있어요. 어르신, 지금 화면에서
          <b>세 번째 '해당 없음 (일반 발급)' 버튼</b>에 표시를 해드렸어요.
          그 버튼을 직접 눌러주시면 됩니다.
        </div>
        <div class="bubble agent small">
          ※ 상담원은 버튼을 대신 누를 수 없고, 안내 표시만 할 수 있습니다 (가드레일).
        </div>
      </div>
      <p class="sp-note">← 왼쪽 키오스크 화면의 <b>초록 점멸 표시</b>가 상담원 오버레이입니다. 직접 눌러 진행하세요.</p>`;
    return;
  }

  if (stage === 'privacy') {
    panel.innerHTML = `
      <div class="agent-head">
        <span class="agent-avatar">상담원</span>
        <span class="agent-name">110 콜센터 박민서 상담사 <i class="paused">⏸ 연동 일시차단</i></span>
      </div>
      <div class="chat">
        <div class="bubble agent">
          본인확인 단계로 들어가셔서 제 화면에서는 더 이상 보이지 않아요.
          지문 인식 끝나시면 발급까지 자동으로 진행됩니다. 끝까지 기다릴게요.
        </div>
      </div>
      <div class="privacy-note">🔒 상담원 화면: "본인확인 진행 중" 상태 표시만 제공 — 지문·주민번호 등 민감정보 차단</div>`;
    return;
  }

  if (stage === 'done') {
    panel.innerHTML = `
      <div class="chat">
        <div class="bubble agent">
          발급 완료 확인했습니다. 오늘처럼 막히실 땐 언제든 SOS 눌러주세요. 좋은 하루 되세요!
        </div>
      </div>
      <div class="result-card">
        <b>이번 세션 결과</b>
        <ul>
          <li>막힘 → 현장 마무리 <b>성공</b> (창구 재방문 0회)</li>
          <li>경로: SOS → AI 1차 ${aiTried ? '→ 상담원 화면연동' : ''} → 본인 발급</li>
          <li>세션 로그 비식별 폐기 완료</li>
        </ul>
      </div>`;
    return;
  }
}

// ── KPI ───────────────────────────────────────────────────
const KPI_BASE = { sessions: 128, completed: 96, aiSolved: 41, revisitSaved: 87 };
let demoCompleted = 0;

function bumpKpi() { demoCompleted++; renderKpis(); }

function renderKpis() {
  const total = KPI_BASE.sessions + demoCompleted;
  const comp = KPI_BASE.completed + demoCompleted;
  $('kpi-complete').textContent = Math.round(comp / total * 100) + '%';
  $('kpi-sos').textContent = Math.round((comp - KPI_BASE.aiSolved) / (total - KPI_BASE.aiSolved) * 100) + '%';
  $('kpi-ai').textContent = Math.round(KPI_BASE.aiSolved / total * 100) + '%';
  $('kpi-revisit').textContent = (KPI_BASE.revisitSaved + demoCompleted) + '건';
}

// ── 초기화 ────────────────────────────────────────────────
renderKpis();
setStage('idle');
