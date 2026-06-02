const state = {
  apiBase: '',
  token: '',
  rooms: [],
  difficulties: [],
  selectedRoom: '',
  selectedDifficulty: '',
  prices: { adult: 7000, youth: 5000 },
  submitting: false
};

const $ = selector => document.querySelector(selector);
const fmt = value => `${Number(value || 0).toLocaleString('ko-KR')}원`;

const teamNames = [
  '점프스타', '번쩍팀', '달봉원정대', '탈출고수', '오늘의승자',
  '빠른발', '침착한팀', '해피점퍼', '도전왕', '미션클리어'
];

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  window.setTimeout(() => el.classList.remove('show'), 3200);
}

function updateApiNotice(message, isError = false) {
  const el = $('#apiNotice');
  el.textContent = message;
  el.classList.toggle('error', isError);
}

function showResult(message, isError = false) {
  const el = $('#result');
  el.hidden = false;
  el.className = isError ? 'result error' : 'result';
  el.innerHTML = message;
}

function formatApiError(error) {
  if (error instanceof TypeError || /failed to fetch/i.test(error.message || '')) {
    return `API 서버에 연결할 수 없습니다. 주소(${state.apiBase})의 DNS, 포트, CORS, HTTPS 설정을 확인해 주세요.`;
  }
  return error.message || '예약 접수에 실패했습니다.';
}

function nearest20Slot(base = new Date()) {
  const date = new Date(base);
  const minutes = date.getHours() * 60 + date.getMinutes();
  const rounded = Math.ceil(minutes / 20) * 20;
  return `${String(Math.floor(rounded / 60) % 24).padStart(2, '0')}:${String(rounded % 60).padStart(2, '0')}`;
}

function buildTimes() {
  const select = $('#time');
  const start = nearest20Slot();
  const [startHour, startMinute] = start.split(':').map(Number);
  let startMinutes = Math.max(10 * 60, startHour * 60 + startMinute);
  const endMinutes = 23 * 60;
  if (startMinutes > endMinutes) startMinutes = endMinutes;

  select.innerHTML = '';
  for (let minutes = startMinutes; minutes <= endMinutes; minutes += 20) {
    const value = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  }
}

function renderOptions() {
  $('#roomOptions').innerHTML = state.rooms.map(room => (
    `<button class="choice" type="button" role="radio" aria-checked="${room.id === state.selectedRoom}" data-room="${room.id}">
      <strong>${room.name}</strong>
      ${room.description ? `<span>${room.description}</span>` : ''}
    </button>`
  )).join('');

  $('#difficultyOptions').innerHTML = state.difficulties.map(difficulty => (
    `<button class="difficulty" type="button" role="radio" aria-checked="${difficulty.id === state.selectedDifficulty}" data-difficulty="${difficulty.id}">
      <strong>${difficulty.name}${difficulty.stars ? ` <span>${difficulty.stars}</span>` : ''}</strong>
      <span>${difficulty.description || ''}</span>
    </button>`
  )).join('');

  document.querySelectorAll('[data-room]').forEach(button => {
    button.addEventListener('click', () => {
      state.selectedRoom = button.dataset.room;
      renderOptions();
      refreshSummary();
    });
  });

  document.querySelectorAll('[data-difficulty]').forEach(button => {
    button.addEventListener('click', () => {
      state.selectedDifficulty = button.dataset.difficulty;
      renderOptions();
      refreshSummary();
    });
  });
}

async function loadConfig() {
  try {
    const response = await fetch('./config/default.json', { cache: 'no-store' });
    const config = await response.json();
    state.apiBase = config.apiBase || '';
    state.token = config.publicReservationToken || config.reservationToken || '';
    state.rooms = config.rooms || [];
    state.difficulties = config.difficulties || [];
    state.prices = { ...state.prices, ...(config.prices || {}) };
    $('#shopName').textContent = config.shopName || '점핑배틀';
    updateApiNotice(state.apiBase ? `예약 API: ${state.apiBase}` : '예약 API 주소가 설정되지 않았습니다.', !state.apiBase);
  } catch {
    updateApiNotice('설정 파일을 읽지 못했습니다.', true);
    toast('설정 파일을 읽지 못했습니다.');
  }

  if (!state.rooms.length) {
    state.rooms = [
      { id: 'C2', name: '소형 C2', description: '2~4명' },
      { id: 'B1', name: '대형 B1', description: '4~8명' },
      { id: 'C1', name: '소형 C1', description: '2~4명' },
      { id: 'A1', name: '중형 A1', description: '2~6명' }
    ];
  }

  if (!state.difficulties.length) {
    state.difficulties = [
      { id: '키즈', name: '키즈', stars: '☆' },
      { id: '베이직', name: '베이직', stars: '★' },
      { id: '여름', name: '여름', stars: '★☆' },
      { id: '이지', name: '이지', stars: '★★' },
      { id: '우주', name: '우주', stars: '★★☆' },
      { id: '노말', name: '노멀', stars: '★★★' },
      { id: '산타', name: '산타', stars: '★★★☆' },
      { id: '하드', name: '하드', stars: '★★★★' },
      { id: '챌린저', name: '챌린저', stars: '★★★★☆' }
    ];
  }
}

function refreshSummary() {
  const adult = Number($('#adultCount').value || 0);
  const youth = Number($('#youthCount').value || 0);
  const total = adult * state.prices.adult + youth * state.prices.youth;
  const room = state.rooms.find(item => item.id === state.selectedRoom)?.name || '방 미선택';
  const difficulty = state.difficulties.find(item => item.id === state.selectedDifficulty)?.name || '난이도 미선택';

  $('#priceText').textContent = fmt(total);
  $('#summaryText').textContent = `${room} · ${difficulty} · 총 ${adult + youth}명`;
}

function validate() {
  const adult = Number($('#adultCount').value || 0);
  const youth = Number($('#youthCount').value || 0);

  if (!state.apiBase) return 'API 주소가 설정되지 않았습니다.';
  if (!$('#date').value) return '예약 날짜를 선택해 주세요.';
  if (!$('#time').value) return '예약 시간을 선택해 주세요.';
  if (!state.selectedRoom) return '방을 선택해 주세요.';
  if (!state.selectedDifficulty) return '난이도를 선택해 주세요.';
  if (adult + youth <= 0) return '인원을 입력해 주세요.';
  if (!$('#teamName').value.trim()) return '팀명을 입력해 주세요.';
  if (!$('#agree23').checked) return '이용 안내 확인에 체크해 주세요.';
  return '';
}

function buildPayload() {
  const adult = Number($('#adultCount').value || 0);
  const youth = Number($('#youthCount').value || 0);
  const vehicle = $('#vehicle').value.trim();
  const phone = $('#phone').value.trim();

  return {
    date: $('#date').value,
    time: $('#time').value,
    room_id: state.selectedRoom,
    difficulty_id: state.selectedDifficulty,
    team_name: $('#teamName').value.trim(),
    adult_count: adult,
    youth_count: youth,
    phone,
    discount_amount: 0,
    memo: [
      vehicle ? `차량번호: ${vehicle}` : '',
      '주문폼 접수'
    ].filter(Boolean).join(' / ')
  };
}

async function submitReservation(payload) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['X-Reservation-Token'] = state.token;

  const response = await fetch(`${state.apiBase.replace(/\/$/, '')}/api/public/reservations`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  const text = await response.text();
  const isHtml = /text\/html/i.test(response.headers.get('Content-Type') || '') || /^\s*</.test(text);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { message: isHtml ? '' : text };
  }

  if (!response.ok || data.ok === false) {
    if (response.status === 404) {
      throw new Error(`API 경로를 찾지 못했습니다. ${state.apiBase}/api/public/reservations가 예약 API로 연결되는지 확인해 주세요.`);
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error('API 권한이 없습니다. 예약 생성용 토큰 또는 서버 권한 설정을 확인해 주세요.');
    }
    throw new Error(data.message || `예약 접수에 실패했습니다. HTTP ${response.status}`);
  }

  return data;
}

function setSubmitting(value) {
  state.submitting = value;
  $('#submitBtn').disabled = value;
  $('#submitBtn').classList.toggle('loading', value);
  $('#submitLabel').textContent = value ? '예약 접수 중' : '예약 접수하기';
}

async function onSubmit(event) {
  event.preventDefault();
  if (state.submitting) return;

  const message = validate();
  if (message) {
    toast(message);
    return;
  }

  const payload = buildPayload();
  setSubmitting(true);

  try {
    const result = await submitReservation(payload);
    showResult(`<strong>예약이 접수되었습니다.</strong><br>${payload.time} · ${payload.team_name} · ${payload.adult_count + payload.youth_count}명`);
    $('#reservationForm').reset();
    state.selectedRoom = '';
    state.selectedDifficulty = '';
    renderOptions();
    buildTimes();
    refreshSummary();
    const ticketNo = result.ticket_no || result.reservation?.ticket_no;
    toast(ticketNo ? `접수 완료: ${ticketNo}` : '예약이 접수되었습니다.');
  } catch (error) {
    const message = formatApiError(error);
    updateApiNotice(message, true);
    showResult(`<strong>예약 접수 실패</strong><br>${message}`, true);
    toast(message);
  } finally {
    setSubmitting(false);
  }
}

function bindEvents() {
  $('#reservationForm').addEventListener('submit', onSubmit);
  $('#adultCount').addEventListener('input', refreshSummary);
  $('#youthCount').addEventListener('input', refreshSummary);
  $('#vehicle').addEventListener('input', event => {
    event.target.value = event.target.value.replace(/\D/g, '').slice(0, 4);
  });
  $('#suggestName').addEventListener('click', () => {
    $('#teamName').value = teamNames[Math.floor(Math.random() * teamNames.length)];
  });
}

async function boot() {
  $('#date').value = new Date().toISOString().slice(0, 10);
  buildTimes();
  await loadConfig();
  renderOptions();
  refreshSummary();
  bindEvents();
}

boot();
