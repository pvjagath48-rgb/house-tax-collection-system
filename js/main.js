document.addEventListener('DOMContentLoaded', function () {
  const pageLoader = document.getElementById('pageLoader');
  if (pageLoader) {
    pageLoader.hidden = false;
    window.requestAnimationFrame(function () {
      pageLoader.classList.add('is-exiting');
      window.setTimeout(function () {
        pageLoader.hidden = true;
      }, 200);
    });
  }

  function readCurrentUser() {
    const serializedUser = localStorage.getItem('digital-house-tax-user') ||
      sessionStorage.getItem('digital-house-tax-user');
    if (!serializedUser) return null;

    try {
      return JSON.parse(serializedUser);
    } catch (error) {
      localStorage.removeItem('digital-house-tax-user');
      sessionStorage.removeItem('digital-house-tax-user');
      return null;
    }
  }

  function applyTheme(theme) {
    const nextTheme = theme === 'dark' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', nextTheme);
    localStorage.setItem('digital-house-tax-theme-v2', nextTheme);

    document.querySelectorAll('.theme-toggle-icon').forEach(function (icon) {
      if (!icon) return;
      const isDark = nextTheme === 'dark';
      icon.classList.toggle('bi-moon-stars-fill', isDark);
      icon.classList.toggle('bi-sun-fill', !isDark);
      icon.classList.remove('bi-moon-stars', 'bi-sun');
    });
  }

  const savedTheme = localStorage.getItem('digital-house-tax-theme-v2');
  const initialTheme = savedTheme || 'dark';
  applyTheme(initialTheme);

  document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      const currentTheme = document.body.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
    });
  });

  const yearNodes = document.querySelectorAll('[data-current-year]');
  yearNodes.forEach(function (node) {
    node.textContent = new Date().getFullYear();
  });

  document.querySelectorAll('.toggle-password').forEach(function (button) {
    button.addEventListener('click', function () {
      const input = this.parentElement.querySelector('input');
      const icon = this.querySelector('i');
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      icon.classList.toggle('bi-eye', isPassword);
      icon.classList.toggle('bi-eye-slash', !isPassword);
      this.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    });
  });

  const logoutButton = document.getElementById('logoutBtn');
  if (logoutButton) {
    logoutButton.addEventListener('click', function () {
      const user = readCurrentUser();
      const storage = user && localStorage.getItem('digital-house-tax-user')
        ? localStorage
        : sessionStorage;
      storage.removeItem('digital-house-tax-user');
      window.location.href = 'login.html';
    });
  }

  const bodyPage = document.body.getAttribute('data-page');
  const protectedPages = {
    'citizen-dashboard': 'citizen',
    'property-details': 'citizen',
    'payment-history': 'citizen',
    'complaints': 'citizen',
    'admin-dashboard': 'admin',
    'manage-properties': 'admin',
    'manage-tax': 'admin'
  };

  if (protectedPages[bodyPage]) {
    const user = readCurrentUser();
    if (!user || user.role !== protectedPages[bodyPage]) {
      window.location.href = 'login.html';
      return;
    }
  }

  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealTargets = document.querySelectorAll(
      '.project-copy, .demo-role-card, .section-heading, .feature-card, .step-card, .benefit-card'
    );
    const revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealTargets.forEach(function (element, index) {
      element.classList.add('reveal-on-scroll');
      element.style.setProperty('--reveal-delay', `${Math.min(index % 4, 3) * 70}ms`);
      revealObserver.observe(element);
    });
  }

  function animateCounter(element) {
    const target = Number(element.getAttribute('data-count'));
    if (!Number.isFinite(target)) return;

    const startedAt = performance.now();
    const duration = 950;

    function updateCounter(now) {
      const progress = Math.min((now - startedAt) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 4);
      element.textContent = Math.round(target * easedProgress).toLocaleString('en-IN');
      if (progress < 1) window.requestAnimationFrame(updateCounter);
    }

    window.requestAnimationFrame(updateCounter);
  }

  const counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    counters.forEach(function (counter) {
      counterObserver.observe(counter);
    });
  } else {
    counters.forEach(animateCounter);
  }

  if (window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.magnetic-button').forEach(function (button) {
      button.addEventListener('pointermove', function (event) {
        const bounds = button.getBoundingClientRect();
        const offsetX = (event.clientX - bounds.left - bounds.width / 2) * 0.08;
        const offsetY = (event.clientY - bounds.top - bounds.height / 2) * 0.08;
        button.style.setProperty('--mag-x', `${offsetX.toFixed(1)}px`);
        button.style.setProperty('--mag-y', `${offsetY.toFixed(1)}px`);
      });

      button.addEventListener('pointerleave', function () {
        button.style.removeProperty('--mag-x');
        button.style.removeProperty('--mag-y');
      });
    });
  }

  const headerSearch = document.getElementById('headerSearch');
  if (headerSearch) {
    headerSearch.addEventListener('input', function () {
      const query = this.value.trim().toLowerCase();
      const rows = document.querySelectorAll('#citizenPropertyTable tr');
      rows.forEach(function (row) {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(query) ? '' : 'none';
      });
    });
  }
});
