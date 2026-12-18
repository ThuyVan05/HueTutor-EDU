const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai');

const LEARNING_PATH_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    summary: {
      type: SchemaType.STRING,
      description: 'Tóm tắt tổng quan mục tiêu và chiến lược của lộ trình học tập bằng tiếng Việt (2-3 câu).',
    },
    milestones: {
      type: SchemaType.ARRAY,
      description: 'Danh sách các chuyên đề theo từng tuần học (từ 4 đến 8 tuần).',
      items: {
        type: SchemaType.OBJECT,
        properties: {
          week_number: {
            type: SchemaType.INTEGER,
            description: 'Số thứ tự tuần học (bắt đầu từ 1).',
          },
          topic_title: {
            type: SchemaType.STRING,
            description: 'Tên chuyên đề trọng tâm của tuần đó.',
          },
          objectives: {
            type: SchemaType.STRING,
            description: 'Mục tiêu đầu ra cụ thể, dạng bài tập cần thành thạo và tiêu chí đánh giá.',
          },
        },
        required: ['week_number', 'topic_title', 'objectives'],
      },
    },
  },
  required: ['summary', 'milestones'],
};

function buildFallbackLearningPath({ subject, grade_level, current_level, learning_goal, weeks = 6 }) {
  const safeWeeks = Math.min(8, Math.max(4, Number(weeks) || 6));
  const subj = subject || 'Toán';
  const grade = grade_level || 'THPT';
  const levelText = current_level || 'trung bình khá';
  const goalText = learning_goal || 'nâng cao điểm số và tự tin trong các kỳ kiểm tra';

  const templates = {
    Toán: [
      {
        topic_title: 'Đánh giá đầu vào & Hệ thống hóa kiến thức Đại số cốt lõi',
        objectives:
          'Rà soát lỗ hổng kiến thức nền tảng, thành thạo biến đổi biểu thức, phương trình và bất phương trình trọng tâm.',
      },
      {
        topic_title: 'Chuyên đề Hàm số, Đồ thị & Tương giao',
        objectives:
          'Nắm vững tính đơn điệu, cực trị, khảo sát đồ thị và giải quyết bài toán chứa tham số thường gặp trong đề thi.',
      },
      {
        topic_title: 'Hình học phẳng / Không gian & Kỹ thuật vẽ hình phụ',
        objectives:
          'Rèn tư duy chứng minh hình học, tính khoảng cách, góc và ứng dụng phương pháp tọa độ chuẩn xác.',
      },
      {
        topic_title: 'Các dạng toán thực tế, Tổ hợp - Xác suất & Thống kê',
        objectives:
          'Vận dụng mô hình hóa toán học giải quyết bài toán thực tiễn theo định hướng chương trình GDPT 2018.',
      },
      {
        topic_title: 'Chuyên sâu bài tập Vận dụng - Vận dụng cao theo mục tiêu điểm số',
        objectives:
          'Phân tích phương pháp giải nhanh, tránh bẫy trắc nghiệm và tối ưu hóa kỹ năng trình bày tự luận.',
      },
      {
        topic_title: 'Luyện đề tổng hợp bấm giờ & Sửa lỗi sai cá nhân hóa',
        objectives:
          'Thực hành 2-3 đề chuẩn cấu trúc Sở GD&ĐT Thừa Thiên Huế, chấm chữa chi tiết và chốt chiến thuật làm bài.',
      },
      {
        topic_title: 'Ôn tập chuyên biệt các chuyên đề còn yếu sau bài kiểm tra giữa kỳ',
        objectives:
          'Củng cố trực tiếp nhóm câu hỏi học sinh hay mất điểm, nâng tỷ lệ chính xác lên trên 85%.',
      },
      {
        topic_title: 'Tổng duyệt kiến thức & Đánh giá đầu ra cuối lộ trình',
        objectives:
          'Hoàn thành bài kiểm tra đầu ra toàn diện, đối chiếu với mục tiêu ban đầu và đề xuất kế hoạch giai đoạn tiếp theo.',
      },
    ],
    'Tiếng Anh': [
      {
        topic_title: 'Kiểm tra năng lực đầu vào & Hệ thống 12 thì + Hòa hợp Chủ - Vị',
        objectives:
          'Nắm chắc công thức, dấu hiệu nhận biết các thì trọng tâm và loại bỏ lỗi chia động từ cơ bản.',
      },
      {
        topic_title: 'Cấu trúc câu trọng tâm: Bị động, Điều kiện & Tường thuật',
        objectives:
          'Thành thạo kỹ năng chuyển đổi câu không đổi nghĩa và phân tích cấu trúc ngữ pháp trong đề thi.',
      },
      {
        topic_title: 'Mệnh đề quan hệ, Cụm động từ (Phrasal Verbs) & Từ vựng theo chủ đề',
        objectives:
          'Mở rộng vốn từ vựng học thuật theo sách giáo khoa Global Success và ứng dụng cụm động từ chính xác.',
      },
      {
        topic_title: 'Kỹ năng Đọc điền từ (Cloze Test) & Đọc hiểu (Reading Comprehension)',
        objectives:
          'Áp dụng chiến thuật Skimming, Scanning tìm từ khóa và suy luận nghĩa từ mới dựa vào ngữ cảnh.',
      },
      {
        topic_title: 'Phát âm, Trọng âm & Chức năng giao tiếp thực tế',
        objectives:
          'Ghi nhớ quy tắc phát âm đuôi -ed/-s, quy tắc đánh trọng âm 2-3 âm tiết và phản xạ giao tiếp tự nhiên.',
      },
      {
        topic_title: 'Luyện đề thi tổng hợp & Kiểm soát thời gian làm bài',
        objectives:
          'Hoàn thành bộ đề mô phỏng bấm giờ, tổng kết sổ tay lỗi sai thường gặp để bứt phá điểm số.',
      },
      {
        topic_title: 'Chuyên đề Viết đoạn văn / Sắp xếp câu chuẩn cấu trúc mới',
        objectives:
          'Luyện viết câu mạch lạc, sử dụng từ nối logic và hoàn thiện dạng bài sắp xếp hội thoại/bức thư.',
      },
      {
        topic_title: 'Thi thử tổng kết & Đánh giá tiến bộ toàn diện',
        objectives:
          'Thực hiện bài thi thử chuẩn hóa và đánh giá mức độ đạt mục tiêu học tập của học sinh.',
      },
    ],
    'Khoa học tự nhiên (Lý, Hóa, Sinh)': [
      {
        topic_title: 'Khảo sát nền tảng & Chuyên đề Vật lý: Khối lượng riêng, Áp suất & Lực',
        objectives:
          'Hiểu rõ bản chất vật lý, đổi đơn vị chuẩn và giải thành thạo các bài toán định lượng cơ bản.',
      },
      {
        topic_title: 'Chuyên đề Hóa học: Nguyên tử, Mol & Cân bằng phương trình phản ứng',
        objectives:
          'Nắm chắc hóa trị, tính toán theo phương trình hóa học và áp dụng định luật bảo toàn khối lượng.',
      },
      {
        topic_title: 'Acid - Base - Oxide - Muối & Nhận biết chất vô cơ',
        objectives:
          'Phân loại hợp chất vô cơ, đọc thang pH và giải bài tập chuỗi phản ứng hóa học.',
      },
      {
        topic_title: 'Quang học, Điện học & Năng lượng trong đời sống',
        objectives:
          'Vẽ sơ đồ mạch điện, tính điện trở, công suất và vận dụng định luật phản xạ/khúc xạ ánh sáng.',
      },
      {
        topic_title: 'Chuyên đề Sinh học: Trao đổi chất, Di truyền & Hệ sinh thái',
        objectives:
          'Hệ thống hóa kiến thức bằng sơ đồ tư duy và trả lời chính xác câu hỏi trắc nghiệm hiểu bản chất.',
      },
      {
        topic_title: 'Tổng ôn tích hợp 3 phân môn Lý - Hóa - Sinh & Luyện đề kiểm tra',
        objectives:
          'Giải đề kiểm tra tích hợp chuẩn GDPT 2018, cải thiện tốc độ tính toán và lập luận khoa học.',
      },
      {
        topic_title: 'Thực hành bài tập thí nghiệm & Câu hỏi thực tiễn nâng cao',
        objectives:
          'Phân tích bảng số liệu thí nghiệm và xử lý các câu hỏi tình huống vận dụng thực tế.',
      },
      {
        topic_title: 'Đánh giá cuối kỳ & Tổng kết tiến bộ học tập',
        objectives:
          'Kiểm tra tổng hợp toàn bộ chuyên đề và xây dựng định hướng ôn tập cho học kỳ kế tiếp.',
      },
    ],
    Văn: [
      {
        topic_title: 'Kiểm tra đầu vào & Kỹ năng Đọc hiểu văn bản theo chương trình GDPT 2018',
        objectives:
          'Nhận diện chính xác thể loại, phương thức biểu đạt, biện pháp tu từ và cách trả lời câu hỏi đọc hiểu đạt điểm tối đa.',
      },
      {
        topic_title: 'Kỹ thuật viết đoạn văn & bài văn Nghị luận xã hội thuyết phục',
        objectives:
          'Xây dựng hệ thống luận điểm mạch lạc, chọn dẫn chứng thời sự tiêu biểu và rèn tư duy phản biện.',
      },
      {
        topic_title: 'Phân tích tác phẩm Thơ & Truyện ngắn hiện đại (Ngữ liệu ngoài SGK)',
        objectives:
          'Thành thạo phương pháp phân tích hình ảnh, nghệ thuật trần thuật và cảm xúc nhân vật với đề mở.',
      },
      {
        topic_title: 'Diễn đạt, dùng từ, liên kết câu & Nâng cao phong cách viết văn',
        objectives:
          'Khắc phục lỗi diễn đạt lặp ý, trau chuốt câu mở bài - kết bài ấn tượng và giàu sức gợi.',
      },
      {
        topic_title: 'Luyện viết đề thi tổng hợp bấm giờ 90-120 phút',
        objectives:
          'Thực hành phân bổ thời gian khoa học giữa phần Đọc hiểu và phần Viết, chấm chữa chi tiết từng đoạn.',
      },
      {
        topic_title: 'Tổng ôn chiến thuật làm bài & Đánh giá tiến bộ cuối lộ trình',
        objectives:
          'Hoàn thiện bộ khung dẫn chứng cá nhân và thực hiện bài thi thử chuẩn hóa đạt mục tiêu điểm số.',
      },
      {
        topic_title: 'Chuyên sâu xử lý dạng đề so sánh hai tác phẩm / hai nhân vật',
        objectives:
          'Nắm vững bố cục bài văn so sánh văn học và rút ra điểm tương đồng, khác biệt sâu sắc.',
      },
      {
        topic_title: 'Tổng duyệt kỹ năng viết & Phản hồi cá nhân hóa trước kỳ thi',
        objectives:
          'Rà soát toàn bộ lỗi trình bày, chính tả và chốt phương pháp giữ phong độ ổn định trong phòng thi.',
      },
    ],
  };

  const baseList = templates[subj] || [
    {
      topic_title: `Kiểm tra đầu vào & Hệ thống kiến thức nền tảng môn ${subj}`,
      objectives: `Đánh giá năng lực thực tế (${levelText}) và củng cố các khái niệm cốt lõi cấp ${grade}.`,
    },
    {
      topic_title: `Chuyên đề trọng tâm phần 1 môn ${subj} (${grade})`,
      objectives: 'Thành thạo dạng bài tập cơ bản, rèn thói quen trình bày khoa học và chính xác.',
    },
    {
      topic_title: `Chuyên đề trọng tâm phần 2 & Liên kết kiến thức`,
      objectives: 'Giải quyết bài tập thông hiểu và kết nối các mảng kiến thức liên quan trong chương trình.',
    },
    {
      topic_title: `Kỹ năng giải bài tập Vận dụng & Xử lý câu hỏi bẫy`,
      objectives: 'Tăng cường tư duy phân tích đề, nhận diện nhanh dạng bài và tránh sai sót tính toán.',
    },
    {
      topic_title: `Thực hành chuyên sâu theo mục tiêu: ${goalText.slice(0, 60)}`,
      objectives: 'Luyện bộ câu hỏi chọn lọc sát với kỳ kiểm tra/kỳ thi sắp tới của học sinh.',
    },
    {
      topic_title: 'Luyện đề tổng hợp bấm giờ & Sửa lỗi cá nhân hóa',
      objectives: 'Hoàn thành 2 đề thi thử chuẩn cấu trúc, rà soát các phần kiến thức chưa vững.',
    },
    {
      topic_title: 'Củng cố chuyên đề còn yếu & Nâng cao tốc độ làm bài',
      objectives: 'Khắc phục triệt để các lỗi sai lặp lại và tối ưu chiến thuật phân bổ thời gian.',
    },
    {
      topic_title: 'Đánh giá đầu ra & Tổng kết lộ trình học tập',
      objectives: 'Làm bài kiểm tra tổng kết đối chiếu tiến bộ với mục tiêu ban đầu.',
    },
  ];

  const milestones = baseList.slice(0, safeWeeks).map((item, idx) => ({
    week_number: idx + 1,
    topic_title: item.topic_title,
    objectives: item.objectives,
  }));

  return {
    summary: `Lộ trình học tập cá nhân hóa ${safeWeeks} tuần môn ${subj} (${grade}) được thiết kế dành riêng cho học sinh tại TP. Huế với nền tảng hiện tại (${levelText}), hướng tới mục tiêu: ${goalText}.`,
    milestones,
    generated_by_ai: true,
    source: 'fallback_curriculum',
  };
}

async function generateLearningPath({
  subject,
  grade_level,
  current_level,
  learning_goal,
  weeks = 6,
}) {
  const safeWeeks = Math.min(8, Math.max(4, Number(weeks) || 6));
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn('[GeminiService] Thiếu GEMINI_API_KEY, sử dụng lộ trình mẫu chuẩn.');
    return buildFallbackLearningPath({ subject, grade_level, current_level, learning_goal, weeks: safeWeeks });
  }

  const prompt = `Thiết kế lộ trình học tập ${safeWeeks} tuần chuẩn GDPT 2018 cho học sinh tại TP. Huế:
- Môn: ${subject} (${grade_level})
- Học lực hiện tại: ${current_level || 'Trung bình khá'}
- Mục tiêu: ${learning_goal || 'Nâng cao điểm số'}

Yêu cầu trả về đúng JSON gồm summary (1–2 câu súc tích) và đúng ${safeWeeks} phần tử milestones (week_number 1..${safeWeeks}):
- topic_title: ngắn gọn, đúng trọng tâm chuyên đề.
- objectives: súc tích 1–2 câu ngắn đi thẳng vào kiến thức cốt lõi và dạng bài tập thực hành bám sát mục tiêu.`;

  // Ưu tiên model phản hồi nhanh nhất tương thích với API Key hiện tại, kèm dự phòng chuẩn gemini-2.5-flash / gemini-2.0-flash
  const candidateModels = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  const genAI = new GoogleGenerativeAI(apiKey);
  const PER_MODEL_TIMEOUT_MS = 8000;

  for (const modelName of candidateModels) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: LEARNING_PATH_SCHEMA,
          temperature: 0.4,
          maxOutputTokens: 1500,
        },
      });

      let timeoutId;
      const result = await Promise.race([
        model.generateContent(prompt).finally(() => clearTimeout(timeoutId)),
        new Promise((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error(`Timeout after ${PER_MODEL_TIMEOUT_MS}ms`)),
            PER_MODEL_TIMEOUT_MS
          );
          if (typeof timeoutId.unref === 'function') timeoutId.unref();
        }),
      ]);
      const text = result.response.text();
      const parsed = JSON.parse(text);

      if (
        parsed &&
        typeof parsed.summary === 'string' &&
        Array.isArray(parsed.milestones) &&
        parsed.milestones.length >= 4
      ) {
        const sanitizedMilestones = parsed.milestones.slice(0, 8).map((m, idx) => ({
          week_number: Number(m.week_number) || idx + 1,
          topic_title: String(m.topic_title || `Chuyên đề tuần ${idx + 1}`).trim(),
          objectives: String(m.objectives || 'Củng cố kiến thức và luyện tập thực hành.').trim(),
        }));

        return {
          summary: parsed.summary.trim(),
          milestones: sanitizedMilestones,
          generated_by_ai: true,
          source: `gemini:${modelName}`,
        };
      }
    } catch (err) {
      console.warn(`[GeminiService] Lỗi khi gọi model ${modelName}:`, err.message);
    }
  }

  console.warn('[GeminiService] Chuyển sang cơ chế Fallback lộ trình chuẩn sư phạm.');
  return buildFallbackLearningPath({ subject, grade_level, current_level, learning_goal, weeks: safeWeeks });
}

module.exports = {
  generateLearningPath,
  buildFallbackLearningPath,
};

