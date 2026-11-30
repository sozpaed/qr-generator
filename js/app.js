(function() {
  "use strict";
  var O = chr(60), C = chr(62);
  function $(s) { return document.querySelector(s); }
  var qrText = $("#qrText");
  var fgColor = $("#fgColor");
  var bgColor = $("#bgColor");
  var qrSize = $("#qrSize");
  var logoInput = $("#logoInput");
  var removeLogoBtn = $("#removeLogoBtn");
  var qrCanvas = $("#qrCanvas");
  var fgColorVal = $("#fgColorVal");
  var bgColorVal = $("#bgColorVal");
  var sizeVal = $("#sizeVal");
  var downloadPngBtn = $("#downloadPngBtn");
  var downloadSvgBtn = $("#downloadSvgBtn");
  var logoImage = null;
  function init() {
    qrText.oninput = renderQR;
    fgColor.oninput = function() { fgColorVal.textContent = fgColor.value; renderQR(); };
    bgColor.oninput = function() { bgColorVal.textContent = bgColor.value; renderQR(); };
    qrSize.oninput = function() { sizeVal.textContent = qrSize.value; renderQR(); };
    logoInput.onchange = function() {
      var file = logoInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function(e) {
        var img = new Image();
        img.onload = function() { logoImage = img; removeLogoBtn.hidden = false; renderQR(); };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    };
    removeLogoBtn.onclick = function() { logoImage = null; logoInput.value = ""; removeLogoBtn.hidden = true; renderQR(); };
    downloadPngBtn.onclick = downloadPNG;
    downloadSvgBtn.onclick = downloadSVG;
    renderQR();
  }
  function renderQR() {
    var text = (qrText.value || "").trim();
    if (!text) text = "https" + chr(58) + chr(47) + chr(47) + "herr-leeser.de";
    var size = parseInt(qrSize.value, 10) || 300;
    qrCanvas.width = size; qrCanvas.height = size;
    var ctx = qrCanvas.getContext("2d");
    ctx.fillStyle = bgColor.value;
    ctx.fillRect(0, 0, size, size);
    try {
      var ecl = logoImage ? "H" : "M";
      var qr = qrcode(0, ecl);
      qr.addData(text); qr.make();
      var count = qr.getModuleCount();
      var cellSize = size / count;
      ctx.fillStyle = fgColor.value;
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
        ctx.fillStyle = bgColor.value;
        ctx.beginPath();
        if (ctx.roundRect) { ctx.roundRect(logoX - pad, logoY - pad, logoSize + pad * 2, logoSize + pad * 2, 8); }
        else { ctx.rect(logoX - pad, logoY - pad, logoSize + pad * 2, logoSize + pad * 2); }
        ctx.fill();
        ctx.drawImage(logoImage, logoX, logoY, logoSize, logoSize);
      }
    } catch(err) { console.error("QR Generation error:", err); }
  }
  function downloadPNG() {
    var link = document.createElement("a");
    link.download = "qr-code.png";
    link.href = qrCanvas.toDataURL("image/png");
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
  function downloadSVG() {
    var text = (qrText.value || "").trim() || ("https" + chr(58) + chr(47) + chr(47) + "herr-leeser.de");
    var size = parseInt(qrSize.value, 10) || 300;
    try {
      var ecl = logoImage ? "H" : "M";
      var qr = qrcode(0, ecl);
      qr.addData(text); qr.make();
      var count = qr.getModuleCount();
      var cellSize = (size / count).toFixed(2);
      var openTag = O + "svg xmlns=\"" + S_NS + "\" width=\"" + size + "\" height=\"" + size + "\" viewBox=\"0 0 " + size + " " + size + "\"" + C;
      var closeTag = O + "/svg" + C;
      var svgParts = [
        openTag,
        O + "rect width=\"100%\" height=\"100%\" fill=\"" + bgColor.value + "\"/" + C
      ];
      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            var x = (c * size / count).toFixed(2);
            var y = (r * size / count).toFixed(2);
            svgParts.push(O + "rect x=\"" + x + "\" y=\"" + y + "\" width=\"" + cellSize + "\" height=\"" + cellSize + "\" fill=\"" + fgColor.value + "\"/" + C);
          }
        }
      }
      if (logoImage) {
        var logoSize = size * 0.22;
        var logoX = ((size - logoSize) / 2).toFixed(2);
        var logoY = ((size - logoSize) / 2).toFixed(2);
        var pad = logoSize * 0.15;
        svgParts.push(O + "rect x=\"" + (logoX - pad).toFixed(2) + "\" y=\"" + (logoY - pad).toFixed(2) + "\" width=\"" + (logoSize + pad*2).toFixed(2) + "\" height=\"" + (logoSize + pad*2).toFixed(2) + "\" rx=\"8\" fill=\"" + bgColor.value + "\"/" + C);
        svgParts.push(O + "image href=\"" + logoImage.src + "\" x=\"" + logoX + "\" y=\"" + logoY + "\" width=\"" + logoSize + "\" height=\"" + logoSize + "\"/" + C);
      }
      svgParts.push(closeTag);
      var svgBlob = new Blob([svgParts.join("\n")], { type: "image/svg+xml;charset=utf-8" });
      var link = document.createElement("a");
      link.download = "qr-code.svg";
      link.href = URL.createObjectURL(svgBlob);
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      setTimeout(function() { URL.revokeObjectURL(link.href); }, 1000);
    } catch(err) { alert("SVG-Erzeugung fehlgeschlagen: " + err.message); }
  }
  window.addEventListener("DOMContentLoaded", init);
})();