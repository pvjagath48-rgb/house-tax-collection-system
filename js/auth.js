document.addEventListener('DOMContentLoaded', function () {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const demoUsers = {
    citizen: {
      role: 'citizen',
      name: 'Asha Sharma',
      email: 'asha@example.test'
    },
    admin: {
      role: 'admin',
      name: 'Demo Administrator',
      email: 'admin@example.test'
    }
  };

  function startDemoSession(user, remember) {
    const storage = remember ? localStorage : sessionStorage;
    const otherStorage = remember ? sessionStorage : localStorage;
    otherStorage.removeItem('digital-house-tax-user');
    storage.setItem('digital-house-tax-user', JSON.stringify(user));
    window.location.href = user.role === 'admin' ? 'admin-dashboard.html' : 'citizen-dashboard.html';
  }

  if (loginForm) {
    const loginMessage = document.getElementById('loginMessage');

    document.querySelectorAll('[data-demo-role]').forEach(function (button) {
      button.addEventListener('click', function () {
        const role = this.getAttribute('data-demo-role');
        const user = demoUsers[role];
        if (!user) return;

        loginMessage.textContent = `Opening the ${role} demo…`;
        loginMessage.className = 'form-message success';
        startDemoSession(user, false);
      });
    });

    const requestedDemo = new URLSearchParams(window.location.search).get('demo');
    if (requestedDemo && demoUsers[requestedDemo]) {
      document.querySelector(`[data-demo-role="${requestedDemo}"]`)?.focus();
    }

    loginForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value.trim();
      const messageBox = loginMessage;

      if (!email || !password) {
        messageBox.textContent = 'Please enter both email and password.';
        messageBox.className = 'form-message error';
        return;
      }

      const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!isValidEmail) {
        messageBox.textContent = 'Please enter a valid email address.';
        messageBox.className = 'form-message error';
        return;
      }

      const button = loginForm.querySelector('button[type="submit"]');
      const originalText = button.textContent;
      button.textContent = 'Signing in...';
      button.disabled = true;

      setTimeout(function () {
        startDemoSession({
          email: email,
          name: email.split('@')[0],
          role: 'citizen'
        }, document.getElementById('rememberMe').checked);
        messageBox.textContent = 'Demo sign-in successful. Opening the citizen dashboard…';
        messageBox.className = 'form-message success';
      }, 700);

      setTimeout(function () {
        button.textContent = originalText;
        button.disabled = false;
      }, 1400);
    });
  }

  if (registerForm) {
    const passwordInput = document.getElementById('registerPassword');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const messageBox = document.getElementById('registerMessage');
    const strengthBox = document.getElementById('passwordStrength');

    function updatePasswordStrength(value) {
      const hasLength = value.length >= 8;
      const hasNumber = /\d/.test(value);
      const hasLetter = /[a-zA-Z]/.test(value);
      const hasSymbol = /[^a-zA-Z0-9]/.test(value);

      const score = [hasLength, hasNumber, hasLetter, hasSymbol].filter(Boolean).length;

      if (!value) {
        strengthBox.textContent = 'Password strength: weak';
        strengthBox.style.color = '#6b7280';
        return;
      }

      if (score <= 2) {
        strengthBox.textContent = 'Password strength: weak';
        strengthBox.style.color = '#d94d4d';
      } else if (score === 3) {
        strengthBox.textContent = 'Password strength: medium';
        strengthBox.style.color = '#e5a63d';
      } else {
        strengthBox.textContent = 'Password strength: strong';
        strengthBox.style.color = '#2f9d63';
      }
    }

    passwordInput.addEventListener('input', function () {
      updatePasswordStrength(this.value);
    });

    registerForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const fullName = document.getElementById('fullName').value.trim();
      const email = document.getElementById('registerEmail').value.trim();
      const mobile = document.getElementById('phoneNumber').value.trim();
      const password = passwordInput.value.trim();
      const confirmPassword = confirmPasswordInput.value.trim();
      const termsAccepted = document.getElementById('termsAccept').checked;

      if (!fullName || !email || !mobile || !password || !confirmPassword) {
        messageBox.textContent = 'Please complete all form fields.';
        messageBox.className = 'form-message error';
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        messageBox.textContent = 'Please enter a valid email address.';
        messageBox.className = 'form-message error';
        return;
      }

      if (password.length < 8) {
        messageBox.textContent = 'Password must be at least 8 characters long.';
        messageBox.className = 'form-message error';
        return;
      }

      if (password !== confirmPassword) {
        messageBox.textContent = 'Passwords do not match.';
        messageBox.className = 'form-message error';
        return;
      }

      if (!termsAccepted) {
        messageBox.textContent = 'Please accept the terms before registering.';
        messageBox.className = 'form-message error';
        return;
      }

      messageBox.textContent = 'Registration submitted successfully. This is a demo registration only and no real database was used.';
      messageBox.className = 'form-message success';
      registerForm.reset();
      updatePasswordStrength('');
    });
  }
});
