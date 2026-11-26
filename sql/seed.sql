-- Sample seed data for BBS
-- Note: passwords are bcrypt hashes of "password123"
INSERT INTO posts (title, content, author, password_hash) VALUES
(
  '안녕하세요! BBS에 오신 것을 환영합니다.',
  '이 게시판은 자유롭게 의견을 나눌 수 있는 공간입니다.\n\n글을 작성하실 때는 비밀번호를 설정해 주세요.\n나중에 수정/삭제할 때 필요합니다.\n\n즐거운 대화 나누세요! 😊',
  '관리자',
  '$2b$10$YourHashHere'
),
(
  'Next.js 15 출시 소식',
  'Next.js 15가 출시되었습니다!\n\n주요 변경사항:\n- React 19 지원\n- Turbopack 안정화\n- App Router 개선\n\n자세한 내용은 공식 문서를 참고하세요.',
  '개발자',
  '$2b$10$YourHashHere'
),
(
  'Neon PostgreSQL 사용 후기',
  'Neon.tech의 서버리스 PostgreSQL을 사용해 보았습니다.\n\n장점:\n- 무료 티어 제공\n- 자동 스케일링\n- Vercel과 연동 쉬움\n\n단점:\n- 콜드 스타트가 있을 수 있음\n\n전반적으로 만족스럽습니다!',
  '테스터',
  '$2b$10$YourHashHere'
);
