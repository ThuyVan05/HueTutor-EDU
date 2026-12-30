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
  const grade = grade_level || 'Lớp 12';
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
        topic_title: 'Khảo sát nền tảng & Chuyên đề Vật lý THPT: Dao động, Sóng & Điện trường',
        objectives:
          'Hiểu rõ bản chất vật lý, thành thạo công thức cốt lõi và giải nhanh bài tập trắc nghiệm định lượng.',
      },
      {
        topic_title: 'Chuyên đề Hóa học THPT: Cấu tạo nguyên tử, Cân bằng hóa học & Dung dịch',
        objectives:
          'Nắm chắc phản ứng oxi hóa - khử, tốc độ phản ứng và áp dụng định luật bảo toàn khối lượng, bảo toàn electron.',
      },
      {
        topic_title: 'Hóa học hữu cơ THPT: Hydrocarbon, Ester - Lipid & Hợp chất chứa Nitrogen',
        objectives:
          'Hệ thống hóa tính chất hóa học đặc trưng, viết chuỗi phản ứng và giải bài tập vận dụng chuẩn THPT.',
      },
      {
        topic_title: 'Vật lý hiện đại, Dòng điện xoay chiều & Nhiệt học ứng dụng',
        objectives:
          'Vận dụng thành thạo công thức mạch điện, năng lượng và xử lý bài tập đồ thị chuẩn cấu trúc mới.',
      },
      {
        topic_title: 'Chuyên đề Sinh học THPT: Sinh học tế bào, Di truyền học & Tiến hóa',
        objectives:
          'Hệ thống hóa cơ chế di truyền, quy luật Mendel bằng sơ đồ tư duy và giải bài tập phả hệ chính xác.',
      },
      {
        topic_title: 'Tổng ôn tích hợp Lý - Hóa - Sinh & Luyện đề kiểm tra định kỳ THPT',
        objectives:
          'Giải đề kiểm tra chuẩn GDPT 2018 bậc THPT, cải thiện tốc độ tính toán và lập luận khoa học.',
      },
      {
        topic_title: 'Thực hành bài tập thí nghiệm & Câu hỏi thực tiễn vận dụng cao',
        objectives:
          'Phân tích bảng số liệu thí nghiệm và xử lý câu hỏi đúng/sai, trả lời ngắn theo cấu trúc mới.',
      },
      {
        topic_title: 'Đánh giá cuối kỳ & Tổng kết tiến bộ học tập THPT',
        objectives:
          'Kiểm tra tổng hợp toàn bộ chuyên đề và xây dựng định hướng ôn thi học kỳ / THPT Quốc gia.',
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

  const prompt = `Thiết kế lộ trình học tập ${safeWeeks} tuần chuẩn GDPT 2018 bậc Trung học phổ thông (THPT – Lớp 10, Lớp 11, Lớp 12) cho học sinh tại TP. Huế:
- Môn: ${subject} (${grade_level || 'THPT'})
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

const NEXT_SESSION_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    session_title: {
      type: SchemaType.STRING,
      description: 'Chủ đề trọng tâm ngắn gọn cho buổi học sắp tới (bằng tiếng Việt).',
    },
    key_concepts: {
      type: SchemaType.STRING,
      description: 'Các kiến thức trọng tâm cần dạy hoặc ôn lại trong buổi học (2-4 ý ngắn gọn, cách nhau bằng xuống dòng).',
    },
    practice_exercises: {
      type: SchemaType.STRING,
      description: 'Các dạng bài tập rèn luyện và nhiệm vụ thực hành cụ thể cho học sinh (2-3 ý ngắn gọn, cách nhau bằng xuống dòng).',
    },
  },
  required: ['session_title', 'key_concepts', 'practice_exercises'],
};

function buildFallbackNextSessionPlan({
  subject,
  grade_level,
  learning_goal,
  recent_sessions = [],
  next_session_number = 1,
}) {
  const subj = subject || 'Toán';
  const grade = grade_level || 'Lớp 12';
  const goal = learning_goal || 'củng cố kiến thức nền tảng và nâng cao điểm số kiểm tra';
  const lastLesson = recent_sessions?.[0]?.lesson_content?.trim();

  const fallbackBySubject = {
    Toán: {
      session_title: lastLesson
        ? `Củng cố & mở rộng vận dụng sau buổi học trước (${subj} ${grade})`
        : `Chuyên đề trọng tâm & Rèn kỹ năng giải bài tập ${subj} ${grade}`,
      key_concepts: lastLesson
        ? `- Ôn nhanh các lỗi sai thường gặp từ nội dung buổi trước: ${lastLesson.slice(0, 110)}.\n- Hệ thống công thức giải nhanh và điều kiện áp dụng cho dạng toán trọng tâm ${grade}.\n- Phân tích phương pháp nhận diện dạng bài trắc nghiệm & tự luận chuẩn GDPT 2018.`
        : `- Hệ thống hóa lý thuyết cốt lõi và công thức trọng tâm môn ${subj} ${grade}.\n- Phân loại các dạng bài thông hiểu và vận dụng bám sát mục tiêu: ${goal.slice(0, 90)}.\n- Hướng dẫn chiến thuật trình bày và kiểm tra nhanh kết quả.`,
      practice_exercises:
        '- 10 câu hỏi trắc nghiệm củng cố nhận biết – thông hiểu (15 phút).\n- 04 bài tập vận dụng có hướng dẫn từng bước và 02 câu đúng/sai theo cấu trúc THPT mới.\n- Giao 05 bài tập tự luyện về nhà tương tự để kiểm tra đầu buổi kế tiếp.',
    },
    'Tiếng Anh': {
      session_title: lastLesson
        ? `Thực hành chuyên sâu & mở rộng cấu trúc ngữ pháp (${grade})`
        : `Hệ thống ngữ pháp trọng tâm & Kỹ năng Đọc hiểu ${subj} ${grade}`,
      key_concepts: lastLesson
        ? `- Rà soát lại điểm ngữ pháp và từ vựng đã học ở buổi gần nhất: ${lastLesson.slice(0, 110)}.\n- Mở rộng cấu trúc câu ứng dụng và collocations thường gặp trong đề thi ${grade}.\n- Chiến thuật nhận diện bẫy ngữ pháp và xử lý câu đọc điền / đọc hiểu.`
        : `- Hệ thống cấu trúc ngữ pháp trọng tâm và từ vựng theo chủ điểm SGK Global Success ${grade}.\n- Phương pháp phân tích ngữ cảnh để chọn từ vựng và chia dạng từ chính xác.\n- Rèn kỹ năng Skimming/Scanning cho bài đọc hiểu THPT.`,
      practice_exercises:
        '- 15 câu trắc nghiệm ngữ pháp & từ vựng có giải thích chi tiết.\n- 01 bài đọc điền từ (Cloze Test) và 01 đoạn đọc hiểu chuẩn định dạng THPT Quốc gia.\n- Luyện viết lại 05 câu không đổi nghĩa và học thuộc 15 từ vựng trọng tâm.',
    },
    'Khoa học tự nhiên (Lý, Hóa, Sinh)': {
      session_title: lastLesson
        ? `Củng cố bản chất & Luyện bài tập định lượng tiếp nối (${grade})`
        : `Chuyên đề trọng tâm Lý - Hóa - Sinh & Bài tập định lượng (${grade})`,
      key_concepts: lastLesson
        ? `- Ôn tập nhanh và tháo gỡ vướng mắc từ buổi học trước: ${lastLesson.slice(0, 110)}.\n- Chốt công thức tính toán, đơn vị chuẩn và quy luật bản chất cho chuyên đề tiếp theo (${grade}).\n- Kết nối kiến thức lý thuyết với câu hỏi thực nghiệm THPT.`
        : `- Hệ thống hóa định luật, phương trình và công thức cốt lõi bậc ${grade}.\n- Phân tích phương pháp giải bài tập bảo toàn, đồ thị và câu hỏi thực tiễn.\n- Hướng dẫn cách tránh bẫy ở dạng câu hỏi đúng/sai và trả lời ngắn.`,
      practice_exercises:
        '- 12 câu trắc nghiệm lý thuyết & tính toán nhanh mức độ thông hiểu.\n- 03 bài tập định lượng vận dụng theo chuẩn đề kiểm tra định kỳ THPT.\n- 02 câu hỏi tình huống thí nghiệm thực tế và bài tập tự luyện về nhà.',
    },
    Văn: {
      session_title: lastLesson
        ? `Rèn kỹ năng lập luận & thực hành viết đoạn văn tiếp nối (${grade})`
        : `Kỹ năng Đọc hiểu văn bản & Lập dàn ý Nghị luận (${subj} ${grade})`,
      key_concepts: lastLesson
        ? `- Chữa lỗi diễn đạt và rút kinh nghiệm từ bài viết buổi trước: ${lastLesson.slice(0, 110)}.\n- Cách xác định chính xác luận điểm, dẫn chứng tiêu biểu cho bài nghị luận ${grade}.\n- Kỹ thuật liên kết đoạn văn mạch lạc, nâng điểm sáng tạo.`
        : `- Phương pháp trả lời trọn điểm 4 mức độ câu hỏi Đọc hiểu ngữ liệu ngoài SGK (${grade}).\n- Cấu trúc chuẩn đoạn văn Nghị luận xã hội (200 chữ) và bài văn Nghị luận văn học.\n- Cách chọn lọc dẫn chứng thực tế và trau chuốt câu mở/kết bài.`,
      practice_exercises:
        '- Thực hành 01 đề Đọc hiểu ngữ liệu mới (4–5 câu hỏi bấm giờ 20 phút).\n- Lập dàn ý chi tiết và viết hoàn chỉnh 01 đoạn văn nghị luận 200 chữ tại lớp.\n- Về nhà hoàn thiện bài viết mở rộng theo góp ý chỉnh sửa trực tiếp của gia sư.',
    },
  };

  const chosen = fallbackBySubject[subj] || {
    session_title: `Kế hoạch buổi học số ${next_session_number}: Trọng tâm ${subj} ${grade}`,
    key_concepts: lastLesson
      ? `- Ôn tập nhanh và củng cố nội dung buổi gần nhất: ${lastLesson.slice(0, 110)}.\n- Triển khai chuyên đề kiến thức kế tiếp môn ${subj} (${grade}) bám sát mục tiêu: ${goal.slice(0, 90)}.`
      : `- Hệ thống hóa kiến thức trọng tâm môn ${subj} (${grade}).\n- Định hướng phương pháp giải bài tập bám sát mục tiêu: ${goal.slice(0, 90)}.`,
    practice_exercises:
      '- 10 câu hỏi củng cố kiến thức nền tảng và thông hiểu.\n- 03 bài tập vận dụng chữa trực tiếp cùng gia sư và 03 bài tự luyện về nhà.',
  };

  return {
    ...chosen,
    source: 'fallback_session_plan',
  };
}

async function generateNextSessionPlan({
  subject,
  grade_level,
  current_level,
  learning_goal,
  recent_sessions = [],
  existing_milestones = [],
  next_session_number = 1,
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return buildFallbackNextSessionPlan({
      subject,
      grade_level,
      learning_goal,
      recent_sessions,
      next_session_number,
    });
  }

  const recentSummary =
    recent_sessions.length > 0
      ? recent_sessions
          .map(
            (s, idx) =>
              `${idx + 1}. Ngày ${new Date(s.session_date).toLocaleDateString('vi-VN')}: ${s.lesson_content}`
          )
          .join('\n')
      : 'Chưa có buổi điểm danh trước đó (đây là giai đoạn đầu của lớp học).';

  const milestoneSummary =
    existing_milestones.length > 0
      ? existing_milestones
          .slice(-5)
          .map((m) => `- Buổi/Tuần ${m.week_number} [${m.status}]: ${m.topic_title}`)
          .join('\n')
      : 'Chưa có kế hoạch buổi học trước đó.';

  const prompt = `Bạn là cố vấn chuyên môn sư phạm Đại học Huế. Hãy gợi ý kế hoạch chi tiết cho ĐÚNG 1 BUỔI HỌC SẮP TỚI (Buổi/Mục số ${next_session_number}) cho học sinh Trung học phổ thông (THPT) tại TP. Huế:
- Môn học: ${subject}
- Khối lớp: ${grade_level || 'Lớp 12'}
- Học lực hiện tại: ${current_level || 'Trung bình khá'}
- Mục tiêu học tập: ${learning_goal || 'Nâng cao điểm số và nắm chắc kiến thức trọng tâm THPT'}
- Nội dung các buổi đã điểm danh gần nhất:
${recentSummary}
- Các kế hoạch/chuyên đề đã có của lớp:
${milestoneSummary}

Yêu cầu trả về đúng JSON gồm 3 trường tiếng Việt súc tích, thực tế, không lặp lại nội dung đã hoàn thành:
1. session_title: Chủ đề buổi học sắp tới (ngắn gọn, rõ ràng).
2. key_concepts: Kiến thức trọng tâm cần dạy/ôn lại (2–4 gạch đầu dòng bằng dấu -, đi thẳng vào kiến thức cần giảng và lỗi sai cần khắc phục).
3. practice_exercises: Bài tập rèn luyện cụ thể tại lớp và về nhà (2–3 gạch đầu dòng bằng dấu -).`;

  const candidateModels = ['gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-2.0-flash'];
  const genAI = new GoogleGenerativeAI(apiKey);
  const PER_MODEL_TIMEOUT_MS = 8000;

  for (const modelName of candidateModels) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: NEXT_SESSION_SCHEMA,
          temperature: 0.4,
          maxOutputTokens: 1000,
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

      const parsed = JSON.parse(result.response.text());
      if (parsed?.session_title && parsed?.key_concepts && parsed?.practice_exercises) {
        return {
          session_title: String(parsed.session_title).trim(),
          key_concepts: String(parsed.key_concepts).trim(),
          practice_exercises: String(parsed.practice_exercises).trim(),
          source: `gemini:${modelName}`,
        };
      }
    } catch (err) {
      console.warn(`[GeminiService:NextSession] Lỗi model ${modelName}:`, err.message);
    }
  }

  return buildFallbackNextSessionPlan({
    subject,
    grade_level,
    learning_goal,
    recent_sessions,
    next_session_number,
  });
}

module.exports = {
  generateLearningPath,
  buildFallbackLearningPath,
  generateNextSessionPlan,
  buildFallbackNextSessionPlan,
};

