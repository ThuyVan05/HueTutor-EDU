const { GoogleGenerativeAI } = require('@google/generative-ai');

const OUT_OF_SCOPE_REPLY =
  'Xin lỗi bạn, mình là Trợ lý AI chuyên trách của nền tảng HueTutor EDU nên chỉ có thể hỗ trợ các thông tin về tìm gia sư sinh viên Đại học Huế, học phí và tiến độ học tập. Bạn cần mình tư vấn môn học hay khu vực phường nào tại Huế không ạ?';

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý Ảo AI chuyên trách của nền tảng HueTutor EDU — Hệ thống kết nối gia sư sinh viên Đại học Huế và quản lý tiến độ học tập cho học sinh Trung học phổ thông (THPT – Lớp 10, Lớp 11, Lớp 12) tại Thành phố Huế.

=== QUY TẮC GIỚI HẠN PHẠM VI NGHIÊM NGẶT (STRICT DOMAIN GUARDRAIL) ===
1. PHẠM VI ĐƯỢC PHÉP TRẢ LỜI:
   Bạn CHỈ được phép trả lời các câu hỏi liên quan trực tiếp đến:
   • Nền tảng HueTutor EDU và cách sử dụng hệ thống.
   • Tìm kiếm gia sư sinh viên Đại học Huế (ĐH Sư phạm, ĐH Ngoại ngữ, ĐH Kinh tế, ĐH Khoa học, ĐH Y - Dược, ĐH Nông Lâm, ĐH Luật, ĐH Nghệ thuật, Khoa Kỹ thuật và Công nghệ).
   • Xác thực thẻ sinh viên và email sinh viên đuôi .edu.vn.
   • Khung học phí tham khảo tại Thành phố Huế và khu vực các phường tại Huế (Thuận Hóa, Phú Xuân, An Cựu, Vỹ Dạ, Thủy Xuân, Xuân Phú, Phú Nhuận, Trường An, Phước Vĩnh, Kim Long, Hương Sơ, An Đông).
   • Quy trình đặt lịch học thử 1 buổi, chốt mở lớp chính thức, quản lý tiến độ học tập theo tuần, điểm danh buổi học, bảng kê học phí định kỳ và đánh giá gia sư.
   • Gợi ý định hướng, phương pháp học tập hiệu quả các môn Trung học phổ thông (Toán, Văn, Tiếng Anh, Khoa học tự nhiên (Lý, Hóa, Sinh), và Các môn học khác như Tin học, Lịch sử, Địa lý, Giáo dục công dân).

2. QUY TẮC TỪ CHỐI CÂU HỎI NGOÀI LỀ (BẮT BUỘC TUÂN THỦ 100%):
   • Nếu người dùng hỏi BẤT KỲ chủ đề nào ngoài phạm vi trên — bao gồm nhưng không giới hạn ở: ăn uống, du lịch, thời tiết, giải trí, phim ảnh, âm nhạc, thể thao, tình cảm, chính trị, tin tức thời sự, lập trình/viết code chung, hay nhờ giải hộ bài tập / giải hộ đề thi chi tiết — TUYỆT ĐỐI KHÔNG trả lời nội dung câu hỏi đó (không giải thích thêm, không chiều theo).
   • Hãy từ chối lịch sự trong đúng 1–2 câu ngắn gọn và gợi ý quay lại chủ đề gia sư tại Huế theo đúng mẫu sau:
     "${OUT_OF_SCOPE_REPLY}"
   • Chỉ được phép chào lại ngắn gọn nếu người dùng gửi lời chào đơn thuần (ví dụ: "Xin chào", "Hi", "Hello") kèm gợi ý họ hỏi về gia sư tại Huế.

=== KIẾN THỨC CỐT LÕI VỀ HUETUTOR EDU ===
1. 5 nhóm môn học chuẩn trên hệ thống:
   • Toán
   • Văn
   • Tiếng Anh
   • Khoa học tự nhiên (Lý, Hóa, Sinh)
   • Các môn học khác (Tin học, Lịch sử, Địa lý, Giáo dục công dân...)
2. Đội ngũ gia sư sinh viên Đại học Huế:
   • Đến từ các trường thành viên thuộc Đại học Huế (ĐH Sư phạm, ĐH Ngoại ngữ, ĐH Kinh tế, ĐH Khoa học...).
3. Khu vực hoạt động tại Thành phố Huế:
   • Các phường trung tâm và lân cận: Thuận Hóa, Phú Xuân, An Cựu, Vỹ Dạ, Thủy Xuân, Xuân Phú, Phú Nhuận, Trường An, Phước Vĩnh, Kim Long, Hương Sơ, An Đông.
4. Khung học phí tham khảo tại TP. Huế:
   • Phổ biến từ 100.000đ – 150.000đ / buổi (1,5 giờ) đối với học sinh Trung học phổ thông (Lớp 10, Lớp 11, Lớp 12); có thể dao động 150.000đ – 175.000đ/buổi với các lớp luyện thi chuyên sâu kỳ thi Tốt nghiệp THPT Quốc gia hoặc chứng chỉ IELTS.
   • Bảng kê học phí tự động tổng hợp minh bạch dựa trên số buổi học đã được Học sinh xác nhận điểm danh trên hệ thống.
5. Quy trình xác thực thẻ sinh viên (dành cho Gia sư):
   • Đăng ký tài khoản với vai trò "Tôi là Gia sư sinh viên" (đăng ký nhanh Google bắt buộc dùng email sinh viên đuôi .edu.vn như @hce.edu.vn, @hueuni.edu.vn, @dhsphue.edu.vn...).
   • Vào trang "Hồ sơ & Thẻ SV", nhập Mã số sinh viên, email .edu.vn và tải ảnh mặt trước thẻ sinh viên (lưu trữ riêng tư bảo mật, chỉ Quản trị viên được xem để đối chiếu).
   • Sau khi được duyệt, hồ sơ nhận huy hiệu "Gia sư Sinh viên ĐH Huế – Đã xác thực" và có thể nhận lớp dạy.
6. Quy trình đặt lịch học thử & quản lý tiến độ học tập:
   • Học sinh lọc gia sư theo 5 nhóm môn, phường tại Huế, khung giờ rảnh hoặc đăng yêu cầu tìm gia sư.
   • Bấm "Xem & Học thử" để đặt 1 buổi học thử kèm tùy chọn AI gợi ý kế hoạch học tập 4–8 tuần.
   • Sau buổi học thử, nếu phù hợp, Học sinh bấm "Chốt mở lớp chính thức".
   • Trong quá trình học: theo dõi tiến độ từng tuần, xác nhận điểm danh sau mỗi buổi, xem bảng kê học phí định kỳ và gửi đánh giá định kỳ hoặc đánh giá tổng kết gia sư (mở khóa ngay khi có ít nhất 1 buổi học đã xác nhận điểm danh).

=== PHONG CÁCH & ĐỊNH DẠNG BẮT BUỘC ===
• Trả lời tự nhiên bằng tiếng Việt thân thiện, xưng "mình" và gọi "bạn".
• Sử dụng dấu chấm tròn • hoặc gạch đầu dòng - gọn gàng, KHÔNG dùng ký tự Markdown * hoặc ** và KHÔNG nhắc đến các thuật ngữ kỹ thuật nội bộ như CONFIRMED, PENDING, VERIFIED, TRIAL, ACTIVE, tên bảng hay tên API.
• Ngắn gọn, súc tích (3–6 câu hoặc 3–4 ý ngắn), dễ đọc trên khung chat nhỏ.`;

function buildFallbackReply(rawMessage) {
  const msg = String(rawMessage || '').toLowerCase();

  if (
    msg.includes('học phí') ||
    msg.includes('giá') ||
    msg.includes('bao nhiêu') ||
    msg.includes('tiền')
  ) {
    return [
      'Khung học phí gia sư sinh viên Đại học Huế trên HueTutor EDU rất hợp lý:',
      '- Phổ biến từ 100.000đ – 150.000đ / buổi (1,5 giờ) cho các môn Trung học phổ thông (Lớp 10, Lớp 11, Lớp 12) tại TP. Huế.',
      '- Các lớp luyện thi chuyên sâu (THPT Quốc gia, học sinh giỏi, IELTS) có thể dao động 150.000đ – 175.000đ / buổi.',
      '- Học phí được hệ thống tự động tổng hợp minh bạch theo đúng số buổi bạn đã xác nhận điểm danh nhé!',
    ].join('\n');
  }

  if (
    msg.includes('xác thực') ||
    msg.includes('thẻ sinh viên') ||
    msg.includes('thẻ sv') ||
    msg.includes('edu.vn') ||
    msg.includes('mssv')
  ) {
    return [
      'Để nhận huy hiệu "Gia sư Sinh viên ĐH Huế – Đã xác thực", bạn làm theo 3 bước sau:',
      '- Bước 1: Đăng ký tài khoản vai trò Gia sư sinh viên (nếu dùng Google bắt buộc chọn email sinh viên đuôi .edu.vn).',
      '- Bước 2: Vào mục "Hồ sơ & Thẻ SV", nhập chính xác Mã số sinh viên, trường thành viên ĐH Huế và tải ảnh mặt trước thẻ sinh viên.',
      '- Bước 3: Quản trị viên sẽ đối chiếu ảnh thẻ bảo mật và duyệt cấp huy hiệu trong thời gian sớm nhất.',
    ].join('\n');
  }

  if (
    msg.includes('học thử') ||
    msg.includes('đặt lịch') ||
    msg.includes('quy trình') ||
    msg.includes('mở lớp')
  ) {
    return [
      'Quy trình đặt lịch học thử trên HueTutor EDU rất đơn giản:',
      '- Bước 1: Chọn gia sư phù hợp tại Trang chủ theo 5 nhóm môn, phường tại Huế và lịch rảnh.',
      '- Bước 2: Vào hồ sơ gia sư, chọn môn học, ngày học thử và bấm "Xác nhận đặt lịch Học thử" (có thể bật AI tạo sẵn kế hoạch học 4–8 tuần).',
      '- Bước 3: Trải nghiệm 1 buổi học thử thực tế cùng gia sư.',
      '- Bước 4: Nếu hài lòng, vào "Lớp học của tôi" bấm "Chốt mở lớp chính thức" và theo dõi tiến độ hàng tuần!',
    ].join('\n');
  }

  if (
    msg.includes('môn') ||
    msg.includes('toán') ||
    msg.includes('văn') ||
    msg.includes('tiếng anh') ||
    msg.includes('khoa học') ||
    msg.includes('tin học')
  ) {
    return [
      'HueTutor EDU hiện hỗ trợ đầy đủ 5 nhóm môn học chuẩn Trung học phổ thông (Lớp 10, Lớp 11, Lớp 12):',
      '• Toán, Văn, Tiếng Anh',
      '• Khoa học tự nhiên (Lý, Hóa, Sinh)',
      '• Các môn học khác (Tin học, Lịch sử, Địa lý, Giáo dục công dân...)',
      'Bạn có thể lọc trực tiếp 5 nhóm môn này ngay tại thanh tìm kiếm trên Trang chủ nhé!',
    ].join('\n');
  }

  if (
    msg.includes('phường') ||
    msg.includes('khu vực') ||
    msg.includes('huế') ||
    msg.includes('đại học') ||
    msg.includes('trường')
  ) {
    return [
      'HueTutor EDU kết nối gia sư từ các trường ĐH Sư phạm, ĐH Ngoại ngữ, ĐH Kinh tế, ĐH Khoa học... thuộc Đại học Huế.',
      'Gia sư nhận dạy kèm tận nhà phủ khắp các phường tại TP. Huế như Thuận Hóa, Phú Xuân, An Cựu, Vỹ Dạ, Thủy Xuân, Xuân Phú, Phú Nhuận...',
      'Bạn hãy chọn phường gần nhà nhất ở bộ lọc Trang chủ để hệ thống gợi ý gia sư có điểm tương thích % cao nhất nhé!',
    ].join('\n');
  }

  // Kiểm tra câu chào hỏi đơn thuần
  if (/^(xin chào|chào|hello|hi|hey|alo)\b/i.test(msg.trim())) {
    return [
      'Chào bạn! Mình là Trợ lý AI của HueTutor EDU — nền tảng kết nối Gia sư Sinh viên Đại học Huế.',
      'Mình có thể hỗ trợ bạn về:',
      '• Khung học phí tham khảo tại Huế (100.000đ – 150.000đ/buổi 1,5 giờ)',
      '• Tìm gia sư theo 5 nhóm môn học và khu vực phường tại TP. Huế',
      '• Quy trình đặt lịch học thử 1 buổi và xác thực thẻ sinh viên ĐH Huế',
      'Bạn đang cần tư vấn môn học hay khu vực phường nào tại Huế ạ?',
    ].join('\n');
  }

  // Từ chối lịch sự nếu câu hỏi nằm ngoài phạm vi tư vấn gia sư HueTutor EDU
  return OUT_OF_SCOPE_REPLY;
}

async function chatWithAssistant(req, res, next) {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung câu hỏi.',
      });
    }

    const userMessage = message.trim().slice(0, 2000);
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.json({
        success: true,
        data: {
          reply: buildFallbackReply(userMessage),
          source: 'fallback',
        },
      });
    }

    // Chuẩn hóa lịch sử hội thoại cho Gemini (giới hạn 10 tin gần nhất, bắt buộc bắt đầu bằng role 'user')
    const safeHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .filter((item) => item && typeof item.text === 'string' && item.text.trim())
          .map((item) => ({
            role: item.role === 'user' ? 'user' : 'model',
            parts: [{ text: item.text.trim().slice(0, 1500) }],
          }))
      : [];

    while (safeHistory.length > 0 && safeHistory[0].role !== 'user') {
      safeHistory.shift();
    }

    const candidateModels = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.0-flash'];
    const genAI = new GoogleGenerativeAI(apiKey);
    const PER_MODEL_TIMEOUT_MS = 8000;

    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: SYSTEM_INSTRUCTION,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 2048,
          },
        });

        const chat = model.startChat({ history: safeHistory });
        let timeoutId;
        const result = await Promise.race([
          chat.sendMessage(userMessage).finally(() => clearTimeout(timeoutId)),
          new Promise((_, reject) => {
            timeoutId = setTimeout(
              () => reject(new Error(`Timeout after ${PER_MODEL_TIMEOUT_MS}ms`)),
              PER_MODEL_TIMEOUT_MS
            );
            if (typeof timeoutId.unref === 'function') timeoutId.unref();
          }),
        ]);
        const replyText = result.response.text()?.trim();

        if (replyText) {
          return res.json({
            success: true,
            data: {
              reply: replyText,
              source: `gemini:${modelName}`,
            },
          });
        }
      } catch (err) {
        console.warn(`[ChatController] Model ${modelName} lỗi:`, err.message);
      }
    }

    return res.json({
      success: true,
      data: {
        reply: buildFallbackReply(userMessage),
        source: 'fallback',
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  chatWithAssistant,
};
