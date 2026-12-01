(function() {
  "use strict";

  function $(s) { return document.querySelector(s); }

  var qrText, fgColor, bgColor, qrSize, logoInput, removeLogoBtn, qrCanvas;
  var fgColorVal, bgColorVal, sizeVal, downloadPngBtn, downloadSvgBtn;
  var logoImage = null;

  function init() {
    qrText = $("#qrText");
    fgColor = $("#fgColor");
    bgColor = $("#bgColor");
    qrSize = $("#qrSize");
    logoInput = $("#logoInput");
    removeLogoBtn = $("#removeLogoBtn");
    qrCanvas = $("#qrCanvas");
    fgColorVal = $("#fgColorVal");
    bgColorVal = $("#bgColorVal");
    sizeVal = $("#sizeVal");
    downloadPngBtn = $("#downloadPngBtn");
    downloadSvgBtn = $("#downloadSvgBtn");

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
        if (logoInput) logoInput.value = "";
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
    var text = (qrText && qrText.value || "").trim();
    if (!text) text = "https://deine-domain.de";
    var size = parseInt(qrSize && qrSize.value, 10) || 300;
    qrCanvas.width = size;
    qrCanvas.height = size;
    var ctx = qrCanvas.getContext("2d");
    if (!ctx) return;

    var bg = bgColor ? bgColor.value : "#ffffff";
    var fg = fgColor ? fgColor.value : "#0f172a";

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    try {
      if (typeof qrcode !== "function") return;
      var ecl = logoImage ? "H" : "M";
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
      console.error("QR Generation error:", err);
    }
  }

  function downloadPNG() {
    if (!qrCanvas) return;
    var link = document.createElement("a");
    link.download = "qr-code.png";
    link.href = qrCanvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function downloadSVG() {
    var text = (qrText && qrText.value || "").trim() || "https://deine-domain.de";
    var size = parseInt(qrSize && qrSize.value, 10) || 300;
    var bg = bgColor ? bgColor.value : "#ffffff";
    var fg = fgColor ? fgColor.value : "#0f172a";

    try {
      if (typeof qrcode !== "function") return;
      var ecl = logoImage ? "H" : "M";
      var qr = qrcode(0, ecl);
      qr.addData(text);
      qr.make();
      var count = qr.getModuleCount();
      var cellSize = (size / count).toFixed(2);
      var svgNS = "http://www.w3.org/2000/svg";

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
      var svgBlob = new Blob([svgParts.join("\n")], { type: "image/svg+xml;charset=utf-8" });
      var link = document.createElement("a");
      link.download = "qr-code.svg";
      link.href = URL.createObjectURL(svgBlob);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function() { URL.revokeObjectURL(link.href); }, 1000);
    } catch(err) {
      alert("SVG-Erzeugung fehlgeschlagen: " + err.message);
    }
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();


// Contact Info Dynamic Loading
(function() {
  function loadContactInfo() {
    fetch('contact.json')
      .then(function(res) { if (!res.ok) throw new Error('no contact.json'); return res.json(); })
      .then(function(data) { applyContact(data); })
      .catch(function() {
        fetch('contact.example.json')
          .then(function(res) { return res.json(); })
          .then(function(data) { applyContact(data); })
          .catch(function() {});
      });
  }

  function applyContact(data) {
    if (!data) return;
    if (data.domain) {
      var qrText = document.getElementById('qrText');
      if (qrText && (qrText.value === 'https://deine-domain.de' || !qrText.value)) {
        qrText.value = data.domain;
      }
    }
    if (data.author) {
      document.querySelectorAll('[data-contact="author"]').forEach(function(el) { el.textContent = data.author; });
    }
  }

  document.addEventListener('DOMContentLoaded', loadContactInfo);
})();
