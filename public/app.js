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
    gpsHint.textContent = 'Location error: ' + (err.message || 'unknown');
    gpsHint.classList.remove('hidden');
  }

  function startTrip() {
    if (watchId != null) return;
    totalMiles = 0;
    lastLat = null;
    lastLon = null;
    tripStartTime = new Date();
    gpsHint.textContent = 'Tracking your position…';
    gpsHint.classList.add('hidden');

    watchId = navigator.geolocation.watchPosition(onPosition, onError, {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 10000,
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
        if (res.ok) loadTrips();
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

  async function loadTrips() {
    try {
      const res = await fetch(API + '/trips?limit=50');
      const trips = await res.json();
      if (trips.length === 0) {
        tripList.innerHTML = '';
        emptyHistory.classList.remove('hidden');
        return;
      }
      emptyHistory.classList.add('hidden');
      tripList.innerHTML = trips
        .map((t) => {
          const end = new Date(t.ended_at);
          const dateStr = end.toLocaleDateString();
          const miles = parseFloat(t.miles).toFixed(2);
          return `<li><span class="date">${dateStr}</span><span class="miles">${miles} mi</span></li>`;
        })
        .join('');
    } catch (e) {
      emptyHistory.textContent = 'Could not load trips.';
      emptyHistory.classList.remove('hidden');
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

  loadTrips();
  loadLastOilChange();
})();
