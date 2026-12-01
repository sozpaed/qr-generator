/*
  app.js – Steuerung & QR-Code-Generierung v5
*/
(function() {
  'use strict';

  window.QR_CONFIG = {
    app_title: 'Unterrichtswerkzeug: QR-Code Generator',
    author: 'Vorname Nachname',
    home_url: '/index.html',
    home_url_relative: '../../index.html'
  };

  window.QR_CONTACT = {
    author: 'Vorname Nachname',
    email: 'kontakt@deine-domain.de'
  };

  function applyContactData(data) {
    if (!data) return;
    window.QR_CONTACT = Object.assign(window.QR_CONTACT, data);

    var authorEls = document.querySelectorAll('.dynamic-author');
    authorEls.forEach(function(el) { el.textContent = window.QR_CONTACT.author; });

    var emailEls = document.querySelectorAll('.dynamic-email');
    emailEls.forEach(function(el) {
      el.textContent = window.QR_CONTACT.email;
      if (el.tagName === 'A') {
        el.href = 'mailto:' + window.QR_CONTACT.email;
      }
    });
  }

  function loadConfigs() {
    fetch('config.json')
      .then(function(res) { return res.json(); })
      .then(function(cfg) {
        if (cfg) {
          window.QR_CONFIG = Object.assign(window.QR_CONFIG, cfg);
          var homeBtn = document.querySelector('.nav-btn-home');
          if (homeBtn) {
            var isFileProtocol = window.location.protocol === 'file:';
            homeBtn.href = isFileProtocol ? (window.QR_CONFIG.home_url_relative || '../../index.html') : (window.QR_CONFIG.home_url || '/index.html');
          }
        }
      })
      .catch(function() {});

    function tryFetchContact(url, nextFn) {
      fetch(url)
        .then(function(res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function(cdata) { applyContactData(cdata); })
        .catch(function() { if (nextFn) nextFn(); });
    }
    // 1. Try local contact.json, 2. Try root /contact.json, 3. Fallback to local contact.example.json
    tryFetchContact('contact.json', function() {
      tryFetchContact('/contact.json', function() {
        tryFetchContact('contact.example.json', null);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function() {
    loadConfigs();
  });
})();
