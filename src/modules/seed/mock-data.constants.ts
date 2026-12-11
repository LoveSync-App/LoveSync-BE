import {
  DiscoveryGender,
  DiscoveryProfile,
} from '../discovery/schemas/discovery-profile.schema';

export const MOCK_DEMO_PASSWORD = 'Mock@123456';
export const MOCK_DEMO_EMAIL = 'demo@mock.lovesync.dev';

export interface MockDiscoverySeedUser {
  email: string;
  name: string;
  avatar: string;
  code: string;
  gender: DiscoveryGender;
  interestedIn: DiscoveryGender[];
  birthYear: number;
  bio: string;
  photos: string[];
  interests: string[];
  province: string;
  coordinates: [number, number]; // [lng, lat]
  quizAnswers: DiscoveryProfile['quizAnswers'];
  aiPersona: NonNullable<DiscoveryProfile['aiPersona']>;
}

export const MOCK_DEMO_USER: MockDiscoverySeedUser = {
  email: MOCK_DEMO_EMAIL,
  name: 'Minh Khôi (Demo)',
  avatar:
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&q=80',
  code: 'mockdemo01',
  gender: DiscoveryGender.MALE,
  interestedIn: [DiscoveryGender.FEMALE, DiscoveryGender.MALE],
  birthYear: 2000,
  bio: 'Thích cà phê sáng, nghe nhạc indie và tìm một người đồng điệu để chia sẻ những chuyện nhỏ mỗi ngày.',
  photos: [
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=800&q=80',
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=800&q=80',
  ],
  interests: ['Cà phê', 'Du lịch', 'Âm nhạc', 'Phim ảnh', 'Chụp ảnh'],
  province: 'TP. Hồ Chí Minh',
  coordinates: [106.7009, 10.7769],
  quizAnswers: [
    {
      questionId: 'love_language',
      answerKey: 'quality_time',
      answerText: 'Dành trọn thời gian chất lượng bên nhau',
    },
    {
      questionId: 'ideal_date',
      answerKey: 'coffee_talk',
      answerText: 'Quán cà phê yên tĩnh và trò chuyện hàng giờ',
    },
    {
      questionId: 'weekend_rhythm',
      answerKey: 'balanced',
      answerText: 'Một ngày ra ngoài, một ngày nghỉ ngơi',
    },
    {
      questionId: 'conflict_style',
      answerKey: 'talk_now',
      answerText: 'Ngồi xuống nói thẳng nhẹ nhàng để giải quyết ngay',
    },
    {
      questionId: 'communication_pace',
      answerKey: 'evening_deep',
      answerText: 'Ban ngày tập trung làm việc, tối call/chat sâu',
    },
    {
      questionId: 'relationship_goal',
      answerKey: 'serious',
      answerText: 'Một mối quan hệ nghiêm túc, gắn bó lâu dài',
    },
  ],
  aiPersona: {
    vibeTitle: 'Ấm áp & Tinh tế',
    vibeSummary:
      'Yêu thích cà phê, du lịch và những cuộc trò chuyện sâu sắc buổi tối.',
    communicationStyle: 'Độc lập nhưng vẫn ấm áp',
    loveLanguage: 'Trân trọng thời gian bên nhau',
    updatedAt: new Date('2026-12-11T00:00:00.000Z'),
  },
};

export const MOCK_DISCOVERY_USERS: MockDiscoverySeedUser[] = [
  {
    email: 'linh.nguyen@mock.lovesync.dev',
    name: 'Khánh Linh',
    avatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&q=80',
    code: 'mockusr001',
    gender: DiscoveryGender.FEMALE,
    interestedIn: [DiscoveryGender.MALE],
    birthYear: 2001,
    bio: 'Mê cà phê sữa đá, chụp ảnh film và đi dạo phố lúc hoàng hôn. Tìm người cùng tần số để trò chuyện mỗi tối.',
    photos: [
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&q=80',
    ],
    interests: ['Cà phê', 'Chụp ảnh', 'Du lịch', 'Âm nhạc'],
    province: 'TP. Hồ Chí Minh',
    coordinates: [106.6958, 10.7825],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'quality_time',
        answerText: 'Dành trọn thời gian chất lượng bên nhau',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'coffee_talk',
        answerText: 'Quán cà phê yên tĩnh và trò chuyện hàng giờ',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'balanced',
        answerText: 'Một ngày ra ngoài, một ngày nghỉ ngơi',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'talk_now',
        answerText: 'Ngồi xuống nói thẳng nhẹ nhàng để giải quyết ngay',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'evening_deep',
        answerText: 'Ban ngày tập trung làm việc, tối call/chat sâu',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'serious',
        answerText: 'Một mối quan hệ nghiêm túc, gắn bó lâu dài',
      },
    ],
    aiPersona: {
      vibeTitle: 'Nàng thơ Cà phê & Film',
      vibeSummary:
        'Dịu dàng, trân trọng những khoảnh khắc chất lượng và thích trò chuyện sâu.',
      communicationStyle: 'Độc lập nhưng vẫn ấm áp',
      loveLanguage: 'Trân trọng thời gian bên nhau',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'thao.vy@mock.lovesync.dev',
    name: 'Thảo Vy',
    avatar:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&q=80',
    code: 'mockusr002',
    gender: DiscoveryGender.FEMALE,
    interestedIn: [DiscoveryGender.MALE],
    birthYear: 2002,
    bio: 'Team mê ẩm thực đường phố, nuôi một bé mèo mướp và thích xem phim Ghibli vào cuối tuần.',
    photos: [
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&q=80',
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&q=80',
    ],
    interests: ['Thú cưng', 'Phim ảnh', 'Ẩm thực đường phố', 'Nấu ăn'],
    province: 'TP. Hồ Chí Minh',
    coordinates: [106.6822, 10.7626],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'acts',
        answerText: 'Những hành động quan tâm nhỏ mỗi ngày',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'street_food',
        answerText: 'Dạo phố ăn vặt và khám phá những góc mới',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'homebody',
        answerText: 'Ở nhà nạp năng lượng, xem phim, nấu ăn',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'humor',
        answerText: 'Dùng sự hài hước và quan tâm để làm dịu không khí',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'all_day',
        answerText: 'Chia sẻ những chuyện nhỏ suốt cả ngày',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'slow_grow',
        answerText: 'Làm bạn trò chuyện hợp gu rồi tiến xa tự nhiên',
      },
    ],
    aiPersona: {
      vibeTitle: 'Ngọt ngào & Gần gũi',
      vibeSummary:
        'Thích những niềm vui giản dị, yêu thú cưng và luôn biết làm dịu bầu không khí.',
      communicationStyle: 'Thích sự kết nối liên tục',
      loveLanguage: 'Chăm sóc qua hành động',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'ha.my@mock.lovesync.dev',
    name: 'Hà My',
    avatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80',
    code: 'mockusr003',
    gender: DiscoveryGender.FEMALE,
    interestedIn: [DiscoveryGender.MALE],
    birthYear: 1999,
    bio: 'Product Designer thích chạy bộ sáng sớm, đọc sách tâm lý và săn quán cà phê specialty.',
    photos: [
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&q=80',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80',
    ],
    interests: ['Chạy bộ', 'Đọc sách', 'Cà phê', 'Nghệ thuật'],
    province: 'TP. Hồ Chí Minh',
    coordinates: [106.7218, 10.7942],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'words',
        answerText: 'Những lời khen ngợi và động viên chân thành',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'coffee_talk',
        answerText: 'Quán cà phê yên tĩnh và trò chuyện hàng giờ',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'explorer',
        answerText: 'Lên lịch đi chơi, cà phê mới hoặc phượt ngắn',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'talk_now',
        answerText: 'Ngồi xuống nói thẳng nhẹ nhàng để giải quyết ngay',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'evening_deep',
        answerText: 'Ban ngày tập trung làm việc, tối call/chat sâu',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'serious',
        answerText: 'Một mối quan hệ nghiêm túc, gắn bó lâu dài',
      },
    ],
    aiPersona: {
      vibeTitle: 'Sáng tạo & Tích cực',
      vibeSummary:
        'Giàu năng lượng tích cực, thích nghệ thuật, chạy bộ và giao tiếp thẳng thắn.',
      communicationStyle: 'Độc lập nhưng vẫn ấm áp',
      loveLanguage: 'Ấm áp qua lời nói',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'ngoc.anh@mock.lovesync.dev',
    name: 'Ngọc Anh',
    avatar:
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=600&q=80',
    code: 'mockusr004',
    gender: DiscoveryGender.FEMALE,
    interestedIn: [DiscoveryGender.MALE],
    birthYear: 2000,
    bio: 'Đam mê cắm trại Đà Lạt, nghe acoustic và tìm bạn đồng hành cùng đi khắp Việt Nam.',
    photos: [
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&q=80',
    ],
    interests: ['Cắm trại', 'Du lịch', 'Âm nhạc', 'Chụp ảnh'],
    province: 'TP. Hồ Chí Minh',
    coordinates: [106.6602, 10.7689],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'touch',
        answerText: 'Cái nắm tay, cái ôm ấm áp',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'outdoor',
        answerText: 'Picnic, đi biển hoặc dã ngoại gần thiên nhiên',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'explorer',
        answerText: 'Lên lịch đi chơi, cà phê mới hoặc phượt ngắn',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'cool_down',
        answerText: 'Cần chút thời gian bình tĩnh rồi mới tâm sự',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'voice_call',
        answerText: 'Thích gọi điện hoặc gặp trực tiếp hơn nhắn dài',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'companion',
        answerText: 'Người đồng hành chia sẻ sở thích và cuộc sống',
      },
    ],
    aiPersona: {
      vibeTitle: 'Tự do & Yêu thiên nhiên',
      vibeSummary:
        'Hào hứng với những chuyến đi xa, thích âm nhạc acoustic và sự chân thành.',
      communicationStyle: 'Ưa sự chân thực trực tiếp',
      loveLanguage: 'Gần gũi và tình cảm',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'phuong.thao@mock.lovesync.dev',
    name: 'Phương Thảo',
    avatar:
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=600&q=80',
    code: 'mockusr005',
    gender: DiscoveryGender.FEMALE,
    interestedIn: [DiscoveryGender.MALE],
    birthYear: 2003,
    bio: 'Sinh viên năm cuối thích boardgame, matcha latte và những buổi xem phim tối thứ 6.',
    photos: [
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=800&q=80',
    ],
    interests: ['Boardgame', 'Phim ảnh', 'Cà phê', 'Gaming'],
    province: 'Hà Nội',
    coordinates: [105.8342, 21.0278],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'quality_time',
        answerText: 'Dành trọn thời gian chất lượng bên nhau',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'movie_chill',
        answerText: 'Xem phim rồi đi ăn tối nhẹ nhàng',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'social',
        answerText: 'Tụ tập bạn bè, thể thao hoặc tham gia sự kiện',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'humor',
        answerText: 'Dùng sự hài hước và quan tâm để làm dịu không khí',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'all_day',
        answerText: 'Chia sẻ những chuyện nhỏ suốt cả ngày',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'open',
        answerText: 'Cởi mở làm quen và xem duyên đưa tới đâu',
      },
    ],
    aiPersona: {
      vibeTitle: 'Năng động & Hài hước',
      vibeSummary:
        'Luôn mang lại tiếng cười, thích boardgame, phim ảnh và dễ bắt chuyện.',
      communicationStyle: 'Thích sự kết nối liên tục',
      loveLanguage: 'Trân trọng thời gian bên nhau',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'bao.ngoc@mock.lovesync.dev',
    name: 'Bảo Ngọc',
    avatar:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&q=80',
    code: 'mockusr006',
    gender: DiscoveryGender.FEMALE,
    interestedIn: [DiscoveryGender.MALE],
    birthYear: 1998,
    bio: 'Yêu biển Đà Nẵng, thích nấu ăn kiểu Nhật và tìm một mối quan hệ bình yên, trưởng thành.',
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&q=80',
    ],
    interests: ['Nấu ăn', 'Du lịch', 'Đọc sách', 'Gym & Fitness'],
    province: 'Đà Nẵng',
    coordinates: [108.2022, 16.0544],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'acts',
        answerText: 'Những hành động quan tâm nhỏ mỗi ngày',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'outdoor',
        answerText: 'Picnic, đi biển hoặc dã ngoại gần thiên nhiên',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'balanced',
        answerText: 'Một ngày ra ngoài, một ngày nghỉ ngơi',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'cool_down',
        answerText: 'Cần chút thời gian bình tĩnh rồi mới tâm sự',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'flexible',
        answerText: 'Tự nhiên theo cảm xúc, không áp lực trả lời ngay',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'serious',
        answerText: 'Một mối quan hệ nghiêm túc, gắn bó lâu dài',
      },
    ],
    aiPersona: {
      vibeTitle: 'Bình yên & Trưởng thành',
      vibeSummary:
        'Chu đáo, yêu lối sống lành mạnh và tìm kiếm sự gắn bó chân thành.',
      communicationStyle: 'Thoải mái, tôn trọng không gian riêng',
      loveLanguage: 'Chăm sóc qua hành động',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'gia.huy@mock.lovesync.dev',
    name: 'Gia Huy',
    avatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&q=80',
    code: 'mockusr007',
    gender: DiscoveryGender.MALE,
    interestedIn: [DiscoveryGender.FEMALE],
    birthYear: 1999,
    bio: 'Software Engineer thích pha pour-over tại nhà, chơi guitar và đi phượt cuối tuần.',
    photos: [
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&q=80',
    ],
    interests: ['Công nghệ', 'Cà phê', 'Âm nhạc', 'Du lịch'],
    province: 'TP. Hồ Chí Minh',
    coordinates: [106.705, 10.779],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'quality_time',
        answerText: 'Dành trọn thời gian chất lượng bên nhau',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'coffee_talk',
        answerText: 'Quán cà phê yên tĩnh và trò chuyện hàng giờ',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'balanced',
        answerText: 'Một ngày ra ngoài, một ngày nghỉ ngơi',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'talk_now',
        answerText: 'Ngồi xuống nói thẳng nhẹ nhàng để giải quyết ngay',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'evening_deep',
        answerText: 'Ban ngày tập trung làm việc, tối call/chat sâu',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'serious',
        answerText: 'Một mối quan hệ nghiêm túc, gắn bó lâu dài',
      },
    ],
    aiPersona: {
      vibeTitle: 'Chân thành & Yêu công nghệ',
      vibeSummary:
        'Thích cà phê thủ công, âm nhạc và luôn lắng nghe nghiêm túc.',
      communicationStyle: 'Độc lập nhưng vẫn ấm áp',
      loveLanguage: 'Trân trọng thời gian bên nhau',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'duc.anh@mock.lovesync.dev',
    name: 'Đức Anh',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80',
    code: 'mockusr008',
    gender: DiscoveryGender.MALE,
    interestedIn: [DiscoveryGender.FEMALE],
    birthYear: 2001,
    bio: 'Mê gym, chụp ảnh street style và săn quán ăn ngon khắp Sài Gòn.',
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
    ],
    interests: ['Gym & Fitness', 'Chụp ảnh', 'Ẩm thực đường phố', 'Phim ảnh'],
    province: 'TP. Hồ Chí Minh',
    coordinates: [106.678, 10.772],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'touch',
        answerText: 'Cái nắm tay, cái ôm ấm áp',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'street_food',
        answerText: 'Dạo phố ăn vặt và khám phá những góc mới',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'social',
        answerText: 'Tụ tập bạn bè, thể thao hoặc tham gia sự kiện',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'humor',
        answerText: 'Dùng sự hài hước và quan tâm để làm dịu không khí',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'voice_call',
        answerText: 'Thích gọi điện hoặc gặp trực tiếp hơn nhắn dài',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'companion',
        answerText: 'Người đồng hành chia sẻ sở thích và cuộc sống',
      },
    ],
    aiPersona: {
      vibeTitle: 'Năng lượng & Cuốn hút',
      vibeSummary:
        'Thích thể thao, ẩm thực và tạo không khí vui vẻ trong mỗi cuộc gặp.',
      communicationStyle: 'Ưa sự chân thực trực tiếp',
      loveLanguage: 'Gần gũi và tình cảm',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'hoang.nam@mock.lovesync.dev',
    name: 'Hoàng Nam',
    avatar:
      'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=600&q=80',
    code: 'mockusr009',
    gender: DiscoveryGender.MALE,
    interestedIn: [DiscoveryGender.FEMALE],
    birthYear: 1998,
    bio: 'Kiến trúc sư thích vẽ ký họa, đọc sách và nấu bữa tối ngon cho người thương.',
    photos: [
      'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=800&q=80',
    ],
    interests: ['Nghệ thuật', 'Nấu ăn', 'Đọc sách', 'Cà phê'],
    province: 'TP. Hồ Chí Minh',
    coordinates: [106.712, 10.801],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'acts',
        answerText: 'Những hành động quan tâm nhỏ mỗi ngày',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'movie_chill',
        answerText: 'Xem phim rồi đi ăn tối nhẹ nhàng',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'homebody',
        answerText: 'Ở nhà nạp năng lượng, xem phim, nấu ăn',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'cool_down',
        answerText: 'Cần chút thời gian bình tĩnh rồi mới tâm sự',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'evening_deep',
        answerText: 'Ban ngày tập trung làm việc, tối call/chat sâu',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'serious',
        answerText: 'Một mối quan hệ nghiêm túc, gắn bó lâu dài',
      },
    ],
    aiPersona: {
      vibeTitle: 'Điềm đạm & Sâu sắc',
      vibeSummary:
        'Chu đáo qua hành động, yêu nghệ thuật và thích không gian ấm cúng.',
      communicationStyle: 'Độc lập nhưng vẫn ấm áp',
      loveLanguage: 'Chăm sóc qua hành động',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'tuan.kiet@mock.lovesync.dev',
    name: 'Tuấn Kiệt',
    avatar:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=600&q=80',
    code: 'mockusr010',
    gender: DiscoveryGender.MALE,
    interestedIn: [DiscoveryGender.FEMALE],
    birthYear: 2002,
    bio: 'Thích chạy bộ Hồ Tây, chơi boardgame và tìm bạn cùng đi xem concert.',
    photos: [
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=800&q=80',
    ],
    interests: ['Chạy bộ', 'Boardgame', 'Âm nhạc', 'Gaming'],
    province: 'Hà Nội',
    coordinates: [105.819, 21.054],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'words',
        answerText: 'Những lời khen ngợi và động viên chân thành',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'street_food',
        answerText: 'Dạo phố ăn vặt và khám phá những góc mới',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'explorer',
        answerText: 'Lên lịch đi chơi, cà phê mới hoặc phượt ngắn',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'talk_now',
        answerText: 'Ngồi xuống nói thẳng nhẹ nhàng để giải quyết ngay',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'all_day',
        answerText: 'Chia sẻ những chuyện nhỏ suốt cả ngày',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'slow_grow',
        answerText: 'Làm bạn trò chuyện hợp gu rồi tiến xa tự nhiên',
      },
    ],
    aiPersona: {
      vibeTitle: 'Trẻ trung & Thân thiện',
      vibeSummary:
        'Cởi mở, thích hoạt động ngoài trời và luôn động viên người xung quanh.',
      communicationStyle: 'Thích sự kết nối liên tục',
      loveLanguage: 'Ấm áp qua lời nói',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'quoc.bao@mock.lovesync.dev',
    name: 'Quốc Bảo',
    avatar:
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=600&q=80',
    code: 'mockusr011',
    gender: DiscoveryGender.MALE,
    interestedIn: [DiscoveryGender.FEMALE],
    birthYear: 2000,
    bio: 'Yêu thú cưng, thích cắm trại và chụp ảnh phong cảnh mỗi dịp cuối tuần.',
    photos: [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&q=80',
    ],
    interests: ['Thú cưng', 'Cắm trại', 'Chụp ảnh', 'Du lịch'],
    province: 'Đà Nẵng',
    coordinates: [108.221, 16.068],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'quality_time',
        answerText: 'Dành trọn thời gian chất lượng bên nhau',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'outdoor',
        answerText: 'Picnic, đi biển hoặc dã ngoại gần thiên nhiên',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'explorer',
        answerText: 'Lên lịch đi chơi, cà phê mới hoặc phượt ngắn',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'humor',
        answerText: 'Dùng sự hài hước và quan tâm để làm dịu không khí',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'flexible',
        answerText: 'Tự nhiên theo cảm xúc, không áp lực trả lời ngay',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'companion',
        answerText: 'Người đồng hành chia sẻ sở thích và cuộc sống',
      },
    ],
    aiPersona: {
      vibeTitle: 'Ấm áp & Yêu khám phá',
      vibeSummary:
        'Thích thiên nhiên, động vật và luôn tôn trọng không gian riêng của nhau.',
      communicationStyle: 'Thoải mái, tôn trọng không gian riêng',
      loveLanguage: 'Trân trọng thời gian bên nhau',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
  {
    email: 'nhat.minh@mock.lovesync.dev',
    name: 'Nhật Minh',
    avatar:
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=600&q=80',
    code: 'mockusr012',
    gender: DiscoveryGender.MALE,
    interestedIn: [DiscoveryGender.FEMALE, DiscoveryGender.MALE],
    birthYear: 1997,
    bio: 'Đam mê cà phê rang xay, phim tài liệu và những chuyến roadtrip dọc bờ biển.',
    photos: [
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=800&q=80',
    ],
    interests: ['Cà phê', 'Phim ảnh', 'Du lịch', 'Công nghệ'],
    province: 'TP. Hồ Chí Minh',
    coordinates: [106.691, 10.788],
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'acts',
        answerText: 'Những hành động quan tâm nhỏ mỗi ngày',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'coffee_talk',
        answerText: 'Quán cà phê yên tĩnh và trò chuyện hàng giờ',
      },
      {
        questionId: 'weekend_rhythm',
        answerKey: 'balanced',
        answerText: 'Một ngày ra ngoài, một ngày nghỉ ngơi',
      },
      {
        questionId: 'conflict_style',
        answerKey: 'talk_now',
        answerText: 'Ngồi xuống nói thẳng nhẹ nhàng để giải quyết ngay',
      },
      {
        questionId: 'communication_pace',
        answerKey: 'evening_deep',
        answerText: 'Ban ngày tập trung làm việc, tối call/chat sâu',
      },
      {
        questionId: 'relationship_goal',
        answerKey: 'serious',
        answerText: 'Một mối quan hệ nghiêm túc, gắn bó lâu dài',
      },
    ],
    aiPersona: {
      vibeTitle: 'Chững chạc & Lãng mạn',
      vibeSummary:
        'Thích sự tinh tế, rõ ràng trong giao tiếp và những buổi trò chuyện có chiều sâu.',
      communicationStyle: 'Độc lập nhưng vẫn ấm áp',
      loveLanguage: 'Chăm sóc qua hành động',
      updatedAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  },
];
