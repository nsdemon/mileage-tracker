(function () {
  const API = '/api';

  // Haversine distance in miles
  function milesBetween(lat1, lon1, lat2, lon2) {
    const R = 3959; // Earth radius miles
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  let watchId = null;
  let tripStartTime = null;
  let lastLat = null;
  let lastLon = null;
  let totalMiles = 0;

  const tripStatus = document.getElementById('tripStatus');
  const tripMiles = document.getElementById('tripMiles');
  const gpsHint = document.getElementById('gpsHint');
  const btnStart = document.getElementById('btnStart');
  const btnStop = document.getElementById('btnStop');
  const tripList = document.getElementById('tripList');
  const emptyHistory = document.getElementById('emptyHistory');
  const lastOilChange = document.getElementById('lastOilChange');
  const btnOilChange = document.getElementById('btnOilChange');

  function setTracking(active) {
    if (active) {
      tripStatus.textContent = 'Tracking…';
      btnStart.disabled = true;
      btnStop.disabled = false;
    } else {
      tripStatus.textContent = 'Not tracking';
      btnStart.disabled = false;
      btnStop.disabled = true;
    }
  }

  function updateMilesDisplay() {
    tripMiles.textContent = totalMiles.toFixed(2) + ' mi';
  }

  function onPosition(position) {
    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    if (lastLat != null && lastLon != null) {
      const d = milesBetween(lastLat, lastLon, lat, lon);
      if (d < 0.5) totalMiles += d; // ignore huge jumps (bad GPS)
    }
    lastLat = lat;
    lastLon = lon;
    updateMilesDisplay();
  }

  function onError(err) {
    // Don't stop tracking — only End Trip clears the watch. Show message but keep watch active.
    gpsHint.textContent = 'GPS signal weak or updating… Keep the app open. Tap End Trip when done.';
    gpsHint.classList.remove('hidden');
  }

  function startTrip() {
    if (watchId != null) return;
    totalMiles = 0;
    lastLat = null;
    lastLon = null;
    tripStartTime = new Date();
    gpsHint.textContent = 'Tracking… Tap End Trip when you finish driving.';
    gpsHint.classList.add('hidden');

    watchId = navigator.geolocation.watchPosition(onPosition, onError, {
      enableHighAccuracy: true,
      maximumAge: 8000,
      timeout: 15000,
    });
    setTracking(true);
    updateMilesDisplay();
  }

  async function endTrip() {
    if (watchId == null) return;
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
    const endedAt = new Date();
    setTracking(false);

    if (tripStartTime && totalMiles >= 0) {
      const started_at = tripStartTime.toISOString();
      const ended_at = endedAt.toISOString();
      try {
        const res = await fetch(API + '/trips', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            started_at,
            ended_at,
            miles: Math.round(totalMiles * 100) / 100,
            notes: '',
          }),
        });
        if (res.ok) {
          loadTrips();
          loadToday();
          loadWeek();
        }
      } catch (e) {
        gpsHint.textContent = 'Could not save trip: ' + e.message;
        gpsHint.classList.remove('hidden');
      }
    }

    totalMiles = 0;
    lastLat = null;
    lastLon = null;
    tripStartTime = null;
    updateMilesDisplay();
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function weekRange() {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    return {
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
    };
  }

  async function loadToday() {
    const today = todayStr();
    try {
      const [milesRes, tripsRes] = await Promise.all([
        fetch(API + '/miles?start=' + today + '&end=' + today),
        fetch(API + '/trips?limit=100'),
      ]);
      const milesData = await milesRes.json();
      const trips = await tripsRes.json();
      const total = milesData.miles != null ? Number(milesData.miles) : 0;
      document.getElementById('todayMiles').textContent = total.toFixed(2) + ' mi';

      const todayTrips = trips.filter((t) => t.ended_at && t.ended_at.startsWith(today));
      const listEl = document.getElementById('todayTripList');
      const emptyEl = document.getElementById('emptyToday');
      if (todayTrips.length === 0) {
        listEl.innerHTML = '';
        emptyEl.classList.remove('hidden');
        return;
      }
      emptyEl.classList.add('hidden');
      listEl.innerHTML = todayTrips
        .map((t) => {
          const end = new Date(t.ended_at);
          const timeStr = end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          const miles = parseFloat(t.miles).toFixed(2);
          return `<li><span class="date">${timeStr}</span><span class="miles">${miles} mi</span></li>`;
        })
        .join('');
    } catch (e) {
      document.getElementById('todayMiles').textContent = '—';
      document.getElementById('emptyToday').textContent = 'Could not load today\'s data.';
      document.getElementById('emptyToday').classList.remove('hidden');
    }
  }

  async function loadWeek() {
    const { start, end } = weekRange();
    try {
      const [milesRes, tripsRes] = await Promise.all([
        fetch(API + '/miles?start=' + start + '&end=' + end),
        fetch(API + '/trips?limit=100'),
      ]);
      const milesData = await milesRes.json();
      const trips = await tripsRes.json();
      const total = milesData.miles != null ? Number(milesData.miles) : 0;
      document.getElementById('weekMiles').textContent = total.toFixed(2) + ' mi';

      const listEl = document.getElementById('weekTripList');
      const emptyEl = document.getElementById('emptyWeek');
      const inRange = trips.filter((t) => {
        if (!t.ended_at) return false;
        const d = t.ended_at.slice(0, 10);
        return d >= start && d <= end;
      });
      if (inRange.length === 0) {
        listEl.innerHTML = '';
        emptyEl.classList.remove('hidden');
        return;
      }
      emptyEl.classList.add('hidden');
      listEl.innerHTML = inRange
        .map((t) => {
          const endDate = new Date(t.ended_at);
          const dateStr = endDate.toLocaleDateString();
          const miles = parseFloat(t.miles).toFixed(2);
          return `<li><span class="date">${dateStr}</span><span class="miles">${miles} mi</span></li>`;
        })
        .join('');
    } catch (e) {
      document.getElementById('weekMiles').textContent = '—';
      document.getElementById('emptyWeek').textContent = 'Could not load weekly data.';
      document.getElementById('emptyWeek').classList.remove('hidden');
    }
  }

  async function loadTrips() {
    try {
      const res = await fetch(API + '/trips?limit=50');
      const trips = await res.json();
      const tripListEl = document.getElementById('tripList');
      const emptyHistoryEl = document.getElementById('emptyHistory');
      if (trips.length === 0) {
        tripListEl.innerHTML = '';
        emptyHistoryEl.classList.remove('hidden');
        return;
      }
      emptyHistoryEl.classList.add('hidden');
      tripListEl.innerHTML = trips
        .map((t) => {
          const end = new Date(t.ended_at);
          const dateStr = end.toLocaleDateString();
          const miles = parseFloat(t.miles).toFixed(2);
          return `<li><span class="date">${dateStr}</span><span class="miles">${miles} mi</span></li>`;
        })
        .join('');
    } catch (e) {
      document.getElementById('emptyHistory').textContent = 'Could not load trips.';
      document.getElementById('emptyHistory').classList.remove('hidden');
    }
  }

  function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
    const tab = document.querySelector('.tab[data-tab="' + tabName + '"]');
    const panelId = tabName === 'today' ? 'panelToday' : tabName === 'week' ? 'panelWeek' : 'panelTrips';
    const panel = document.getElementById(panelId);
    if (tab) tab.classList.add('active');
    if (panel) {
      panel.classList.remove('hidden');
      if (tabName === 'today') loadToday();
      else if (tabName === 'week') loadWeek();
      else if (tabName === 'trips') loadTrips();
    }
  }

  async function loadLastOilChange() {
    try {
      const res = await fetch(API + '/settings/last_oil_change');
      const data = await res.json();
      lastOilChange.textContent = data.last_oil_change || '—';
    } catch (_) {
      lastOilChange.textContent = '—';
    }
  }

  async function setOilChangeToday() {
    const date = new Date().toISOString().slice(0, 10);
    try {
      await fetch(API + '/settings/last_oil_change', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date }),
      });
      lastOilChange.textContent = date;
    } catch (e) {
      alert('Failed to update: ' + e.message);
    }
  }

  btnStart.addEventListener('click', startTrip);
  btnStop.addEventListener('click', endTrip);
  btnOilChange.addEventListener('click', setOilChangeToday);

  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });

  loadTrips();
  loadToday();
  loadWeek();
  loadLastOilChange();
})();
