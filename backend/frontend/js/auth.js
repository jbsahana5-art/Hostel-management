/* ========================================================
   SAHAYA - Authentication & User State Manager
   ======================================================== */

const Auth = {
  currentUser: JSON.parse(localStorage.getItem('sahaya_user')) || null,

  isLoggedIn() {
    return !!localStorage.getItem('sahaya_token') && !!this.currentUser;
  },

  getUser() {
    return this.currentUser;
  },

  getToken() {
    return localStorage.getItem('sahaya_token');
  },

  setSession(token, user) {
    localStorage.setItem('sahaya_token', token);
    localStorage.setItem('sahaya_user', JSON.stringify(user));
    this.currentUser = user;
    
    // Set user language preference if saved
    if (user.preferred_language) {
      setLanguage(user.preferred_language);
    }
  },

  logout() {
    localStorage.removeItem('sahaya_token');
    localStorage.removeItem('sahaya_user');
    this.currentUser = null;
    window.location.reload();
  },

  // Demo Credentials Auto-Fill
  fillDemoCredentials(role, customEmail = null) {
    const emailField = document.getElementById('loginEmail');
    const passwordField = document.getElementById('loginPassword');

    if (customEmail) {
      if (emailField) emailField.value = customEmail;
      if (passwordField) passwordField.value = 'password123';
      return;
    }

    if (role === 'student') {
      if (emailField) emailField.value = 'arjun@sahaya.com';
      if (passwordField) passwordField.value = 'password123';
    } else if (role === 'admin' || role === 'warden') {
      if (emailField) emailField.value = 'admin@sahaya.com';
      if (passwordField) passwordField.value = 'password123';
    } else if (role === 'staff') {
      if (emailField) emailField.value = 'staff@sahaya.com';
      if (passwordField) passwordField.value = 'password123';
    }
  }
};
