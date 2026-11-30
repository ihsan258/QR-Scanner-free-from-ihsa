const translations = {
  id: { upload:"Unggah gambar", uploadSub:"Pilih gambar QR Code untuk dipindai", drop:"Tarik gambar ke sini", dropSub:"atau pilih file dari perangkat<br>Ctrl + V untuk menempel gambar", browse:"Pilih gambar", result:"Hasil pemindaian", resultSub:"Hasil QR Code akan muncul di sini", waiting:"Menunggu gambar QR Code...", processing:"Memproses gambar...", error:"QR Code tidak ditemukan. Coba gambar yang lebih jelas.", open:"Buka tautan", copy:"Salin hasil", copied:"Tersalin!", success:"QR berhasil dibaca" },
  en: { upload:"Upload an image", uploadSub:"Choose a QR Code image to scan", drop:"Drop an image here", dropSub:"or choose a file from your device<br>Ctrl + V to paste an image", browse:"Choose image", result:"Scan result", resultSub:"Your QR Code result will appear here", waiting:"Waiting for a QR Code image...", processing:"Processing image...", error:"QR Code not found. Try a clearer image.", open:"Open link", copy:"Copy result", copied:"Copied!", success:"QR successfully decoded" },
  ar: { upload:"تحميل صورة", uploadSub:"اختر صورة QR للمسح", drop:"أفلت الصورة هنا", dropSub:"أو اختر ملفًا من جهازك<br>Ctrl + V للصق صورة", browse:"اختر صورة", result:"نتيجة المسح", resultSub:"ستظهر نتيجة QR هنا", waiting:"بانتظار صورة QR...", processing:"جارٍ معالجة الصورة...", error:"لم يتم العثور على رمز QR. جرّب صورة أوضح.", open:"فتح الرابط", copy:"نسخ النتيجة", copied:"تم النسخ!", success:"تمت قراءة QR بنجاح" },
  jp: { upload:"画像をアップロード", uploadSub:"スキャンするQR画像を選択", drop:"ここに画像をドロップ", dropSub:"または端末からファイルを選択<br>Ctrl + V で画像を貼り付け", browse:"画像を選択", result:"スキャン結果", resultSub:"QRコードの結果がここに表示されます", waiting:"QR画像を待っています...", processing:"画像を処理中...", error:"QRコードを認識できません。鮮明な画像をお試しください。", open:"リンクを開く", copy:"結果をコピー", copied:"コピーしました！", success:"QRを読み取りました" }
};

let lang = "id";
let scannedText = "";
const $ = id => document.getElementById(id);
const dropZone = $("drop-zone"), fileInput = $("file-input"), resultBox = $("result-box");
const actionBar = $("action-bar"), preview = $("preview-container"), previewImg = $("preview-img");

function setText(id, value) { $(id).textContent = value; }

function showResult(value, type = "success", isUrl = false) {
  resultBox.className = "output-box " + type;
  resultBox.textContent = value;
  scannedText = type === "success" ? value : "";
  $("result-kind").style.display = type === "success" ? "flex" : "none";
  actionBar.classList.toggle("active", type === "success");
  $("btn-open").style.display = isUrl ? "inline-flex" : "none";
}

function applyLanguage() {
  const t = translations[lang];
  setText("upload-title", t.upload); setText("upload-sub", t.uploadSub);
  setText("drop-title", t.drop); $("drop-sub").innerHTML = t.dropSub;
  setText("browse-label", t.browse); setText("result-title", t.result);
  setText("result-sub", t.resultSub); setText("waiting-text", t.waiting);
  setText("open-label", t.open); setText("copy-label", t.copy);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  
  if (!scannedText && !resultBox.classList.contains("error")) {
    resultBox.innerHTML = '<div class="output-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v2m-3 3h2m2 1v1"/></svg><span id="waiting-text"></span></div>';
    setText("waiting-text", t.waiting);
  }
}

$("lang-select").addEventListener("change", e => { lang = e.target.value; applyLanguage(); });

// Fungsi Utama Decoder
function decodeCanvas(canvas) {
  try {
    const luminanceSource = new ZXing.HTMLCanvasElementLuminanceSource(canvas);
    const binaryBitmap = new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(luminanceSource));
    const hints = new Map();
    hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
    hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.QR_CODE]);
    hints.set(ZXing.DecodeHintType.PURE_BARCODE, true);
    const reader = new ZXing.MultiFormatReader();
    reader.setHints(hints);
    const result = reader.decode(binaryBitmap);
    if (result && result.getText()) return result.getText();
  } catch (e) {
    // Gagal, lanjut ke metode berikutnya
  }
  return null;
}

function decodeImage(img) {
  if (!window.ZXing) { showResult("Library pemindai gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.", "error"); return; }
  
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  
  const scale = Math.max(1, 700 / Math.min(img.width, img.height));
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  
  // Metode 1: Gambar Asli
  let text = decodeCanvas(canvas);
  
  // Metode 2: Kontras Tinggi (Hitam Putih)
  if (!text) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const v = (pixels[i] * .299 + pixels[i+1] * .587 + pixels[i+2] * .114) < 145 ? 0 : 255;
      pixels[i] = pixels[i+1] = pixels[i+2] = v;
    }
    ctx.putImageData(imageData, 0, 0);
    text = decodeCanvas(canvas);
  }

  if (text) {
    const isUrl = /^https?:\/\//i.test(text);
    showResult(text, "success", isUrl);
    $("result-kind").textContent = translations[lang].success;
  } else {
    showResult(translations[lang].error, "error");
  }
}

function handleImage(file) {
  if (!file || !file.type.startsWith("image/")) return;
  showResult(translations[lang].processing);
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => { preview.style.display = "block"; previewImg.src = e.target.result; decodeImage(img); };
    img.onerror = () => showResult("File gambar tidak dapat dibaca.", "error");
    img.src = e.target.result;
  };
  reader.onerror = () => showResult("Gagal membaca file gambar.", "error");
  reader.readAsDataURL(file);
}

dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });
fileInput.addEventListener("change", e => { if (e.target.files[0]) handleImage(e.target.files[0]); e.target.value = ""; });

["dragenter", "dragover"].forEach(name => dropZone.addEventListener(name, e => { e.preventDefault(); dropZone.classList.add("dragover"); }));
["dragleave", "drop"].forEach(name => dropZone.addEventListener(name, e => { e.preventDefault(); dropZone.classList.remove("dragover"); }));
dropZone.addEventListener("drop", e => { if (e.dataTransfer.files[0]) handleImage(e.dataTransfer.files[0]); });

window.addEventListener("paste", e => {
  const item = [...(e.clipboardData?.items || [])].find(x => x.type.startsWith("image/"));
  if (item) handleImage(item.getAsFile());
});

$("btn-copy").addEventListener("click", async () => {
  if (!scannedText) return;
  try {
    await navigator.clipboard.writeText(scannedText);
    setText("copy-label", translations[lang].copied);
    setTimeout(() => setText("copy-label", translations[lang].copy), 1600);
  } catch { showResult("Clipboard tidak tersedia. Silakan salin teks hasil secara manual.", "error"); }
});

$("btn-open").addEventListener("click", () => {
  if (/^https?:\/\//i.test(scannedText)) window.open(scannedText, "_blank", "noopener,noreferrer");
});

// Panggil fungsi bahasa pertama kali
applyLanguage();