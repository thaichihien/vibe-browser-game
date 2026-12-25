/* Truyền thuyết Đại Việt. Numbers are starting points, tuned by the simulation in the tests. */
export default {
  key: 'viet',
  name: 'Truyền thuyết Đại Việt',
  place: 'Đình làng chân núi Tản',
  rule: { name: 'Nước dâng', text: 'Mỗi đòn của trùm làm nước lên một nấc. Đủ ba nấc, sóng quét cả đội. Phá khiên thì nước rút.' },
  team: [
    { id: 'hungdao', name: 'Hưng Đạo Vương', el: 'steel', spd: 100, attack: 'Đao Chỉ Hướng', skill: 'Mưa Gươm Bạch Đằng', ultimate: 'Binh Thư Yếu Lược', bio: 'Viết binh thư ban đêm, sáng ra đứng hàng đầu để thử xem mình viết có đúng không.' },
    { id: 'sontinh', name: 'Sơn Tinh', el: 'verdant', spd: 92, attack: 'Rìu Đá Dời Đồi', skill: 'Rễ Núi Trói Chân', ultimate: 'Núi Mọc Ngàn Thước', bio: 'Không đánh nhau bằng tay. Chỉ dựng núi lên đúng chỗ đối phương đứng.' },
    { id: 'xathu', name: 'Nữ Xạ Thủ', el: 'storm', spd: 112, attack: 'Bắn Qua Khe Cửa', skill: 'Tên Gọi Sấm', ultimate: 'Nỏ Thần Liên Châu', bio: 'Đếm nhịp sấm trước khi buông dây. Chưa ai nghe được tiếng tên của cô bay tới.' },
    { id: 'linhgiao', name: 'Lính Giáo', el: 'forge', spd: 84, attack: 'Giáo Tre Đâm Thẳng', skill: 'Trống Đồng Ép Trận', ultimate: 'Giáo Xuyên Sóng', bio: 'Bỏ ruộng theo tiếng trống đồng, mang theo cây giáo và một nắm cơm.' }
  ],
  boss: {
    id: 'kimquy', name: 'Kim Quy Hồ Lớn', el: 'tide', hp: 380, spd: 190, shields: 3, weak: ['storm', 'verdant'],
    bio: 'Cho vay một lưỡi gươm và tới đòi đúng lúc người ta cần nó nhất.',
    move: { name: 'Sóng Hồ Dội Lại', amount: 12 }
  }
};
