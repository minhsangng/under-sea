// Toàn bộ dữ liệu cân bằng + lời thoại của game. Muốn đổi câu chữ / giá cả: sửa ở đây.

// ---------- Bản đồ ----------
export const TILE = 60; // 1 ô xây = 60px
export const PLOT_TILES = 8; // 1 mảnh đất = 8x8 ô
export const PLOT = TILE * PLOT_TILES; // 480px
export const GRID_COLS = 7;
export const GRID_ROWS = 4;
export const MARGIN = 360; // dải rạn đá bao quanh
export const WORLD_W = GRID_COLS * PLOT + MARGIN * 2;
export const WORLD_H = GRID_ROWS * PLOT + MARGIN * 2;

export const plotId = (c, r) => `c${c}r${r}`;
export const plotOrigin = (c, r) => ({ x: MARGIN + c * PLOT, y: MARGIN + r * PLOT });

/** Mảnh đất có chủ sẵn (không mua được). */
export const FIXED_PLOTS = {
  [plotId(2, 1)]: { kind: 'home', c: 2, r: 1 },
  [plotId(3, 1)]: { kind: 'crab', c: 3, r: 1 },
  [plotId(2, 2)]: { kind: 'squid', c: 2, r: 2 },
  [plotId(3, 2)]: { kind: 'school', c: 3, r: 2 },
};

/** Vùng đã có đồ trong mảnh nhà (toạ độ ô trong mảnh): không xây đè được. */
export const HOME_RESERVED = [
  { c: 1, r: 0, w: 4, h: 3 }, // hang đá
  { c: 5, r: 1, w: 2, h: 2 }, // Ốc Vọng Tinh
];

export const landPrice = (boughtCount) => Math.round((120 * 1.65 ** boughtCount) / 10) * 10;

// ---------- Vật phẩm ----------
export const ITEMS = {
  plankton: { name: 'Sinh vật phù du', base: 4, kind: 'raw', desc: 'Những đốm sáng li ti, món ăn vặt quen thuộc của cả rạn.' },
  seaweed: { name: 'Rong biển', base: 6, kind: 'raw', desc: 'Giòn, mát và ngọt nhẹ.' },
  clam: { name: 'Con sò', base: 9, kind: 'raw', desc: 'Nằm dưới cát, nhớ gõ cửa trước khi mở.' },
  shrimp: { name: 'Tôm nhỏ', base: 12, kind: 'raw', desc: 'Búng nhanh như chớp, bắt được là giỏi.' },
  pearl: { name: 'Ngọc trai', base: 60, kind: 'rare', desc: 'Hiếm lắm mới gặp trong con sò.' },
  ink: { name: 'Mực tím', base: 25, kind: 'rare', desc: 'Loại mực quý của Mực Tím.' },
  salad: { name: 'Rong biển trộn', base: 22, kind: 'dish', desc: 'Món khai vị thanh nhẹ.' },
  soup: { name: 'Súp sò', base: 34, kind: 'dish', desc: 'Nóng hổi, thơm lừng.' },
  skewer: { name: 'Xiên tôm nướng', base: 44, kind: 'dish', desc: 'Giòn rụm bên ngoài, ngọt bên trong.' },
};
export const RAW_ITEMS = ['plankton', 'seaweed', 'clam', 'shrimp', 'pearl'];
export const DISH_ITEMS = ['salad', 'soup', 'skewer'];
export const RECIPES = {
  salad: { needs: { seaweed: 2, plankton: 1 }, time: 12 },
  soup: { needs: { clam: 2, seaweed: 1 }, time: 16 },
  skewer: { needs: { shrimp: 2, seaweed: 1 }, time: 20 },
};

/** Cua Càng bán (giá = base x 1,5); Mực Tím mua (giá = base x 0,8). */
export const SHOP_BUY_MULT = 1.5;
export const SHOP_SELL_MULT = 0.8;
export const CRAB_STOCK = ['plankton', 'seaweed', 'clam', 'shrimp'];
export const BAG_UPGRADES = [{ cap: 50, cost: 80 }, { cap: 80, cost: 220 }, { cap: 130, cost: 520 }];
export const BAG_START = 30;

// ---------- Công trình ----------
export const BUILDINGS = {
  stall: {
    name: 'Quầy Sò', w: 3, h: 2, blueprint: 40, cost: 80,
    desc: 'Bày bán nguyên liệu tươi cho khách đi ngang. Tự đặt giá!',
    stock: [10, 24, 48], cash: [60, 160, 400], upgrade: [150, 420], sells: 'raw',
  },
  diner: {
    name: 'Quán Ăn Sò Điệp', w: 4, h: 3, blueprint: 160, cost: 260,
    desc: 'Tự nấu món ăn từ nguyên liệu bạn bỏ vào, bán giá cao hơn.',
    stock: [8, 20, 40], ing: [16, 40, 80], cash: [100, 260, 640], upgrade: [380, 900], sells: 'dish',
  },
  park: {
    name: 'Vườn Rong', w: 4, h: 3, blueprint: 300, cost: 320,
    desc: 'Công viên xinh xắn: kéo thêm khách đến làng và nhận tiền boa.',
    cash: [40, 100, 240], upgrade: [300, 700], sells: 'none',
  },
};
export const BUILD_ORDER = ['stall', 'diner', 'park'];
export const MAX_LEVEL = 3;

// ---------- Khách vãng lai ----------
export const CUSTOMER_INTERVAL = 9; // giây / khách (1 cửa hàng, chưa tính công viên)
export const MAX_CUSTOMERS = 6;
export const OFFLINE_CAP_HOURS = 8;

// ---------- Ngày đêm ----------
export const DAY_SECONDS = 600; // một ngày đêm = 10 phút thật

// ---------- NPC ----------
export const NPCS = {
  crab: { name: 'Cua Càng', title: 'Chủ tiệm tạp hóa', voice: 150 },
  squid: { name: 'Mực Tím', title: 'Thương gia', voice: 280 },
  turtle: { name: 'Rùa Già', title: 'Thầy giáo', voice: 110 },
  shell: { name: 'Ốc Vọng Tinh', title: 'Kỷ vật của ba mẹ', voice: 520 },
};

// ---------- Lời thoại ----------
export const INTRO_SCENES = [
  { text: 'Ở rạn san hô Lam Ngọc, có một gia đình cá hề nhỏ sống rất hạnh phúc.' },
  { text: 'Một đêm nọ, ba mẹ nhìn thấy ánh sáng lạ nơi xa xôi: Cánh Cổng Sao. Hai người quyết định đi tìm, nơi mà mọi điều ước đều thành thật.' },
  { text: '"Đây là Ốc Vọng Tinh. Khi nhớ ba mẹ, con hãy áp tai vào mà lắng nghe nhé." Rồi ba mẹ bơi đi, hòa vào ánh sao.' },
  { text: 'Ba mẹ chưa về. Nhưng chú cá nhỏ không bỏ cuộc: cậu sẽ tự lo cho mình, dựng ngôi làng của riêng mình, và chờ ngày đoàn tụ.' },
];

export const MEMORY_MESSAGES = [
  'Ốc thì thầm: "Con yêu, ba mẹ vẫn đang bơi về phía ánh sao. Con ăn no, ngủ ngon nhé."',
  'Ốc thì thầm: "Mỗi vì sao con thắp lên là một lời hẹn gặp lại."',
  'Ốc thì thầm: "Con giỏi lắm. Ba mẹ tự hào về con."',
  // Bạn có thể thêm lời nhắn riêng của mình ở đây.
];

export const DIALOGUE = {
  crabFirst: [
    { who: 'crab', text: 'Ái chà! Một chú cá hề nhỏ xíu một mình giữa rạn. Cháu là con của cặp cá hề đi tìm Cánh Cổng Sao phải không?' },
    { who: 'crab', text: 'Đừng lo. Bác là Cua Càng, tiệm tạp hóa của bác ở ngay đây. Cái hang đá kia là nhà của cháu, còn cả khu đáy biển này đang chờ cháu gây dựng.' },
    { who: 'crab', text: 'Muốn kiếm Sò thì đi nhặt sinh vật phù du, rong biển, sò con quanh rạn. Cứ chạm vào chỗ có ánh lấp lánh. Nhặt 5 sinh vật phù du đi rồi quay lại báo bác nhé!' },
  ],
  crabIdle: [
    'Muốn mua nguyên liệu hay bản vẽ thì cứ bảo bác nhé!',
    'Hôm nay nước mát, khách chắc đông. Chuẩn bị hàng đi cháu!',
    'Giá cả ở đây công bằng. Nhưng cháu bán cho khách thì cứ thử đặt cao hơn một chút xem!',
    'Đừng quên thu Sò trong két. Để lâu là két đầy, khách đến không trả thêm được đâu.',
  ],
  squidFirst: [
    { who: 'squid', text: 'Chào buổi sáng, cậu bé. Tôi là Mực Tím, người buôn bán đi khắp các vùng nước.' },
    { who: 'squid', text: 'Cậu có gì dư thì cứ mang đến, tôi mua với giá phải chăng. Còn nếu rảnh, bảng đơn hàng của tôi lúc nào cũng có việc cho người chăm chỉ.' },
  ],
  squidIdle: [
    'Một bữa ăn ngon đáng giá hơn nguyên liệu nhiều đấy. Hãy nghĩ đến chuyện mở quán.',
    'Đơn hàng mới có thể xuất hiện bất cứ lúc nào. Cậu nên ghé thường xuyên.',
    'Biển rộng lắm, nhưng cậu thì biết cách bắt đầu từ chỗ nhỏ. Tôi thích điều đó.',
  ],
  turtleLocked: [
    { who: 'turtle', text: 'Khụ... Trường học của ta còn đang phủ đầy rong rêu. Khi ngôi làng đủ lớn, ta sẽ mở lớp dạy các cháu những điều hay.' },
    { who: 'turtle', text: 'Cứ yên tâm xây dựng đi, cậu cá nhỏ. Chuyện học hành sẽ đến đúng lúc.' },
  ],
};

export const TUTORIAL = [
  { id: 'meet', text: 'Nói chuyện với Cua Càng', reward: 0 },
  { id: 'forage', text: 'Nhặt 5 sinh vật phù du', goal: 5, reward: 20 },
  { id: 'sell', text: 'Bán đồ cho Mực Tím', reward: 20 },
  { id: 'blueprint', text: 'Mua bản vẽ Quầy Sò ở Cua Càng', reward: 30 },
  { id: 'build', text: 'Xây Quầy Sò trên mảnh đất của bạn', reward: 40 },
  { id: 'stock', text: 'Bỏ hàng vào Quầy Sò (chạm vào quầy)', reward: 20 },
  { id: 'cash', text: 'Thu Sò đầu tiên từ két của quầy', reward: 40 },
  { id: 'land', text: 'Mua thêm một mảnh đất mới', reward: 80 },
  { id: 'grow', text: 'Mở Quán Ăn hoặc Vườn Rong', reward: 150 },
];

// ---------- Đơn hàng của Mực Tím ----------
export const ORDER_POOL = [
  { needs: { plankton: 4 } },
  { needs: { seaweed: 3 } },
  { needs: { clam: 2, seaweed: 1 } },
  { needs: { shrimp: 2 } },
  { needs: { plankton: 3, seaweed: 3 } },
  { needs: { clam: 4 } },
  { needs: { salad: 2 }, minLevel: 'diner' },
  { needs: { soup: 2 }, minLevel: 'diner' },
  { needs: { skewer: 2 }, minLevel: 'diner' },
  { needs: { pearl: 1 }, rare: true },
];
export const ORDER_SLOTS = 3;

export const NAME_DEFAULT = 'Lam';
