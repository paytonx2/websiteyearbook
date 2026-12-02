/* =========================================================
   การเชื่อมต่อ Supabase
   ใส่ค่าจาก Supabase Dashboard > Project Settings > API (หรือ Data API / API Keys)
   - url: Project URL เช่น https://abcdefgh.supabase.co
   - key: anon / publishable key (คีย์สาธารณะ ใส่ในเว็บได้ ปลอดภัยเพราะมี RLS คุมสิทธิ์)
   ห้ามใส่ service_role / secret key ที่นี่เด็ดขาด

   ถ้าเว้นว่างไว้ เว็บจะเก็บข้อมูลในเบราว์เซอร์เครื่องนี้แบบเดิม (โหมด local)
   ========================================================= */
window.YB_SUPABASE = {
  url: "https://oxwbpqypytlavykgviqa.supabase.co",
  key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im94d2JwcXlweXRsYXZ5a2d2aXFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjU2ODAsImV4cCI6MjExMTgwMTY4MH0.2IwJIPK3jJKtUkUv6S07RXnhsjs8rw0halPihAf2R9I",
  bucket: "yearbook",
  row: "main"
};
