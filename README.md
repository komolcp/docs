# แฟ้มเอกสาร

เว็บจัดการใบเสร็จ เอกสารสินเชื่อ และเอกสารอื่น

- หน้าเว็บอยู่บน GitHub Pages
- รายการอยู่ใน Google Sheet เดิม
- รูปและ PDF อยู่ในโฟลเดอร์ Google Drive เดิม

ใน GitHub มีแต่โค้ด ไม่มีข้อมูลการเงิน และไม่ใช้ Apps Script

## 1. วางไฟล์บน GitHub

1. สร้าง repository ใหม่ เช่น `docs` แบบ Public
2. อัปโหลด `index.html`, `config.js`, `manifest.webmanifest`, `icon.png` และ `README.md`
3. ไปที่ Settings > Pages เลือก Deploy from a branch, `main`, `/ (root)` แล้วบันทึก
4. เว็บจะอยู่ที่ `https://komolcp.github.io/docs/`

## 2. ขอ Client ID จาก Google (ทำครั้งเดียว)

ใช้บัญชี Google ที่แก้ไขชีตได้

1. เปิด https://console.cloud.google.com แล้วสร้างโครงการใหม่
2. ใน APIs & Services > Library เปิดใช้ **Google Sheets API** และ **Google Drive API**
3. เปิด https://console.cloud.google.com/auth/overview กด Get started ใส่ชื่อระบบกับอีเมล เลือกผู้ใช้แบบ **External**
4. ที่หน้า Audience คงสถานะ **Testing** แล้วเพิ่มอีเมลของตัวเองใน Test users
5. ที่หน้า Clients กด Create client เลือก **Web application**
6. ช่อง Authorized JavaScript origins ใส่ `https://komolcp.github.io` (ไม่มี `/docs` และไม่มี `/` ท้าย)
7. คัดลอก Client ID ไปใส่ในช่อง `CLIENT_ID` ของ `config.js` ไม่ต้องใช้ Client secret และอย่าใส่ลงใน GitHub

ครั้งแรก Google จะเตือนว่าแอปยังไม่ผ่านการตรวจสอบ เป็นเรื่องปกติของแอปที่สร้างใช้เอง ตรวจว่าเป็นชื่อระบบที่ตั้งไว้แล้วกดดำเนินการต่อ

## การใช้งานที่ควรรู้

- Google ให้สิทธิ์ครั้งละประมาณ 1 ชั่วโมง ครบแล้วกด “เชื่อมต่อ” อีกครั้ง
- สิทธิ์ที่ขอคือดูและแก้ไขไฟล์ใน Drive ทั้งหมด เพราะต้องเปิดรูปเดิมที่แอปอื่นสร้างไว้ โค้ดอ่านเฉพาะชีตและโฟลเดอร์ของระบบนี้
- ลบรายการจะลบเฉพาะแถวในชีต ไฟล์แนบยังอยู่ กู้แถวคืนได้จากประวัติเวอร์ชันของชีต
- อย่าเปลี่ยนชื่อชีต `ใบเสร็จ`, `เอกสารใบเสร็จ`, `เอกสารอื่นๆ` หรือชื่อหัวคอลัมน์
