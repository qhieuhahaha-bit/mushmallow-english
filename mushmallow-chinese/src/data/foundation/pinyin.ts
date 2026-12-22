import type { PinyinGroup } from "@/types/content";

/** Thanh mẫu (phụ âm đầu) */
export const INITIALS: PinyinGroup[] = [
  {
    title: "Âm môi",
    sounds: [
      {
        symbol: "b",
        tip: "Môi khép như âm “p” cuối từ “kịp” rồi mở ra nhẹ, không bật hơi. Nghe gần “p”, không rung cổ họng như “b” tiếng Việt.",
        sample: { hanzi: "爸", pinyin: "bà", meaning: "bố" },
      },
      {
        symbol: "p",
        tip: "Giống b nhưng bật hơi mạnh. Để tờ giấy trước miệng, giấy phải rung.",
        sample: { hanzi: "怕", pinyin: "pà", meaning: "sợ" },
      },
      { symbol: "m", tip: "Như “m” trong “mẹ”.", sample: { hanzi: "妈", pinyin: "mā", meaning: "mẹ" } },
      { symbol: "f", tip: "Như “ph” trong “phở”.", sample: { hanzi: "发", pinyin: "fā", meaning: "gửi, phát" } },
    ],
  },
  {
    title: "Âm đầu lưỡi",
    sounds: [
      {
        symbol: "d",
        tip: "Như “t” trong “tôi”. Không đọc thành “đ”.",
        sample: { hanzi: "大", pinyin: "dà", meaning: "to, lớn" },
      },
      {
        symbol: "t",
        tip: "Như “th” trong “thơm”, bật hơi rõ.",
        sample: { hanzi: "他", pinyin: "tā", meaning: "anh ấy" },
      },
      { symbol: "n", tip: "Như “n” trong “na”.", sample: { hanzi: "那", pinyin: "nà", meaning: "kia, đó" } },
      { symbol: "l", tip: "Như “l” trong “la”.", sample: { hanzi: "拉", pinyin: "lā", meaning: "kéo" } },
    ],
  },
  {
    title: "Âm cuống lưỡi",
    sounds: [
      {
        symbol: "g",
        tip: "Như “c” trong “cô”. Không đọc thành “g” của “gà”.",
        sample: { hanzi: "哥", pinyin: "gē", meaning: "anh trai" },
      },
      {
        symbol: "k",
        tip: "Chặn hơi như “c” rồi bật hơi mạnh. Khác “kh” tiếng Việt vì “kh” không chặn hơi.",
        sample: { hanzi: "科", pinyin: "kē", meaning: "khoa, môn" },
      },
      {
        symbol: "h",
        tip: "Nằm giữa “h” và “kh”, hơi cọ nhẹ ở cuống lưỡi.",
        sample: { hanzi: "喝", pinyin: "hē", meaning: "uống" },
      },
    ],
  },
  {
    title: "Âm mặt lưỡi",
    sounds: [
      {
        symbol: "j",
        tip: "Gần “ch” trong “chi”, môi dẹt, không bật hơi.",
        sample: { hanzi: "鸡", pinyin: "jī", meaning: "gà" },
      },
      {
        symbol: "q",
        tip: "Giống j nhưng bật hơi mạnh. Không đọc thành “qu”.",
        sample: { hanzi: "七", pinyin: "qī", meaning: "bảy" },
      },
      {
        symbol: "x",
        tip: "Gần “x” trong “xi”, môi dẹt, đầu lưỡi chạm nhẹ răng dưới.",
        sample: { hanzi: "西", pinyin: "xī", meaning: "phía tây" },
      },
    ],
  },
  {
    title: "Âm uốn lưỡi",
    sounds: [
      {
        symbol: "zh",
        tip: "Như “tr” đọc uốn lưỡi trong “tre”, không bật hơi.",
        sample: { hanzi: "知", pinyin: "zhī", meaning: "biết" },
      },
      { symbol: "ch", tip: "Giống zh nhưng bật hơi mạnh.", sample: { hanzi: "吃", pinyin: "chī", meaning: "ăn" } },
      {
        symbol: "sh",
        tip: "Như “s” đọc uốn lưỡi trong “sông”.",
        sample: { hanzi: "师", pinyin: "shī", meaning: "thầy" },
      },
      {
        symbol: "r",
        tip: "Giữ lưỡi uốn như sh và rung cổ họng. Đầu lưỡi không rung như “r” tiếng Việt.",
        sample: { hanzi: "日", pinyin: "rì", meaning: "ngày, mặt trời" },
      },
    ],
  },
  {
    title: "Âm đầu lưỡi trước",
    sounds: [
      {
        symbol: "z",
        tip: "Đầu lưỡi chạm sau răng trên, đọc nhanh “t” liền “x”, không bật hơi.",
        sample: { hanzi: "资", pinyin: "zī", meaning: "vốn, tư liệu" },
      },
      {
        symbol: "c",
        tip: "Giống z nhưng bật hơi mạnh. Không đọc thành “c” của “cá”.",
        sample: { hanzi: "词", pinyin: "cí", meaning: "từ" },
      },
      {
        symbol: "s",
        tip: "Như “x” trong “xa”, hơi thẳng ra giữa răng.",
        sample: { hanzi: "四", pinyin: "sì", meaning: "bốn" },
      },
    ],
  },
];

/** Vận mẫu (phần vần) */
export const FINALS: PinyinGroup[] = [
  {
    title: "Vận mẫu đơn",
    sounds: [
      { symbol: "a", tip: "Như “a” trong “ba”, miệng mở rộng.", sample: { hanzi: "八", pinyin: "bā", meaning: "tám" } },
      {
        symbol: "o",
        tip: "Gần “ua” đọc lướt: môi tròn, bắt đầu bằng “u” rất ngắn rồi sang “o”. Chỉ đi với b, p, m, f.",
        sample: { hanzi: "佛", pinyin: "fó", meaning: "Phật" },
      },
      {
        symbol: "e",
        tip: "Nằm giữa “ơ” và “ưa”, môi không tròn.",
        sample: { hanzi: "饿", pinyin: "è", meaning: "đói" },
      },
      {
        symbol: "i",
        tip: "Như “i” trong “đi”. Đứng một mình viết là yi.",
        sample: { hanzi: "一", pinyin: "yī", meaning: "một" },
      },
      {
        symbol: "u",
        tip: "Như “u” trong “thu”, môi tròn và chu ra. Đứng một mình viết là wu.",
        sample: { hanzi: "五", pinyin: "wǔ", meaning: "năm (số 5)" },
      },
      {
        symbol: "ü",
        tip: "Giữ lưỡi như đọc “i” rồi chu tròn môi, gần “uy” đọc liền một hơi. Đứng một mình viết là yu.",
        sample: { hanzi: "鱼", pinyin: "yú", meaning: "cá" },
      },
      {
        symbol: "-i",
        tip: "Sau zh, ch, sh, r, z, c, s, chữ i đọc gần “ư”, không đọc là “i”.",
        sample: { hanzi: "字", pinyin: "zì", meaning: "chữ" },
      },
      { symbol: "er", tip: "Đọc “ơ” rồi cong đầu lưỡi lên.", sample: { hanzi: "二", pinyin: "èr", meaning: "hai" } },
    ],
  },
  {
    title: "Vận mẫu kép",
    sounds: [
      { symbol: "ai", tip: "Như “ai” trong “mai”.", sample: { hanzi: "爱", pinyin: "ài", meaning: "yêu" } },
      { symbol: "ei", tip: "Như “ây” trong “mây”.", sample: { hanzi: "杯", pinyin: "bēi", meaning: "cốc" } },
      { symbol: "ao", tip: "Như “ao” trong “cao”.", sample: { hanzi: "好", pinyin: "hǎo", meaning: "tốt" } },
      { symbol: "ou", tip: "Như “âu” trong “câu”.", sample: { hanzi: "狗", pinyin: "gǒu", meaning: "chó" } },
      { symbol: "ia", tip: "Đọc “i” lướt nhanh sang “a”.", sample: { hanzi: "家", pinyin: "jiā", meaning: "nhà" } },
      {
        symbol: "ie",
        tip: "Đọc “i” lướt sang “ê”, gần “iê” trong “tiên”.",
        sample: { hanzi: "谢", pinyin: "xiè", meaning: "cảm ơn" },
      },
      { symbol: "iao", tip: "Đọc “i” lướt sang “ao”.", sample: { hanzi: "小", pinyin: "xiǎo", meaning: "nhỏ" } },
      {
        symbol: "iu",
        tip: "Dạng viết gọn của iou: đọc “i” lướt sang “âu”.",
        sample: { hanzi: "六", pinyin: "liù", meaning: "sáu" },
      },
      {
        symbol: "ua",
        tip: "Đọc “u” lướt sang “a”, như “oa” trong “hoa”.",
        sample: { hanzi: "花", pinyin: "huā", meaning: "hoa" },
      },
      {
        symbol: "uo",
        tip: "Đọc “u” lướt sang “ô”, gần “ua” trong “mua”.",
        sample: { hanzi: "我", pinyin: "wǒ", meaning: "tôi" },
      },
      { symbol: "uai", tip: "Như “oai” trong “khoai”.", sample: { hanzi: "快", pinyin: "kuài", meaning: "nhanh" } },
      {
        symbol: "ui",
        tip: "Dạng viết gọn của uei: như “uây” trong “khuây”.",
        sample: { hanzi: "水", pinyin: "shuǐ", meaning: "nước" },
      },
      {
        symbol: "üe",
        tip: "Đọc ü lướt sang “ê”, gần “uyê” trong “tuyết”.",
        sample: { hanzi: "月", pinyin: "yuè", meaning: "tháng, trăng" },
      },
    ],
  },
  {
    title: "Vận mẫu mũi trước (-n)",
    sounds: [
      { symbol: "an", tip: "Như “an” trong “lan”.", sample: { hanzi: "三", pinyin: "sān", meaning: "ba" } },
      { symbol: "en", tip: "Như “ân” trong “cân”.", sample: { hanzi: "很", pinyin: "hěn", meaning: "rất" } },
      { symbol: "in", tip: "Như “in” trong “tin”.", sample: { hanzi: "您", pinyin: "nín", meaning: "ngài (lịch sự)" } },
      {
        symbol: "ian",
        tip: "Đọc gần “iên” trong “tiên”, không đọc là “i-an”.",
        sample: { hanzi: "天", pinyin: "tiān", meaning: "trời, ngày" },
      },
      { symbol: "uan", tip: "Như “oan” trong “hoan”.", sample: { hanzi: "晚", pinyin: "wǎn", meaning: "muộn" } },
      {
        symbol: "un",
        tip: "Dạng viết gọn của uen: như “uân” trong “xuân”.",
        sample: { hanzi: "春", pinyin: "chūn", meaning: "mùa xuân" },
      },
      {
        symbol: "üan",
        tip: "Đọc ü lướt sang “en”, gần “uyên” trong “nguyên”.",
        sample: { hanzi: "远", pinyin: "yuǎn", meaning: "xa" },
      },
      {
        symbol: "ün",
        tip: "Đọc ü rồi khép bằng “n”, gần “uyn” trong “tuýn”.",
        sample: { hanzi: "云", pinyin: "yún", meaning: "mây" },
      },
    ],
  },
  {
    title: "Vận mẫu mũi sau (-ng)",
    sounds: [
      { symbol: "ang", tip: "Như “ang” trong “mang”.", sample: { hanzi: "忙", pinyin: "máng", meaning: "bận" } },
      { symbol: "eng", tip: "Gần “âng” trong “nâng”.", sample: { hanzi: "冷", pinyin: "lěng", meaning: "lạnh" } },
      {
        symbol: "ing",
        tip: "Đọc “i” rồi khép bằng “ng”, gần “iêng” đọc rất nhanh.",
        sample: { hanzi: "听", pinyin: "tīng", meaning: "nghe" },
      },
      { symbol: "ong", tip: "Gần “ung” trong “chung”.", sample: { hanzi: "中", pinyin: "zhōng", meaning: "giữa" } },
      {
        symbol: "iang",
        tip: "Đọc “i” lướt sang “ang”.",
        sample: { hanzi: "想", pinyin: "xiǎng", meaning: "muốn, nhớ" },
      },
      {
        symbol: "uang",
        tip: "Như “oang” trong “hoang”.",
        sample: { hanzi: "王", pinyin: "wáng", meaning: "vua, họ Vương" },
      },
      {
        symbol: "ueng",
        tip: "Đọc “u” lướt sang “âng”. Chỉ gặp ở dạng weng.",
        sample: { hanzi: "翁", pinyin: "wēng", meaning: "ông lão" },
      },
      { symbol: "iong", tip: "Đọc “i” lướt sang “ung”.", sample: { hanzi: "用", pinyin: "yòng", meaning: "dùng" } },
    ],
  },
];
