const partialPath = 'partials/';

function loadPartial(name) {
  fetch(partialPath + name + '.html')
    .then(r => {
      if (!r.ok) throw new Error('Failed to load');
      return r.text();
    })
    .then(html => {
      document.getElementById('main-content').innerHTML = html;
      afterPartialLoaded(name);
    })
    .catch(err => {
      document.getElementById('main-content').innerHTML = '<p>Error loading page.</p>';
      console.error(err);
    });
}
//--------------------------------------------------------------------------//
function afterPartialLoaded(name) {
  updateLoginButton();

  if (name === 'home') {
    const btn = document.getElementById('see-prices-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        const from = document.getElementById('from').value.trim();
        const to = document.getElementById('to').value.trim();

        if (!from || !to) {
          alert('Please enter pickup and dropoff locations.');
          return;
        }
        if (!isLoggedIn()) {
          localStorage.setItem('pending_from', from);
          localStorage.setItem('pending_to', to);
          alert("Please login first.");
          loadPartial('login_choice');
          return;
        }
        localStorage.setItem('from', from);
        localStorage.setItem('to', to);
        loadPartial('drivers');
      });
    }
  }
//--------------------------------------------------------------------------//
  if (name === 'login_choice') {
    document.querySelectorAll('.login-card').forEach(card => {
      card.addEventListener('click', () => {
        const type = card.getAttribute('data-type');
        localStorage.setItem('selectedLoginType', type);
        loadPartial('login_form');
      });
    });
  }
//--------------------------------------------------------------------------//
  if (name === 'login_form') {
    const stored = localStorage.getItem('selectedLoginType') || 'passenger';
    const sel = document.getElementById('userType');
    if (sel) sel.value = stored;

    const loginBtn = document.getElementById('do-login');
    if (loginBtn) {
      loginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        loginUser();
      });
    }
  }

  if (name === 'drivers') {
    loadDrivers();
  }
}
//--------------------------------------------------------------------------//
function navigate(name) {
  if (name === 'home') loadPartial('home');
  if (name === 'help') loadPartial('help');
}
//--------------------------------------------------------------------------//
function updateLoginButton() {
  const btn = document.getElementById('login-logout-button');
  if (!btn) return;
  if (isLoggedIn()) {
    btn.textContent = 'Logout';
    btn.classList.remove('login-box');
    btn.onclick = handleLoginLogout;
  } else {
    btn.textContent = 'Login';
    btn.classList.add('login-box');
    btn.onclick = handleLoginLogout;
  }
}
//--------------------------------------------------------------------------//
function handleLoginLogout(e) {
  if (e) e.preventDefault();
  if (isLoggedIn()) {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userType');
    updateLoginButton();
    loadPartial('home');
  } else {
    loadPartial('login_choice');
  }
}
//--------------------------------------------------------------------------//
function isLoggedIn() {
  return localStorage.getItem('isLoggedIn') === 'true';
}
//------------------------------------------------------------------------//
function loginUser() {
  const username = document.getElementById('username')?.value.trim();
  const password = document.getElementById('password')?.value.trim();
  const userType = document.getElementById('userType')?.value || 'passenger';

  if (!username || !password) {
    alert('Please enter username and password.');
    return;
  }

  // fake authentication
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('userType', userType);

  // إذا عنده رحلة معلقة (pending) يروح للسائقين
  const pendingFrom = localStorage.getItem('pending_from');
  const pendingTo = localStorage.getItem('pending_to');
  if (pendingFrom && pendingTo && userType === 'passenger') {
    localStorage.setItem('from', pendingFrom);
    localStorage.setItem('to', pendingTo);
    localStorage.removeItem('pending_from');
    localStorage.removeItem('pending_to');
    loadPartial('drivers');
    updateLoginButton();
    return;
  }

  // التوجيه حسب نوع المستخدم
  if (userType === 'passenger') {
    loadPartial('home');
  } else if (userType === 'driver') {
    loadPartial('driver_dashboard');
  } else if (userType === 'admin') {
    loadPartial('admin_dashboard');
  }

  updateLoginButton();
}

//-------------------------------------------------------------------------//
function loadDrivers() {
  let jsonDrivers = [];
  fetch('drivers.json')
    .then(r => r.json())
    .then(data => {
      jsonDrivers = data;
      const localDrivers = JSON.parse(localStorage.getItem('drivers') || '[]');
      const allDrivers = [...jsonDrivers, ...localDrivers];

      const container = document.getElementById('drivers-list');
      container.innerHTML = '';
      allDrivers.forEach(driver => {
        if (averageRating(driver.name) < 2.5) return;

        const div = document.createElement('div');
        div.className = 'driver-item';
        div.innerHTML = `
          <div>${driver.name} - ${driver.car} (ETA: ${driver.arrival})</div>
          <button class="btn-wejha" onclick="selectDriver('${driver.name}')">Select</button>
        `;
        container.appendChild(div);
      });
    });
}
//-------------------------------------------------------------------------//
function selectDriver(name) {
  const container = document.getElementById('drivers-list');
  container.innerHTML = `
    <h3>Driver: ${name}</h3>
    <button onclick="finishRide('${name}')">Finish Ride</button>
  `;
}
//-------------------------------------------------------------------------//
function finishRide(name) {
  const container = document.getElementById('drivers-list');
  container.innerHTML = `
    <h3>Rate ${name}</h3>
    <div class="stars" data-driver="${name}">
      ${[1,2,3,4,5].map(i => `<span class="star" data-value="${i}">☆</span>`).join('')}
    </div>
  `;
  attachStarEvents();
}
//--------------------------------------------------------------------------//
function attachStarEvents() {
  document.querySelectorAll('.stars').forEach(stars => {
    stars.addEventListener('click', e => {
      if (e.target.classList.contains('star')) {
        const value = parseInt(e.target.getAttribute('data-value'));
        const driverName = stars.getAttribute('data-driver');
        saveRating(driverName, value);
        loadPartial('home');
      }
    });
  });
}
//--------------------------------------------------------------------------//
function saveRating(driver, value) {
  let ratings = JSON.parse(localStorage.getItem('ratings') || '{}');
  if (!ratings[driver]) ratings[driver] = [];
  ratings[driver].push(value);
  localStorage.setItem('ratings', JSON.stringify(ratings));
}
//--------------------------------------------------------------------------//
function averageRating(driver) {
  let ratings = JSON.parse(localStorage.getItem('ratings') || '{}');
  if (!ratings[driver] || ratings[driver].length === 0) return 5;
  const sum = ratings[driver].reduce((a, b) => a + b, 0);
  return sum / ratings[driver].length;
}
//--------------------------------------------------------------------------//
window.addEventListener('DOMContentLoaded', () => {
  updateLoginButton();
  loadPartial('home');
});
