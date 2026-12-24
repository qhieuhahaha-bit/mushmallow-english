import type { GameId } from "@/types/progress";

export interface GameInfo {
  id: GameId;
  mark: string;
  title: string;
  summary: string;
  howTo: string;
  /** What the score counts. */
  unit: string;
  /** False for games that bring their own characters. */
  usesWords: boolean;
}

export const GAMES: GameInfo[] = [
  {
    id: "lat-the",
    mark: "对",
    title: "Lật thẻ",
    summary: "Tìm 6 cặp chữ Hán và nghĩa.",
    howTo: "Lật hai thẻ mỗi lượt. Chữ Hán và nghĩa của nó thành một cặp. Càng ít lượt, càng nhiều điểm, tối đa 100.",
    unit: "điểm",
    usesWords: true,
  },
  {
    id: "nghe-nhanh",
    mark: "听",
    title: "Nghe nhanh",
    summary: "Nghe và bấm đúng chữ trong 60 giây.",
    howTo: "Nghe một từ rồi bấm chữ Hán của từ đó. Bạn có 60 giây. Máy không có giọng đọc tiếng Trung thì nhìn pinyin.",
    unit: "từ đúng",
    usesWords: true,
  },
  {
    id: "thanh-dieu",
    mark: "声",
    title: "Đoán thanh điệu",
    summary: "Chọn pinyin có thanh điệu đúng, 10 câu.",
    howTo: "Bốn cách đọc chỉ khác nhau thanh điệu, chọn cách đúng. Chưa chắc thì bấm loa để nghe.",
    unit: "câu đúng",
    usesWords: true,
  },
  {
    id: "ghep-chu",
    mark: "拼",
    title: "Ghép chữ",
    summary: "Chọn hai mảnh để ghép thành một chữ, 10 câu.",
    howTo: "Nhìn cách đọc và nghĩa, chọn hai mảnh tạo thành chữ đó. Ghép xong có một mẹo để nhớ chữ.",
    unit: "câu đúng",
    usesWords: false,
  },
];

export const gameHref = (id: GameId) => `/tro-choi/${id}`;
