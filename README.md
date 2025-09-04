# 블로그 자동화 서버 - Backend

AI를 활용한 블로그 콘텐츠 자동 생성 시스템의 백엔드 API 서버

## 🚀 기술 스택

- **NestJS** - Node.js 백엔드 프레임워크
- **TypeScript** - 타입 안전성
- **헥사고날 아키텍처** - 도메인 중심 설계
- **CQRS-lite** - Command와 Query 분리
- **Drizzle ORM** - 타입 안전한 SQL ORM
- **Supabase** - PostgreSQL 데이터베이스
- **BullMQ** - Redis 기반 작업 큐
- **n8n** - 워크플로우 오케스트레이션

## 🏗️ 아키텍처

### 헥사고날 아키텍처 레이어

```
┌─────────────────────────────────────┐
│          Interfaces Layer          │
│      (HTTP Controllers)             │
├─────────────────────────────────────┤
│         Application Layer          │
│    (CQRS Commands & Queries)       │
├─────────────────────────────────────┤
│           Domain Layer             │
│    (Entities, Value Objects)       │
├─────────────────────────────────────┤
│        Infrastructure Layer        │
│  (Database, External APIs, etc.)   │
└─────────────────────────────────────┘
```

## 📁 프로젝트 구조

```
src/
├── domain/                # 도메인 레이어
│   ├── entities/         # 도메인 엔티티
│   └── value-objects/    # 값 객체
├── application/          # 애플리케이션 레이어
│   ├── commands/        # CQRS Commands
│   ├── queries/         # CQRS Queries
│   └── dto/            # 데이터 전송 객체
├── infrastructure/      # 인프라 레이어
│   ├── database/       # 데이터베이스 설정
│   │   ├── schema/    # Drizzle ORM 스키마
│   │   └── migrations/ # 데이터베이스 마이그레이션
│   └── external/      # 외부 API 연동
└── interfaces/         # 인터페이스 레이어
    └── http/          # HTTP 컨트롤러
```

## 🔧 개발 환경 설정

### 1. 의존성 설치
```bash
npm install
```

### 2. 환경 변수 설정
`.env.example`을 복사하여 `.env` 파일을 생성하고 환경 변수를 설정하세요:

```bash
cp .env.example .env
```

### 3. 데이터베이스 설정
```bash
# 데이터베이스 마이그레이션 생성
npm run db:generate

# 마이그레이션 실행
npm run db:migrate

# 개발 환경에서 스키마 직접 푸시 (옵션)
npm run db:push
```

### 4. 개발 서버 실행
```bash
npm run start:dev
```

API 서버가 [http://localhost:3001](http://localhost:3001)에서 실행됩니다.

## 📦 사용 가능한 스크립트

### 개발 & 빌드
- `npm run start:dev` - 개발 서버 실행 (watch 모드)
- `npm run start:debug` - 디버그 모드로 실행
- `npm run build` - 프로덕션 빌드
- `npm run start:prod` - 프로덕션 서버 실행

### 데이터베이스
- `npm run db:generate` - 스키마에서 마이그레이션 생성
- `npm run db:migrate` - 마이그레이션 실행
- `npm run db:push` - 개발 환경 스키마 직접 푸시
- `npm run db:studio` - Drizzle Studio 실행

### 테스트 & 품질
- `npm run test` - 단위 테스트 실행
- `npm run test:e2e` - E2E 테스트 실행
- `npm run test:cov` - 테스트 커버리지 확인
- `npm run lint` - ESLint 검사
- `npm run format` - 코드 포맷팅

## 🌐 API 엔드포인트

### 인증
```
POST /auth/login         # 로그인
POST /auth/register      # 회원가입
POST /auth/logout        # 로그아웃
GET  /auth/profile       # 사용자 프로필
```

### 콘텐츠
```
GET    /content          # 콘텐츠 목록 조회
POST   /content          # 콘텐츠 생성
GET    /content/:id      # 특정 콘텐츠 조회
PUT    /content/:id      # 콘텐츠 수정
DELETE /content/:id      # 콘텐츠 삭제
```

### 헬스체크
```
GET /health              # 서버 상태 확인
```

## 🗄️ 데이터베이스

### 스키마 관리

Drizzle ORM을 사용하여 타입 안전한 데이터베이스 액세스:

```typescript
// 스키마 정의 예시
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
```

### 마이그레이션

```bash
# 스키마 변경 후 마이그레이션 생성
npm run db:generate

# 프로덕션에서 마이그레이션 실행
npm run db:migrate
```

## 🔐 인증 & 보안

### JWT 토큰 인증
```typescript
// 보호된 라우트 예시
@UseGuards(JwtAuthGuard)
@Controller('protected')
export class ProtectedController {
  @Get()
  getProtectedData(@Req() req: Request) {
    return { userId: req.user.id };
  }
}
```

### Rate Limiting
```typescript
@Throttle({ default: { limit: 10, ttl: 60000 } })
@Post('create')
async createContent() {
  // 1분당 10회 제한
}
```

## 📊 CQRS 패턴

### Command 예시
```typescript
@CommandHandler(CreateContentCommand)
export class CreateContentHandler {
  async execute(command: CreateContentCommand) {
    // 비즈니스 로직 실행
  }
}
```

### Query 예시
```typescript
@QueryHandler(GetContentQuery)
export class GetContentHandler {
  async execute(query: GetContentQuery) {
    // 데이터 조회 로직
  }
}
```

## 🚀 배포

### Docker 배포
```bash
# Docker 이미지 빌드
docker build -t blog-automation-backend .

# 컨테이너 실행
docker run -p 3001:3001 blog-automation-backend
```

### 환경별 배포
- **개발**: `npm run start:dev`
- **스테이징**: `npm run build && npm run start:prod`
- **프로덕션**: Docker 또는 PM2 사용

## 🔧 환경 변수

| 변수명 | 설명 | 예시 |
|--------|------|------|
| `DATABASE_URL` | PostgreSQL 데이터베이스 URL | `postgresql://user:pass@localhost:5432/db` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 서비스 역할 키 | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `JWT_SECRET` | JWT 서명 비밀키 | `your-secret-key` |
| `PORT` | 서버 포트 | `3001` |
| `REDIS_URL` | Redis 연결 URL (선택사항) | `redis://localhost:6379` |

## 🧪 테스트

### 단위 테스트
```bash
npm run test
```

### E2E 테스트
```bash
npm run test:e2e
```

### 테스트 커버리지
```bash
npm run test:cov
```

## 🐛 문제 해결

### 일반적인 이슈

1. **데이터베이스 연결 실패**: 
   - `DATABASE_URL` 환경 변수 확인
   - PostgreSQL 서버 실행 상태 확인

2. **마이그레이션 오류**:
   - 기존 마이그레이션 파일 확인
   - 스키마 변경사항 재검토

3. **빌드 실패**:
   - TypeScript 타입 오류 확인
   - 의존성 버전 호환성 확인

### 로그 확인
```bash
# 애플리케이션 로그
tail -f logs/application.log

# 개발 환경 로그
npm run start:dev
```

## 🤝 기여하기

1. 이슈 또는 기능 요청 생성
2. 브랜치 생성 (`git checkout -b feature/amazing-feature`)
3. 변경사항 커밋 (`git commit -m 'Add amazing feature'`)
4. 브랜치 푸시 (`git push origin feature/amazing-feature`)
5. Pull Request 생성

## 📄 라이센스

MIT License - 자세한 내용은 `LICENSE` 파일을 참조하세요.

## 🔗 관련 링크

- [프론트엔드 저장소](../blog-automation-frontend)
- [API 문서](./docs/api.md)
- [아키텍처 가이드](./docs/architecture.md)
- [배포 가이드](./docs/deployment.md)