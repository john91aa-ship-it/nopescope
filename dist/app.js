const fileInput = document.querySelector('#fileInput');
const replaceInput = document.querySelector('#replaceInput');
const emptyState = document.querySelector('#emptyState');
const editorState = document.querySelector('#editorState');
const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const sizeRange = document.querySelector('#sizeRange');
const sizeValue = document.querySelector('#sizeValue');
const messageSelect = document.querySelector('#messageSelect');
const customMessage = document.querySelector('#customMessage');
const downloadButton = document.querySelector('#downloadButton');
const shareButton = document.querySelector('#shareButton');
const resetButton = document.querySelector('#resetButton');
const status = document.querySelector('#status');

const state = {
  image: null,
  objectUrl: null,
  style: 'pixel',
  color: '#6537f5',
  size: 0.30,
  x: 0.5,
  y: 0.56,
  dragging: false,
};

function currentMessage() {
  if (messageSelect.value === 'custom') {
    return customMessage.value.trim() || 'Niet gevraagd. Niet gewenst.';
  }
  return messageSelect.value;
}

function fitCanvas(image) {
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
}

function shieldGeometry() {
  const shortest = Math.min(canvas.width, canvas.height);
  const width = shortest * state.size * 1.85;
  return {
    x: state.x * canvas.width,
    y: state.y * canvas.height,
    width,
    height: width * 0.52,
  };
}

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.roundRect(x, y, width, height, r);
}

function drawPixelShield(g) {
  const left = Math.max(0, Math.round(g.x - g.width / 2));
  const top = Math.max(0, Math.round(g.y - g.height / 2));
  const width = Math.min(canvas.width - left, Math.round(g.width));
  const height = Math.min(canvas.height - top, Math.round(g.height));
  if (width <= 0 || height <= 0) return;

  const sampleWidth = Math.max(4, Math.round(width / 24));
  const sampleHeight = Math.max(3, Math.round(height / 24));
  const tiny = document.createElement('canvas');
  tiny.width = sampleWidth;
  tiny.height = sampleHeight;
  const sourceX = left / canvas.width * state.image.naturalWidth;
  const sourceY = top / canvas.height * state.image.naturalHeight;
  const sourceWidth = width / canvas.width * state.image.naturalWidth;
  const sourceHeight = height / canvas.height * state.image.naturalHeight;
  tiny.getContext('2d').drawImage(
    state.image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    sampleWidth,
    sampleHeight,
  );

  ctx.save();
  roundedRect(ctx, left, top, width, height, Math.max(8, height * .18));
  ctx.clip();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tiny, 0, 0, sampleWidth, sampleHeight, left, top, width, height);
  ctx.fillStyle = 'rgba(20, 15, 28, .18)';
  ctx.fillRect(left, top, width, height);
  ctx.restore();
  ctx.imageSmoothingEnabled = true;
}

function drawBarShield(g) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(-0.06);
  roundedRect(ctx, -g.width / 2, -g.height / 2, g.width, g.height, g.height * .18);
  ctx.fillStyle = '#111015';
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${Math.max(14, g.height * .32)}px ui-sans-serif, system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOPE', 0, 0);
  ctx.restore();
}

function drawEmojiShield(g) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.shadowColor = 'rgba(0,0,0,.28)';
  ctx.shadowBlur = g.height * .12;
  ctx.shadowOffsetY = g.height * .08;
  roundedRect(ctx, -g.width / 2, -g.height / 2, g.width, g.height, g.height * .28);
  ctx.fillStyle = state.color;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = Math.max(3, g.height * .035);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${Math.max(14, g.height * .28)}px ui-sans-serif, system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🛑  ONGEVRAAGD', 0, 0);
  ctx.restore();
}

function wrapText(context, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (context.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function drawMessage() {
  const pad = Math.max(22, canvas.width * .035);
  const fontSize = Math.max(21, Math.min(54, canvas.width * .052));
  const small = Math.max(11, fontSize * .30);
  ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui`;
  const lines = wrapText(ctx, currentMessage(), canvas.width - pad * 2);
  const lineHeight = fontSize * 1.02;
  const panelHeight = pad * 1.45 + lineHeight * lines.length + small * 1.9;
  const top = canvas.height - panelHeight;

  ctx.fillStyle = state.color;
  ctx.fillRect(0, top, canvas.width, panelHeight);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  lines.forEach((line, index) => ctx.fillText(line, pad, top + pad * .62 + index * lineHeight));
  ctx.font = `800 ${small}px ui-sans-serif, system-ui`;
  ctx.fillStyle = 'rgba(255,255,255,.82)';
  ctx.fillText('NIET GEVRAAGD · NIET GEWENST · WEL DUIDELIJK', pad, top + pad * .72 + lines.length * lineHeight);

  const label = 'N!';
  ctx.font = `950 ${fontSize * .45}px ui-sans-serif, system-ui`;
  const labelWidth = ctx.measureText(label).width + pad;
  roundedRect(ctx, canvas.width - labelWidth - pad, top - fontSize * .56, labelWidth, fontSize * .82, fontSize * .18);
  ctx.fillStyle = '#d8ff3f';
  ctx.fill();
  ctx.fillStyle = '#17151f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, canvas.width - labelWidth / 2 - pad, top - fontSize * .15);
}

function render(showGuide = true) {
  if (!state.image) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(state.image, 0, 0, canvas.width, canvas.height);
  const g = shieldGeometry();
  if (state.style === 'pixel') drawPixelShield(g);
  if (state.style === 'bar') drawBarShield(g);
  if (state.style === 'emoji') drawEmojiShield(g);
  drawMessage();

  if (showGuide) {
    ctx.save();
    ctx.setLineDash([Math.max(5, canvas.width * .006), Math.max(5, canvas.width * .006)]);
    ctx.lineWidth = Math.max(2, canvas.width * .0025);
    ctx.strokeStyle = '#d8ff3f';
    roundedRect(ctx, g.x - g.width / 2 - 7, g.y - g.height / 2 - 7, g.width + 14, g.height + 14, g.height * .2);
    ctx.stroke();
    ctx.restore();
  }
}

function loadFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    status.textContent = 'Kies een afbeeldingsbestand.';
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    status.textContent = 'Deze afbeelding is groter dan 20 MB.';
    return;
  }

  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.objectUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    state.image = image;
    state.x = .5;
    state.y = .56;
    fitCanvas(image);
    emptyState.hidden = true;
    editorState.hidden = false;
    downloadButton.disabled = false;
    shareButton.disabled = false;
    status.textContent = 'Sleep het schild en kies je boodschap.';
    render();
  };
  image.onerror = () => { status.textContent = 'Deze afbeelding kon niet worden geopend.'; };
  image.src = state.objectUrl;
}

function reset() {
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.image = null;
  state.objectUrl = null;
  emptyState.hidden = false;
  editorState.hidden = true;
  fileInput.value = '';
  replaceInput.value = '';
  downloadButton.disabled = true;
  shareButton.disabled = true;
  status.textContent = 'Upload eerst een afbeelding.';
}

function pointFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width,
    y: (event.clientY - rect.top) / rect.height,
  };
}

function moveShield(event) {
  const point = pointFromEvent(event);
  const halfW = shieldGeometry().width / canvas.width / 2;
  const halfH = shieldGeometry().height / canvas.height / 2;
  state.x = Math.min(1 - halfW, Math.max(halfW, point.x));
  state.y = Math.min(1 - halfH, Math.max(halfH, point.y));
  render();
}

canvas.addEventListener('pointerdown', (event) => {
  if (!state.image) return;
  state.dragging = true;
  canvas.setPointerCapture(event.pointerId);
  moveShield(event);
});
canvas.addEventListener('pointermove', (event) => { if (state.dragging) moveShield(event); });
canvas.addEventListener('pointerup', () => { state.dragging = false; });
canvas.addEventListener('pointercancel', () => { state.dragging = false; });

[fileInput, replaceInput].forEach(input => input.addEventListener('change', () => loadFile(input.files[0])));
resetButton.addEventListener('click', reset);

['dragenter', 'dragover'].forEach(type => emptyState.addEventListener(type, (event) => {
  event.preventDefault();
  emptyState.classList.add('dragover');
}));
['dragleave', 'drop'].forEach(type => emptyState.addEventListener(type, (event) => {
  event.preventDefault();
  emptyState.classList.remove('dragover');
}));
emptyState.addEventListener('drop', (event) => loadFile(event.dataTransfer.files[0]));

document.querySelectorAll('.style-choice').forEach(button => button.addEventListener('click', () => {
  state.style = button.dataset.style;
  document.querySelectorAll('.style-choice').forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', active);
  });
  render();
}));

document.querySelectorAll('.swatch').forEach(button => button.addEventListener('click', () => {
  state.color = button.dataset.color;
  document.querySelectorAll('.swatch').forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', active);
  });
  render();
}));

sizeRange.addEventListener('input', () => {
  state.size = Number(sizeRange.value) / 100;
  sizeValue.value = `${sizeRange.value}%`;
  render();
});

messageSelect.addEventListener('change', () => {
  customMessage.hidden = messageSelect.value !== 'custom';
  if (!customMessage.hidden) customMessage.focus();
  render();
});
customMessage.addEventListener('input', () => render());

function getBlob() {
  render(false);
  return new Promise(resolve => canvas.toBlob(blob => {
    render(true);
    resolve(blob);
  }, 'image/jpeg', .92));
}

downloadButton.addEventListener('click', async () => {
  const blob = await getBlob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'nopescope-gecensureerd.jpg';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  status.textContent = 'Klaar. Je gecensureerde nope is gedownload.';
});

shareButton.addEventListener('click', async () => {
  const blob = await getBlob();
  const file = new File([blob], 'nopescope-gecensureerd.jpg', { type: 'image/jpeg' });
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'NopeScope', text: currentMessage() });
      status.textContent = 'Gedeeld. Grens gezet.';
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Delen lukte niet. Download de afbeelding in plaats daarvan.';
    }
  } else {
    status.textContent = 'Direct delen wordt hier niet ondersteund. Gebruik de downloadknop.';
  }
});

window.addEventListener('beforeunload', () => { if (state.objectUrl) URL.revokeObjectURL(state.objectUrl); });


if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // De app blijft volledig bruikbaar wanneer offline caching niet beschikbaar is.
    });
  });
}
