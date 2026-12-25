/* Truyền thuyết Đại Việt. Numbers are starting points, tuned by the simulation in the tests. */
export default {
  key: 'viet',
  name: 'Truyền thuyết Đại Việt',
  place: 'Đình làng chân núi Tản',
  rule: { name: 'Nước dâng', text: 'Mỗi đòn của trùm làm nước lên một nấc. Đủ ba nấc, sóng quét cả đội. Phá khiên thì nước rút.' },
  team: [
    { id: 'hungdao', name: 'Hưng Đạo Vương', el: 'steel', spd: 100, skill: 'Mưa Gươm Bạch Đằng', ultimate: 'Binh Thư Yếu Lược' },
    { id: 'sontinh', name: 'Sơn Tinh', el: 'verdant', spd: 92, skill: 'Rễ Núi Trói Chân', ultimate: 'Núi Mọc Ngàn Thước' },
    { id: 'xathu', name: 'Nữ Xạ Thủ', el: 'storm', spd: 112, skill: 'Tên Gọi Sấm', ultimate: 'Nỏ Thần Liên Châu' },
    { id: 'linhgiao', name: 'Lính Giáo', el: 'forge', spd: 84, skill: 'Trống Đồng Ép Trận', ultimate: 'Giáo Xuyên Sóng' }
  ],
  boss: {
    id: 'kimquy', name: 'Kim Quy Hồ Lớn', el: 'tide', hp: 380, spd: 190, shields: 3, weak: ['storm', 'verdant'],
    move: { name: 'Sóng Hồ Dội Lại', amount: 12 }
  }
};
