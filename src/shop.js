/* ============ แก้ข้อมูลร้านตรงนี้ (EDIT SHOP INFO HERE) ============
   ข้อความที่ขึ้นต้นด้วย [ คือยังเป็นค่าตัวอย่าง จะมีกรอบประแดงบนหน้าเว็บ */
export const SHOP = {
  wish: 'ขอให้ปี 2570 นี้ ทุกท่านสุขภาพแข็งแรง ค้าขายร่ำรวย กิจการเจริญรุ่งเรือง และมีความสุขตลอดทั้งปี',
  signoff: 'ด้วยความขอบคุณ\nร้าน Kiatwattana นครสวรรค์',
  // วันในปฏิทิน: status 'closed' = หยุด, 'open' = เปิด
  holidays: [
    { d: 1, wd: 'ศุกร์', status: 'closed' },
    { d: 2, wd: 'เสาร์', status: 'closed' },
    { d: 3, wd: 'อาทิตย์', status: 'closed' },
    { d: 4, wd: 'จันทร์', status: 'open' },
  ],
  holidayNote: '[สั่งของล่วงหน้าได้ถึงวันที่ 31 ธ.ค.]',
  lineUrl: '[https://line.me/R/ti/p/@xxxxxxx]',
  phone: '[056-xxx-xxx]',
  address: '[ที่อยู่ร้าน] นครสวรรค์',
  hours: '[จ.–ส. 08:00–17:00]',
  mapUrl: '[https://maps.app.goo.gl/xxxx]',
};
