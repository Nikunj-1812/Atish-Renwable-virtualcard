(function (global) {
  const AtishCard = (global.AtishCard = global.AtishCard || {});

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      image.src = src;
    });
  }

  function drawCoverImage(context, image, canvasWidth, canvasHeight) {
    const imageRatio = image.width / image.height;
    const canvasRatio = canvasWidth / canvasHeight;
    let drawWidth = canvasWidth;
    let drawHeight = canvasHeight;
    let offsetX = 0;
    let offsetY = 0;

    if (imageRatio > canvasRatio) {
      drawHeight = canvasHeight;
      drawWidth = drawHeight * imageRatio;
      offsetX = (canvasWidth - drawWidth) / 2;
    } else {
      drawWidth = canvasWidth;
      drawHeight = drawWidth / imageRatio;
      offsetY = (canvasHeight - drawHeight) / 2;
    }

    context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  }

  function roundRect(context, x, y, width, height, radius) {
    const cornerRadius =
      typeof radius === "number"
        ? { tl: radius, tr: radius, br: radius, bl: radius }
        : radius;
    context.beginPath();
    context.moveTo(x + cornerRadius.tl, y);
    context.lineTo(x + width - cornerRadius.tr, y);
    context.quadraticCurveTo(x + width, y, x + width, y + cornerRadius.tr);
    context.lineTo(x + width, y + height - cornerRadius.br);
    context.quadraticCurveTo(x + width, y + height, x + width - cornerRadius.br, y + height);
    context.lineTo(x + cornerRadius.bl, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - cornerRadius.bl);
    context.lineTo(x, y + cornerRadius.tl);
    context.quadraticCurveTo(x, y, x + cornerRadius.tl, y);
    context.closePath();
  }

  function generate(container, url, feedbackEl) {
    if (typeof QRCode === "undefined") {
      alert("QR library failed to load.");
      return false;
    }

    container.innerHTML = "";
    new QRCode(container, {
      text: url,
      width: 130,
      height: 130,
      colorDark: "#0e5a6f",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.H
    });

    const ready = !!container.querySelector("canvas");
    if (ready && feedbackEl) {
      feedbackEl.textContent = "QR Code Generated Successfully ✅";
      setTimeout(() => {
        feedbackEl.textContent = "";
      }, 2000);
    }
    return ready;
  }

  async function downloadPoster(qrCanvas, backgroundSrc, downloadFilename) {
    const backgroundImage = await loadImage(backgroundSrc);
    const qrImage = await loadImage(qrCanvas.toDataURL("image/png"));

    const canvas = document.createElement("canvas");
    const width = 1080;
    const height = 1080;
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas is not supported in this browser.");
    }

    drawCoverImage(context, backgroundImage, width, height);

    const qrSize = 400;
    const panelPadding = 34;
    const panelWidth = qrSize + panelPadding * 2;
    const panelHeight = qrSize + panelPadding * 2;
    const panelX = (width - panelWidth) / 2;
    const panelY = (height - panelHeight) / 2;
    const qrX = (width - qrSize) / 2;
    const qrY = panelY + panelPadding;

    context.save();
    context.shadowColor = "rgba(0, 0, 0, 0.22)";
    context.shadowBlur = 28;
    context.shadowOffsetY = 10;
    context.fillStyle = "rgba(255, 255, 255, 0.98)";
    roundRect(context, panelX, panelY, panelWidth, panelHeight, 28);
    context.fill();
    context.restore();

    context.drawImage(qrImage, qrX, qrY, qrSize, qrSize);

    const downloadLink = document.createElement("a");
    downloadLink.href = canvas.toDataURL("image/png");
    downloadLink.download = downloadFilename;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  }

  AtishCard.qrService = {
    generate,
    downloadPoster
  };
})(window);
