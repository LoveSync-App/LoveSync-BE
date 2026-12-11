export interface QuizOption {
  key: string;
  label: string;
  trait: string;
}

export interface QuizQuestion {
  id: string;
  category: string;
  question: string;
  options: QuizOption[];
}

export const DISCOVERY_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'love_language',
    category: 'Ngôn ngữ yêu thương',
    question: 'Điều gì khiến bạn cảm thấy được yêu thương nhất?',
    options: [
      {
        key: 'quality_time',
        label: 'Dành trọn thời gian chất lượng bên nhau',
        trait: 'Trân trọng thời gian bên nhau',
      },
      {
        key: 'words',
        label: 'Những lời khen ngợi và động viên chân thành',
        trait: 'Ấm áp qua lời nói',
      },
      {
        key: 'acts',
        label: 'Những hành động quan tâm nhỏ mỗi ngày',
        trait: 'Chăm sóc qua hành động',
      },
      {
        key: 'touch',
        label: 'Cái nắm tay, cái ôm ấm áp',
        trait: 'Gần gũi và tình cảm',
      },
    ],
  },
  {
    id: 'ideal_date',
    category: 'Buổi hẹn lý tưởng',
    question: 'Buổi hẹn hò đầu tiên hoàn hảo với bạn là gì?',
    options: [
      {
        key: 'coffee_talk',
        label: 'Quán cà phê yên tĩnh và trò chuyện hàng giờ',
        trait: 'Thích sự sâu sắc và tinh tế',
      },
      {
        key: 'street_food',
        label: 'Dạo phố ăn vặt và khám phá những góc mới',
        trait: 'Năng động, gần gũi',
      },
      {
        key: 'outdoor',
        label: 'Picnic, đi biển hoặc dã ngoại gần thiên nhiên',
        trait: 'Yêu tự do và thiên nhiên',
      },
      {
        key: 'movie_chill',
        label: 'Xem phim rồi đi ăn tối nhẹ nhàng',
        trait: 'Thoải mái, lãng mạn cổ điển',
      },
    ],
  },
  {
    id: 'weekend_rhythm',
    category: 'Nhịp sống cuối tuần',
    question: 'Cuối tuần lý tưởng của bạn thường diễn ra thế nào?',
    options: [
      {
        key: 'homebody',
        label: 'Ở nhà nạp năng lượng, xem phim, nấu ăn',
        trait: 'Hướng nội ấm áp',
      },
      {
        key: 'explorer',
        label: 'Lên lịch đi chơi, cà phê mới hoặc phượt ngắn',
        trait: 'Thích trải nghiệm mới',
      },
      {
        key: 'balanced',
        label: 'Một ngày ra ngoài, một ngày nghỉ ngơi',
        trait: 'Cân bằng giữa hướng nội và hướng ngoại',
      },
      {
        key: 'social',
        label: 'Tụ tập bạn bè, thể thao hoặc tham gia sự kiện',
        trait: 'Hướng ngoại, giàu năng lượng',
      },
    ],
  },
  {
    id: 'conflict_style',
    category: 'Cách xử lý bất đồng',
    question: 'Khi có hiểu lầm nhỏ với người thương, bạn thường làm gì?',
    options: [
      {
        key: 'talk_now',
        label: 'Ngồi xuống nói thẳng nhẹ nhàng để giải quyết ngay',
        trait: 'Giao tiếp thẳng thắn, rõ ràng',
      },
      {
        key: 'cool_down',
        label: 'Cần chút thời gian bình tĩnh rồi mới tâm sự',
        trait: 'Điềm tĩnh, suy nghĩ thấu đáo',
      },
      {
        key: 'humor',
        label: 'Dùng sự hài hước và quan tâm để làm dịu không khí',
        trait: 'Lạc quan, biết xoa dịu',
      },
      {
        key: 'write_out',
        label: 'Nhắn tin bày tỏ cảm xúc rõ ràng hơn khi nói trực tiếp',
        trait: 'Nhạy cảm, cẩn trọng trong lời nói',
      },
    ],
  },
  {
    id: 'communication_pace',
    category: 'Nhịp độ nhắn tin',
    question: 'Tần suất nhắn tin bạn cảm thấy thoải mái nhất?',
    options: [
      {
        key: 'all_day',
        label: 'Chia sẻ những chuyện nhỏ suốt cả ngày',
        trait: 'Thích sự kết nối liên tục',
      },
      {
        key: 'evening_deep',
        label: 'Ban ngày tập trung làm việc, tối call/chat sâu',
        trait: 'Độc lập nhưng vẫn ấm áp',
      },
      {
        key: 'voice_call',
        label: 'Thích gọi điện hoặc gặp trực tiếp hơn nhắn dài',
        trait: 'Ưa sự chân thực trực tiếp',
      },
      {
        key: 'flexible',
        label: 'Tự nhiên theo cảm xúc, không áp lực trả lời ngay',
        trait: 'Thoải mái, tôn trọng không gian riêng',
      },
    ],
  },
  {
    id: 'relationship_goal',
    category: 'Kỳ vọng kết nối',
    question: 'Bạn đang tìm kiếm điều gì trên LoveSync?',
    options: [
      {
        key: 'serious',
        label: 'Một mối quan hệ nghiêm túc, gắn bó lâu dài',
        trait: 'Nghiêm túc và chân thành',
      },
      {
        key: 'slow_grow',
        label: 'Làm bạn trò chuyện hợp gu rồi tiến xa tự nhiên',
        trait: 'Chậm rãi, đề cao sự đồng điệu',
      },
      {
        key: 'companion',
        label: 'Người đồng hành chia sẻ sở thích và cuộc sống',
        trait: 'Tìm kiếm bạn đồng hành tâm giao',
      },
      {
        key: 'open',
        label: 'Cởi mở làm quen và xem duyên đưa tới đâu',
        trait: 'Cởi mở, tích cực',
      },
    ],
  },
];

export const DISCOVERY_INTEREST_SUGGESTIONS: string[] = [
  'Cà phê',
  'Du lịch',
  'Phim ảnh',
  'Âm nhạc',
  'Nấu ăn',
  'Chụp ảnh',
  'Đọc sách',
  'Gym & Fitness',
  'Thú cưng',
  'Ẩm thực đường phố',
  'Chạy bộ',
  'Gaming',
  'Cắm trại',
  'Nghệ thuật',
  'Boardgame',
  'Công nghệ',
];
