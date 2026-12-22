# Happy New Year 2027 · Kiatwattana Nakhon Sawan

การ์ดปีใหม่แบบ pop-up 3D (three.js + Vite) สำหรับลิงก์ใน QR

## แก้ข้อมูลร้าน
แก้ไฟล์ `src/shop.js` ข้อความที่ขึ้นต้นด้วย `[` คือค่าตัวอย่าง (บนเว็บจะมีกรอบประแดง)

## รันในเครื่อง
```
npm install
npm run dev
```
ดูช่วงต่าง ๆ ของแอนิเมชันได้ด้วย `?at=วินาที` เช่น `http://localhost:5173/?at=12`

## Deploy (GitHub Pages)
push ขึ้น `main` แล้ว GitHub Actions (`.github/workflows/deploy.yml`) จะ build และ deploy ให้
ครั้งแรกต้องตั้ง Settings > Pages > Source = **GitHub Actions**
บัญชี GitHub ฟรีเปิด Pages ได้เฉพาะ repo แบบ public

## เพลง
ทำนอง Auld Lang Syne (เพลงพื้นบ้าน public domain) สังเคราะห์ด้วย Web Audio ไม่มีไฟล์เสียง เปิดเป็นค่าเริ่มต้น เริ่มเล่นเมื่อแตะครั้งแรก (เบราว์เซอร์ไม่ให้เล่นเสียงก่อนแตะ) ความดังเริ่มที่ครึ่งหนึ่ง กดปุ่มโน้ตเพื่อเปิดแถบปรับเสียง กดซ้ำเพื่อปิดเพลง
