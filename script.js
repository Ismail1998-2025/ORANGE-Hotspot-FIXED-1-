let scanState = {{
    running: false,
    stream: null,
    interval: null,
    processedCards: new Set()
}};

function switchTab(tabName) {{
    document.querySelectorAll('.tab-pane').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-nav-btn').forEach(b => b.classList.remove('active'));

    document.getElementById(tabName).classList.add('active');
    document.querySelector(`[data-tab="${{tabName}}"]`).classList.add('active');

    if (tabName === 'scan') {{
        setTimeout(() => startScanMode(), 300);
    }} else {{
        stopScanMode();
    }}
}}

function showAlert(type, message, duration = 4000) {{
    let alertEl;
    const icons = {{ error: '✕', success: '✓' }};

    alertEl = type === 'error' ? 
        document.getElementById('errorAlert') : 
        document.getElementById('successAlert');

    if (alertEl) {{
        alertEl.innerHTML = `${{icons[type]}} ${{message}}`;
        alertEl.style.display = 'block';

        setTimeout(() => {{
            alertEl.style.display = 'none';
        }}, duration);
    }}
}}

function showCompactAlert(type, message, duration = 3000) {{
    let alertEl = type === 'error' ? 
        document.getElementById('compactError') : 
        document.getElementById('compactSuccess');

    if (type === 'error') {{
        document.getElementById('compactErrorText').textContent = message;
    }}

    if (alertEl) {{
        alertEl.style.display = 'flex';
        setTimeout(() => {{
            alertEl.style.display = 'none';
        }}, duration);
    }}
}}

async function handleLogin(event) {{
    event.preventDefault();
    const cardNumber = document.getElementById('username').value.trim();
    const pinCode = document.getElementById('password').value;

    try {{
        const response = await fetch('auth.php?action=authenticate', {{
            method: 'POST',
            headers: {{ 'Content-Type': 'application/json' }},
            body: JSON.stringify({{ cardNumber, pinCode }})
        }});

        const result = await response.json();

        if (result.success) {{
            showAlert('success', '✓ دخول ناجح!');
            setTimeout(() => {{
                window.location.href = result.redirect || 'status.html';
            }}, 1000);
        }} else {{
            showAlert('error', '❌ ' + result.message);
            document.getElementById('password').value = '';
        }}
    }} catch (error) {{
        showAlert('error', '❌ خطأ في الاتصال');
    }}
}}

async function startScanMode() {{
    const scanFullscreen = document.getElementById('scanFullscreen');
    if (scanFullscreen) {{
        scanFullscreen.style.display = 'flex';
    }}

    try {{
        const stream = await navigator.mediaDevices.getUserMedia({{
            video: {{ 
                facingMode: 'environment',
                width: {{ ideal: 1920 }},
                height: {{ ideal: 1080 }}
            }}
        }});

        const video = document.getElementById('scanVideo');
        video.srcObject = stream;
        scanState.stream = stream;
        scanState.running = true;
        scanState.processedCards = new Set();

        startContinuousScan();
    }} catch (err) {{
        showAlert('error', '❌ لا يمكن الوصول للكاميرا!');
        stopScanMode();
    }}
}}

function stopScanMode() {{
    scanState.running = false;
    clearInterval(scanState.interval);

    if (scanState.stream) {{
        scanState.stream.getTracks().forEach(t => t.stop());
        scanState.stream = null;
    }}

    const scanFullscreen = document.getElementById('scanFullscreen');
    if (scanFullscreen) {{
        scanFullscreen.style.display = 'none';
    }}

    // العودة إلى التبويب اليدوي
    switchTab('manual');
}}

function startContinuousScan() {{
    const video = document.getElementById('scanVideo');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!video || !video.videoWidth) {{
        setTimeout(() => startContinuousScan(), 100);
        return;
    }}

    scanState.interval = setInterval(async () => {{
        if (!scanState.running || !video.videoWidth) return;

        try {{
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0);

            await performScanOCR(canvas);
        }} catch (err) {{
            console.error('Scan Error:', err);
        }}
    }}, 1000);
}}

async function performScanOCR(canvas) {{
    try {{
        if (typeof Tesseract === 'undefined') return;

        const enhancedCanvas = enhanceImage(canvas);

        const {{ data: {{ text }} }} = await Tesseract.recognize(
            enhancedCanvas, 'eng+ara', {{ logger: m => {{}} }}
        );

        const numbers = text.match(/\d+/g) || [];

        if (numbers.length >= 2) {{
            const cardId = numbers[0] + '-' + numbers[1];

            if (!scanState.processedCards.has(cardId)) {{
                scanState.processedCards.add(cardId);
                await authenticateScan(numbers[0], numbers[1]);
            }}
        }}
    }} catch (err) {{
        console.error('OCR Error:', err);
    }}
}}

async function authenticateScan(cardNumber, pinCode) {{
    try {{
        const response = await fetch('auth.php?action=authenticate', {{
            method: 'POST',
            headers: {{ 'Content-Type': 'application/json' }},
            body: JSON.stringify({{ cardNumber, pinCode }})
        }});

        const result = await response.json();

        if (result.success) {{
            showCompactAlert('success', 'جاري الدخول...');
            scanState.running = false;
            setTimeout(() => {{
                window.location.href = result.redirect || 'status.html';
            }}, 1500);
        }} else {{
            showCompactAlert('error', 'البطاقة غير صحيحة!', 2000);
        }}
    }} catch (error) {{
        console.error('Auth Error:', error);
    }}
}}

function enhanceImage(canvas) {{
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {{
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        let gray = (r + g + b) / 3;
        gray = (gray - 128) * 1.8 + 128;
        const intensity = Math.min(255, gray * 1.3);

        data[i] = data[i + 1] = data[i + 2] = intensity;
    }}

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}}

document.addEventListener('DOMContentLoaded', function() {{
    console.log('✅ نظام Orange Net - جاهز!');
}});
