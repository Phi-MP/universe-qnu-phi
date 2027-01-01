import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const KNOWLEDGE_BLOCKS = [
  'Giáo dục đại cương',
  'Cơ sở ngành',
  'Chuyên ngành',
  'Thực tập & Khóa luận',
];

const SAMPLE_QNU_COURSES = [
  { code: 'QNU-DC101', name: 'Triết học Mác - Lênin', credits: 3, semester: 1, category: 'Đại cương', knowledgeBlock: 'Giáo dục đại cương' },
  { code: 'QNU-DC102', name: 'Giải tích 1', credits: 3, semester: 1, category: 'Đại cương', knowledgeBlock: 'Giáo dục đại cương' },
  { code: 'QNU-CS101', name: 'Nhập môn lập trình', credits: 3, semester: 1, category: 'Bắt buộc', knowledgeBlock: 'Cơ sở ngành' },
  { code: 'QNU-DC201', name: 'Đại số tuyến tính', credits: 3, semester: 2, category: 'Đại cương', knowledgeBlock: 'Giáo dục đại cương' },
  { code: 'QNU-CS201', name: 'Cấu trúc dữ liệu & Giải thuật', credits: 4, semester: 2, category: 'Bắt buộc', knowledgeBlock: 'Cơ sở ngành' },
  { code: 'QNU-CS301', name: 'Cơ sở dữ liệu', credits: 3, semester: 3, category: 'Bắt buộc', knowledgeBlock: 'Cơ sở ngành' },
  { code: 'QNU-CS302', name: 'Mạng máy tính', credits: 3, semester: 3, category: 'Bắt buộc', knowledgeBlock: 'Cơ sở ngành' },
  { code: 'QNU-CN401', name: 'Công nghệ phần mềm', credits: 3, semester: 4, category: 'Bắt buộc', knowledgeBlock: 'Chuyên ngành' },
  { code: 'QNU-CN402', name: 'Lập trình Web hiện đại', credits: 3, semester: 4, category: 'Tự chọn', knowledgeBlock: 'Chuyên ngành' },
  { code: 'QNU-CN501', name: 'Trí tuệ nhân tạo', credits: 3, semester: 5, category: 'Bắt buộc', knowledgeBlock: 'Chuyên ngành' },
  { code: 'QNU-CN502', name: 'An toàn & Bảo mật thông tin', credits: 3, semester: 5, category: 'Tự chọn', knowledgeBlock: 'Chuyên ngành' },
  { code: 'QNU-CN601', name: 'Phát triển ứng dụng di động', credits: 3, semester: 6, category: 'Tự chọn', knowledgeBlock: 'Chuyên ngành' },
  { code: 'QNU-CN701', name: 'Điện toán đám mây', credits: 3, semester: 7, category: 'Tự chọn', knowledgeBlock: 'Chuyên ngành' },
  { code: 'QNU-TT801', name: 'Thực tập doanh nghiệp', credits: 4, semester: 8, category: 'Bắt buộc', knowledgeBlock: 'Thực tập & Khóa luận' },
  { code: 'QNU-KL802', name: 'Khóa luận tốt nghiệp', credits: 6, semester: 8, category: 'Bắt buộc', knowledgeBlock: 'Thực tập & Khóa luận' },
];

export async function seedSampleProgram(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, major: true },
  });

  if (!user) {
    const err = new Error('Không tìm thấy tài khoản sinh viên.');
    err.statusCode = 404;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const courses = [];
    for (const item of SAMPLE_QNU_COURSES) {
      const course = await tx.programCourse.upsert({
        where: { code: item.code },
        update: {},
        create: {
          ...item,
          major: user.major || 'Công nghệ thông tin',
          isSample: true,
        },
      });
      courses.push(course);
    }

    // Mark semesters 1-3 as COMPLETED, semester 4 as IN_PROGRESS as sample progress
    for (const course of courses) {
      const status =
        course.semester <= 3
          ? 'COMPLETED'
          : course.semester === 4
          ? 'IN_PROGRESS'
          : 'NOT_STARTED';
      const grade = status === 'COMPLETED' ? 8.2 : null;

      await tx.studentCourseProgress.upsert({
        where: {
          userId_courseId: { userId, courseId: course.id },
        },
        update: {},
        create: {
          userId,
          courseId: course.id,
          status,
          grade,
        },
      });
    }

    return {
      isSampleData: true,
      sampleLabel: 'Dữ liệu mẫu QNU (CTĐT HK 1–8)',
      seededCoursesCount: courses.length,
    };
  });
}

export async function getStudentProgramAndProgress(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, fullName: true, major: true },
  });

  if (!user) {
    const err = new Error('Không tìm thấy sinh viên.');
    err.statusCode = 404;
    throw err;
  }

  const courses = await prisma.programCourse.findMany({
    orderBy: [{ semester: 'asc' }, { code: 'asc' }],
    include: {
      progress: {
        where: { userId },
        take: 1,
      },
    },
  });

  const formattedCourses = courses.map((c) => {
    const prog = c.progress[0];
    return {
      id: c.id,
      code: c.code,
      name: c.name,
      credits: c.credits,
      major: c.major,
      semester: c.semester,
      category: c.category,
      knowledgeBlock: c.knowledgeBlock,
      isSample: c.isSample,
      status: prog?.status || 'NOT_STARTED',
      grade: prog?.grade ?? null,
    };
  });

  const blockMap = new Map(
    KNOWLEDGE_BLOCKS.map((name) => [
      name,
      {
        knowledgeBlock: name,
        totalCredits: 0,
        completedCredits: 0,
        inProgressCredits: 0,
        totalCourses: 0,
        completedCourses: 0,
        percent: 0,
      },
    ])
  );

  let totalCredits = 0;
  let completedCredits = 0;

  for (const c of formattedCourses) {
    totalCredits += c.credits;
    if (c.status === 'COMPLETED') completedCredits += c.credits;

    const block = blockMap.get(c.knowledgeBlock) || {
      knowledgeBlock: c.knowledgeBlock,
      totalCredits: 0,
      completedCredits: 0,
      inProgressCredits: 0,
      totalCourses: 0,
      completedCourses: 0,
      percent: 0,
    };

    block.totalCredits += c.credits;
    block.totalCourses += 1;
    if (c.status === 'COMPLETED') {
      block.completedCredits += c.credits;
      block.completedCourses += 1;
    } else if (c.status === 'IN_PROGRESS') {
      block.inProgressCredits += c.credits;
    }
    blockMap.set(c.knowledgeBlock, block);
  }

  const blocks = Array.from(blockMap.values()).map((b) => ({
    ...b,
    percent:
      b.totalCredits > 0
        ? Math.round((b.completedCredits / b.totalCredits) * 100)
        : 0,
  }));

  return {
    student: user,
    isSampleData: formattedCourses.some((c) => c.isSample),
    sampleLabel: formattedCourses.some((c) => c.isSample)
      ? 'Dữ liệu mẫu QNU (CTĐT HK 1–8)'
      : null,
    summary: {
      totalCredits,
      completedCredits,
      percent:
        totalCredits > 0
          ? Math.round((completedCredits / totalCredits) * 100)
          : 0,
    },
    blocks,
    courses: formattedCourses,
  };
}
