/* ==============================
   script.js — Miyakojima Travel Guide
============================== */

// ── Navbar scroll + back-to-top ──
window.addEventListener('scroll', () => {
  document.getElementById('backToTop')
    .classList.toggle('visible', window.scrollY > 400);
});

// ── Mobile nav toggle ──
const navToggle = document.getElementById('navToggle');
const navLinks  = document.getElementById('navLinks');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => navLinks.classList.remove('open'))
  );
}

// ── Active nav highlight on scroll ──
const sections = document.querySelectorAll('section[id]');
const anchorMap = {};
document.querySelectorAll('.nav-links a[href^="#"]').forEach(a => {
  anchorMap[a.getAttribute('href').slice(1)] = a;
});
const sectionObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    const link = anchorMap[e.target.id];
    if (!link) return;
    if (e.isIntersecting) {
      Object.values(anchorMap).forEach(a => a.classList.remove('active'));
      link.classList.add('active');
    }
  });
}, { threshold: 0.35 });
sections.forEach(s => sectionObs.observe(s));

// ── Scroll reveal ──
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObs.unobserve(e.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

// ── Search tab switching ──
document.querySelectorAll('.stab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.stab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// ── Hotel area tab switching ──
document.querySelectorAll('.atab').forEach(btn => {
  btn.addEventListener('click', () => {
    const area = btn.dataset.area;
    document.querySelectorAll('.atab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.area-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const panel = document.getElementById('area-' + area);
    if (panel) {
      panel.classList.add('active');
      // 새로 표시된 패널의 reveal 요소 재감지
      panel.querySelectorAll('.reveal:not(.visible)').forEach(el => {
        el.classList.add('visible');
      });
    }
  });
});

// ── Set today's date in search box ──
(function setDates() {
  const ci = document.getElementById('checkin');
  const co = document.getElementById('checkout');
  if (!ci || !co) return;
  const now = new Date();
  const fmt = d => `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
  const dep = new Date(now); dep.setDate(dep.getDate() + 30);
  const ret = new Date(dep); ret.setDate(ret.getDate() + 4);
  ci.value = fmt(dep);
  co.value = fmt(ret);
})();

// ── Leaflet 항공 노선 지도 ──
function initFlightMap() {
  const el = document.getElementById('flightMap');
  if (!el || typeof L === 'undefined') return;

  const map = L.map('flightMap', {
    center: [31.5, 125.5],
    zoom: 5,
    zoomControl: true,
    scrollWheelZoom: false
  });

  // CARTO Voyager 타일
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> ' +
      '&copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
    subdomains: 'abcd'
  }).addTo(map);

  const ICN = [37.4602, 126.4407];
  const MMY = [24.7828, 125.2946];
  const CTRL = [31.5, 120.8];
  const N = 120;

  // 베지어 곡선 경로
  const pathPts = Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N, u = 1 - t;
    return [
      u*u*ICN[0] + 2*u*t*CTRL[0] + t*t*MMY[0],
      u*u*ICN[1] + 2*u*t*CTRL[1] + t*t*MMY[1]
    ];
  });

  function calcBearing(a, b) {
    const r = Math.PI / 180;
    const dLng = (b[1] - a[1]) * r;
    return Math.atan2(
      Math.sin(dLng) * Math.cos(b[0] * r),
      Math.cos(a[0] * r) * Math.sin(b[0] * r) -
      Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos(dLng)
    ) * 180 / Math.PI;
  }

  // 항공 경로 (점선)
  L.polyline(pathPts, {
    color: '#1677FF',
    weight: 2.5,
    dashArray: '8 6',
    opacity: 0.8
  }).addTo(map);

  // 마커 아이콘
  const dot = (color, size = 14) => L.divIcon({
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${color};border:3px solid #fff;
      box-shadow:0 2px 8px rgba(0,0,0,0.3);"></div>`,
    className: '', iconSize: [size, size], iconAnchor: [size/2, size/2], popupAnchor: [0, -size/2]
  });

  const planeFn = deg => L.divIcon({
    html: `<div style="
      font-size:22px;line-height:1;
      transform:rotate(${deg}deg);
      filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));">✈️</div>`,
    className: '', iconSize: [26, 26], iconAnchor: [13, 13]
  });

  L.marker(ICN, { icon: dot('#FF6B00') }).addTo(map)
    .bindPopup(
      '<b style="color:#1677FF">✈ 인천국제공항 (ICN)</b><br>' +
      '대한민국 · 경기도 인천시<br>' +
      '<small>미야코지마까지 직항 약 2시간 30분</small>'
    );

  L.marker(MMY, { icon: dot('#1677FF') }).addTo(map)
    .bindPopup(
      '<b style="color:#1677FF">🌊 미야코지마 공항 (MMY)</b><br>' +
      '일본 · 오키나와현 미야코지마시<br>' +
      '<small>에메랄드빛 낙원에 오신 것을 환영합니다!</small>'
    );

  // 비행기 애니메이션
  let step = 0;
  const initDeg = calcBearing(pathPts[0], pathPts[1]) - 90;
  const planeMk = L.marker(pathPts[0], { icon: planeFn(initDeg), zIndexOffset: 1000 }).addTo(map);

  setInterval(() => {
    step = (step + 1) % pathPts.length;
    const next = (step + 1) % pathPts.length;
    planeMk.setLatLng(pathPts[step]);
    planeMk.setIcon(planeFn(calcBearing(pathPts[step], pathPts[next]) - 90));
  }, 55);
}

if (typeof L !== 'undefined') {
  initFlightMap();
} else {
  window.addEventListener('load', initFlightMap);
}

// ── 실시간 날씨 (Open-Meteo — API 키 불필요) ──
const WMO_CODE = {
  0:  { icon: '☀️',  text: '맑음' },
  1:  { icon: '🌤️', text: '대체로 맑음' },
  2:  { icon: '⛅',  text: '구름 조금' },
  3:  { icon: '☁️',  text: '흐림' },
  45: { icon: '🌫️', text: '안개' },
  48: { icon: '🌫️', text: '결빙 안개' },
  51: { icon: '🌦️', text: '약한 이슬비' },
  53: { icon: '🌦️', text: '이슬비' },
  55: { icon: '🌧️', text: '강한 이슬비' },
  61: { icon: '🌧️', text: '약한 비' },
  63: { icon: '🌧️', text: '비' },
  65: { icon: '🌧️', text: '강한 비' },
  71: { icon: '🌨️', text: '약한 눈' },
  73: { icon: '🌨️', text: '눈' },
  75: { icon: '❄️',  text: '강한 눈' },
  77: { icon: '🌨️', text: '싸락눈' },
  80: { icon: '🌦️', text: '소나기' },
  81: { icon: '🌧️', text: '강한 소나기' },
  82: { icon: '⛈️',  text: '폭우' },
  85: { icon: '🌨️', text: '눈 소나기' },
  86: { icon: '❄️',  text: '강한 눈 소나기' },
  95: { icon: '⛈️',  text: '뇌우' },
  96: { icon: '⛈️',  text: '뇌우+우박' },
  99: { icon: '⛈️',  text: '강한 뇌우+우박' },
};

function getWmo(code) {
  return WMO_CODE[code] || { icon: '🌡️', text: '알 수 없음' };
}

async function fetchWeather(lat, lon, tz) {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&timezone=${encodeURIComponent(tz)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather fetch failed');
  const data = await res.json();
  return data.current;
}

function renderWeather(suffix, data) {
  const wmo = getWmo(data.weather_code);
  const iconEl = document.getElementById('hw-icon-' + suffix);
  const tempEl = document.getElementById('hw-temp-' + suffix);
  const condEl = document.getElementById('hw-cond-' + suffix);
  const humEl  = document.getElementById('hw-hum-'  + suffix);
  const windEl = document.getElementById('hw-wind-' + suffix);
  const feelEl = document.getElementById('hw-feel-' + suffix);

  if (iconEl) { iconEl.textContent = wmo.icon; iconEl.classList.remove('hw-loading'); }
  if (tempEl) { tempEl.textContent = Math.round(data.temperature_2m) + '°C'; }
  if (condEl) { condEl.textContent = wmo.text; }
  if (humEl)  { humEl.textContent  = '💧 ' + data.relative_humidity_2m + '%'; }
  if (windEl) { windEl.textContent = '💨 ' + Math.round(data.wind_speed_10m) + ' km/h'; }
  if (feelEl) { feelEl.textContent = '체감 ' + Math.round(data.apparent_temperature) + '°'; }
}

async function initWeather() {
  // loading 상태
  ['icn', 'mmy'].forEach(s => {
    const el = document.getElementById('hw-icon-' + s);
    if (el) el.classList.add('hw-loading');
  });

  try {
    const [icnData, mmyData] = await Promise.all([
      fetchWeather(37.4602, 126.4407, 'Asia/Seoul'),   // 인천국제공항
      fetchWeather(24.8050, 125.2810, 'Asia/Tokyo'),    // 미야코지마
    ]);
    renderWeather('icn', icnData);
    renderWeather('mmy', mmyData);

    const now = new Date();
    const fmt = d => `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')} 기준`;
    const updEl = document.getElementById('hwUpdated');
    if (updEl) updEl.textContent = '🔄 ' + fmt(now);
  } catch (e) {
    ['icn', 'mmy'].forEach(s => {
      const el = document.getElementById('hw-cond-' + s);
      if (el) el.textContent = '날씨 정보를 불러올 수 없습니다';
      const ic = document.getElementById('hw-icon-' + s);
      if (ic) { ic.textContent = '❓'; ic.classList.remove('hw-loading'); }
    });
  }
}

// 페이지 로드 후 날씨 fetch
window.addEventListener('load', initWeather);
// 10분마다 자동 갱신
setInterval(initWeather, 10 * 60 * 1000);
