/*
  app.js – Steuerung & QR-Code-Generierung v9
*/
(function() {
  'use strict';

  function getEl(s) { return document.querySelector(s); }

  var qrText, fgColor, bgColor, qrSize, logoInput, removeLogoBtn, qrCanvas;
  var fgColorVal, bgColorVal, sizeVal, downloadPngBtn, downloadSvgBtn;
  var logoImage = null;

  window.QR_CONFIG = {
    app_title: 'Unterrichtswerkzeug: QR-Code Generator',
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

    tryFetchContact('contact.json', function() {
      tryFetchContact('/contact.json', function() {
        tryFetchContact('contact.example.json', null);
      });
    });
  }

  function fixLegalLinks() {
    var isFile = window.location.protocol === 'file:';
    var rootRel = '../../';
    document.querySelectorAll('.legal-link-impressum').forEach(function(el) { el.href = isFile ? (rootRel + 'impressum.html') : '/impressum.html'; });
    document.querySelectorAll('.legal-link-datenschutz').forEach(function(el) { el.href = isFile ? (rootRel + 'datenschutz.html') : '/datenschutz.html'; });
    document.querySelectorAll('.legal-link-license').forEach(function(el) { el.href = isFile ? (rootRel + 'LICENSE.md') : '/LICENSE.md'; });
  }

  function init() {
    fixLegalLinks();
    loadConfigs();

    qrText = getEl('#qrText');
    fgColor = getEl('#fgColor');
    bgColor = getEl('#bgColor');
    qrSize = getEl('#qrSize');
    logoInput = getEl('#logoInput');
    removeLogoBtn = getEl('#removeLogoBtn');
    qrCanvas = getEl('#qrCanvas');
    fgColorVal = getEl('#fgColorVal');
    bgColorVal = getEl('#bgColorVal');
    sizeVal = getEl('#sizeVal');
    downloadPngBtn = getEl('#downloadPngBtn');
    downloadSvgBtn = getEl('#downloadSvgBtn');

    if (qrText) qrText.oninput = renderQR;
    if (fgColor) fgColor.oninput = function() { if (fgColorVal) fgColorVal.textContent = fgColor.value; renderQR(); };
    if (bgColor) bgColor.oninput = function() { if (bgColorVal) bgColorVal.textContent = bgColor.value; renderQR(); };
    if (qrSize) qrSize.oninput = function() { if (sizeVal) sizeVal.textContent = qrSize.value; renderQR(); };

    if (logoInput) {
      logoInput.onchange = function() {
        var file = logoInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function(e) {
          var img = new Image();
          img.onload = function() {
            logoImage = img;
            if (removeLogoBtn) removeLogoBtn.hidden = false;
            renderQR();
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      };
    }

    if (removeLogoBtn) {
      removeLogoBtn.onclick = function() {
        logoImage = null;
        if (logoInput) logoInput.value = '';
        removeLogoBtn.hidden = true;
        renderQR();
      };
    }

    if (downloadPngBtn) downloadPngBtn.onclick = downloadPNG;
    if (downloadSvgBtn) downloadSvgBtn.onclick = downloadSVG;

    renderQR();
  }

  function renderQR() {
    if (!qrCanvas) return;
    var text = (qrText && qrText.value || '').trim();
    if (!text) text = 'https://deine-domain.de';
    var size = parseInt(qrSize && qrSize.value, 10) || 300;
    qrCanvas.width = size;
    qrCanvas.height = size;
    var ctx = qrCanvas.getContext('2d');
    if (!ctx) return;

    var bg = bgColor ? bgColor.value : '#ffffff';
    var fg = fgColor ? fgColor.value : '#0f172a';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    try {
      if (typeof qrcode !== 'function') return;
      var ecl = logoImage ? 'H' : 'M';
      var qr = qrcode(0, ecl);
      qr.addData(text);
      qr.make();
      var count = qr.getModuleCount();
      var cellSize = size / count;
      ctx.fillStyle = fg;

      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect(Math.floor(c * cellSize), Math.floor(r * cellSize), Math.ceil(cellSize), Math.ceil(cellSize));
          }
        }
      }

      if (logoImage) {
        var logoSize = size * 0.22;
        var logoX = (size - logoSize) / 2;
        var logoY = (size - logoSize) / 2;
        var pad = logoSize * 0.15;
        ctx.fillStyle = bg;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(logoX - pad, logoY - pad, logoSize + pad * 2, logoSize + pad * 2, 8);
        } else {
          ctx.rect(logoX - pad, logoY - pad, logoSize + pad * 2, logoSize + pad * 2);
        }
        ctx.fill();
        ctx.drawImage(logoImage, logoX, logoY, logoSize, logoSize);
      }
    } catch(err) {
      console.error('QR Generation error:', err);
    }
  }

  function downloadPNG() {
    if (!qrCanvas) return;
    var link = document.createElement('a');
    link.download = 'qr-code.png';
    link.href = qrCanvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function downloadSVG() {
    var text = (qrText && qrText.value || '').trim() || 'https://deine-domain.de';
    var size = parseInt(qrSize && qrSize.value, 10) || 300;
    var bg = bgColor ? bgColor.value : '#ffffff';
    var fg = fgColor ? fgColor.value : '#0f172a';

    try {
      if (typeof qrcode !== 'function') return;
      var ecl = logoImage ? 'H' : 'M';
      var qr = qrcode(0, ecl);
      qr.addData(text);
      qr.make();
      var count = qr.getModuleCount();
      var cellSize = (size / count).toFixed(2);
      var svgNS = 'http://www.w3.org/2000/svg';

      var svgParts = [
        '<svg xmlns="' + svgNS + '" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">',
        '<rect width="100%" height="100%" fill="' + bg + '"/>'
      ];

      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            var x = (c * size / count).toFixed(2);
            var y = (r * size / count).toFixed(2);
            svgParts.push('<rect x="' + x + '" y="' + y + '" width="' + cellSize + '" height="' + cellSize + '" fill="' + fg + '"/>');
          }
        }
      }

      if (logoImage) {
        var logoSize = size * 0.22;
        var logoX = ((size - logoSize) / 2).toFixed(2);
        var logoY = ((size - logoSize) / 2).toFixed(2);
        var pad = logoSize * 0.15;
        svgParts.push('<rect x="' + (logoX - pad).toFixed(2) + '" y="' + (logoY - pad).toFixed(2) + '" width="' + (logoSize + pad * 2).toFixed(2) + '" height="' + (logoSize + pad * 2).toFixed(2) + '" rx="8" fill="' + bg + '"/>');
        svgParts.push('<image href="' + logoImage.src + '" x="' + logoX + '" y="' + logoY + '" width="' + logoSize + '" height="' + logoSize + '"/>');
      }

      svgParts.push('</svg>');
      var svgBlob = new Blob([svgParts.join('\n')], { type: 'image/svg+xml;charset=utf-8' });
      var link = document.createElement('a');
      link.download = 'qr-code.svg';
      link.href = URL.createObjectURL(svgBlob);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function() { URL.revokeObjectURL(link.href); }, 1000);
    } catch(err) {
      alert('SVG-Erzeugung fehlgeschlagen: ' + err.message);
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
