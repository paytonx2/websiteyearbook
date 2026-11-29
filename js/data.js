/* ข้อมูลเริ่มต้นของเว็บ — แอดมินแก้ไขได้จากหน้า Admin (ข้อมูลที่แก้จะถูกเก็บในเบราว์เซอร์) */
window.YB_DEFAULTS = {
  site: {
    house: "Gryffindor",
    year: "2008",
    tagline: "Courage · Bravery · Determination",
    heroSubtitle: "Gryffindor House",
    aboutTitle: "The Class of 2008",
    aboutText:
      "หนังสือรุ่นเล่มนี้บันทึกเรื่องราวของเหล่าสมาชิกบ้านกริฟฟินดอร์ ปีการศึกษา 2008\n" +
      "ทุกใบหน้า ทุกตำแหน่ง และทุกความทรงจำ ถูกเก็บรักษาไว้ในหน้ากระดาษแห่งเวทมนตร์นี้\n" +
      "เพื่อให้ความกล้าหาญของพวกเราไม่มีวันจางหาย",
    contacts: [
      { label: "Owl Post", value: "yearbook@gryffindor.house", href: "" },
      { label: "Common Room", value: "Gryffindor Tower, 7th Floor", href: "" },
      { label: "Discord", value: "Gryffindor 2008", href: "" }
    ],
    professor: {
      name: "Lokasunder De Gauvain",
      position: "Head Professor of Potions",
      title: "ศาสตราจารย์ประจำบ้านกริฟฟินดอร์",
      photo: "Image/Lokasunder_De_Gauvain_S.png",
      focus: 12
    }
  },
  members: [
    {
      id: "m-adrian",
      name: "Adrian Pheyton",
      year: "2008",
      mbti: "ENFJ",
      photo: "Image/Adrian Pheyton.png",
      positions: ["Wand Guard", "ประธานชมรมมือปราบมาร", "รองประธานสโมสรบ้านกริฟฟินดอร์"]
    },
    { id: "m-s1", name: "Name Surname", year: "2008", mbti: "", photo: "", positions: ["ตัวอย่าง — ลบได้ในหน้า Admin"], sample: true },
    { id: "m-s2", name: "Name Surname", year: "2008", mbti: "", photo: "", positions: ["ตัวอย่าง — ลบได้ในหน้า Admin"], sample: true },
    { id: "m-s3", name: "Name Surname", year: "2008", mbti: "", photo: "", positions: ["ตัวอย่าง — ลบได้ในหน้า Admin"], sample: true }
  ],
  gallery: [
    { id: "g-adrian", src: "Image/Adrian Pheyton.png", caption: "Adrian Pheyton", category: "portraits" }
  ]
};

/* รหัสผ่านแอดมินเริ่มต้น: admin / gryffindor2008  (เก็บเป็น SHA-256 ไม่ใช่ข้อความตรง ๆ)
   เปลี่ยนได้จากหน้า Admin > ตั้งค่า */
window.YB_ADMIN = {
  username: "admin",
  passwordHash: "94adee3641dda333022804a1116c3b4cbe93f961b22a974c2f9d5ed4a0cd061e"
};
