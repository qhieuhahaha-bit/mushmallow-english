import type { Rule } from "@/types/content";

/**
 * Third-tone changes are never written in pinyin (你好 is "nǐ hǎo"), so `note` gives the spoken form.
 * For 一 and 不 this app writes the tone that is actually spoken.
 */
export const TONE_RULES: Rule[] = [
  {
    id: "thanh-3",
    title: "Biến điệu thanh 3",
    cases: [
      {
        when: "Hai thanh 3 đi liền nhau",
        result: "Âm trước đọc thành thanh 2. Pinyin vẫn viết thanh 3.",
        examples: [
          { hanzi: "你好", pinyin: "nǐ hǎo", meaning: "xin chào", note: "đọc: ní hǎo" },
          { hanzi: "很好", pinyin: "hěn hǎo", meaning: "rất tốt", note: "đọc: hén hǎo" },
          { hanzi: "可以", pinyin: "kěyǐ", meaning: "có thể", note: "đọc: kéyǐ" },
        ],
      },
      {
        when: "Thanh 3 đứng trước thanh 1, 2, 4",
        result: "Đọc nửa thanh 3: hạ giọng xuống thấp, không nhấc lên.",
        examples: [
          { hanzi: "北京", pinyin: "Běijīng", meaning: "Bắc Kinh" },
          { hanzi: "美国", pinyin: "Měiguó", meaning: "nước Mỹ" },
          { hanzi: "好看", pinyin: "hǎokàn", meaning: "đẹp" },
        ],
      },
    ],
  },
  {
    id: "yi",
    title: "Biến điệu của 一 (yī)",
    cases: [
      {
        when: "Đứng một mình, đọc số hoặc số thứ tự",
        result: "Giữ thanh 1: yī",
        examples: [
          { hanzi: "第一", pinyin: "dì yī", meaning: "thứ nhất" },
          { hanzi: "十一", pinyin: "shíyī", meaning: "mười một" },
        ],
      },
      {
        when: "Đứng trước thanh 4",
        result: "Đọc thành thanh 2: yí",
        examples: [
          { hanzi: "一个", pinyin: "yí gè", meaning: "một cái" },
          { hanzi: "一样", pinyin: "yíyàng", meaning: "giống nhau" },
          { hanzi: "一定", pinyin: "yídìng", meaning: "nhất định" },
        ],
      },
      {
        when: "Đứng trước thanh 1, 2, 3",
        result: "Đọc thành thanh 4: yì",
        examples: [
          { hanzi: "一天", pinyin: "yì tiān", meaning: "một ngày" },
          { hanzi: "一年", pinyin: "yì nián", meaning: "một năm" },
          { hanzi: "一起", pinyin: "yìqǐ", meaning: "cùng nhau" },
        ],
      },
      {
        when: "Nằm giữa động từ lặp lại",
        result: "Đọc thanh nhẹ: yi",
        examples: [{ hanzi: "看一看", pinyin: "kàn yi kàn", meaning: "xem thử" }],
      },
    ],
  },
  {
    id: "bu",
    title: "Biến điệu của 不 (bù)",
    cases: [
      {
        when: "Đứng trước thanh 1, 2, 3 hoặc đứng một mình",
        result: "Giữ thanh 4: bù",
        examples: [
          { hanzi: "不吃", pinyin: "bù chī", meaning: "không ăn" },
          { hanzi: "不来", pinyin: "bù lái", meaning: "không đến" },
          { hanzi: "不好", pinyin: "bù hǎo", meaning: "không tốt" },
        ],
      },
      {
        when: "Đứng trước thanh 4",
        result: "Đọc thành thanh 2: bú",
        examples: [
          { hanzi: "不是", pinyin: "bú shì", meaning: "không phải" },
          { hanzi: "不去", pinyin: "bú qù", meaning: "không đi" },
        ],
      },
      {
        when: "Nằm giữa câu hỏi chính phản",
        result: "Đọc thanh nhẹ: bu",
        examples: [{ hanzi: "好不好", pinyin: "hǎo bu hǎo", meaning: "được không" }],
      },
    ],
  },
  {
    id: "thanh-nhe",
    title: "Khi nào đọc thanh nhẹ",
    cases: [
      {
        when: "Trợ từ và hậu tố: 吗, 的, 了, 们, 子",
        result: "Luôn đọc nhẹ và ngắn, pinyin không có dấu.",
        examples: [
          { hanzi: "我们", pinyin: "wǒmen", meaning: "chúng tôi" },
          { hanzi: "桌子", pinyin: "zhuōzi", meaning: "cái bàn" },
        ],
      },
      {
        when: "上 và 里 đứng sau danh từ chỉ vật, chỉ nơi",
        result: "Đọc nhẹ thành shang và li. Khi học riêng từng từ vẫn là shàng và lǐ.",
        examples: [
          { hanzi: "桌子上", pinyin: "zhuōzi shang", meaning: "trên bàn" },
          { hanzi: "房间里", pinyin: "fángjiān li", meaning: "trong phòng" },
        ],
      },
    ],
  },
];

export const SPELLING_RULES: Rule[] = [
  {
    id: "dau-thanh",
    title: "Đặt dấu thanh ở đâu",
    cases: [
      {
        when: "Âm tiết có a hoặc e",
        result: "Dấu luôn đặt trên a hoặc e.",
        examples: [
          { hanzi: "好", pinyin: "hǎo", meaning: "tốt" },
          { hanzi: "谢", pinyin: "xiè", meaning: "cảm ơn" },
        ],
      },
      { when: "Âm tiết có ou", result: "Dấu đặt trên o.", examples: [{ hanzi: "狗", pinyin: "gǒu", meaning: "chó" }] },
      {
        when: "Các trường hợp còn lại",
        result: "Dấu đặt trên nguyên âm đứng sau.",
        examples: [
          { hanzi: "六", pinyin: "liù", meaning: "sáu" },
          { hanzi: "水", pinyin: "shuǐ", meaning: "nước" },
        ],
      },
    ],
  },
  {
    id: "y-w",
    title: "Khi nào viết y và w",
    cases: [
      {
        when: "Âm tiết bắt đầu bằng i",
        result: "Thêm y hoặc đổi i thành y.",
        examples: [
          { hanzi: "一", pinyin: "yī", meaning: "một" },
          { hanzi: "有", pinyin: "yǒu", meaning: "có" },
        ],
      },
      {
        when: "Âm tiết bắt đầu bằng u",
        result: "Thêm w hoặc đổi u thành w.",
        examples: [
          { hanzi: "五", pinyin: "wǔ", meaning: "năm (số 5)" },
          { hanzi: "我", pinyin: "wǒ", meaning: "tôi" },
        ],
      },
      {
        when: "Âm tiết bắt đầu bằng ü",
        result: "Viết là yu, bỏ hai chấm.",
        examples: [
          { hanzi: "鱼", pinyin: "yú", meaning: "cá" },
          { hanzi: "月", pinyin: "yuè", meaning: "tháng, trăng" },
        ],
      },
    ],
  },
  {
    id: "u-hai-cham",
    title: "Khi nào ü mất hai chấm",
    cases: [
      {
        when: "Sau j, q, x",
        result: "Viết u nhưng vẫn đọc ü.",
        examples: [
          { hanzi: "去", pinyin: "qù", meaning: "đi" },
          { hanzi: "学", pinyin: "xué", meaning: "học" },
        ],
      },
      {
        when: "Sau n, l",
        result: "Giữ hai chấm để phân biệt với nu, lu.",
        examples: [
          { hanzi: "女", pinyin: "nǚ", meaning: "nữ" },
          { hanzi: "绿", pinyin: "lǜ", meaning: "xanh lá" },
        ],
      },
    ],
  },
];
