# 블로그 자동화 서버 - Backend

AI를 활용한 블로그 콘텐츠 자동 생성 시스템의 백엔드 API 서버

## 🚀 기술 스택

- **NestJS** - Node.js 백엔드 프레임워크
- **TypeScript** - 타입 안전성
- **NestJS Feature-based Architecture** - 기능별 모듈 구조
- **Drizzle ORM** - 타입 안전한 SQL ORM
- **Supabase** - PostgreSQL 데이터베이스 및 인증
- **WordPress OAuth** - WordPress 연동 인증
- **BullMQ** - Redis 기반 작업 큐 (예정)
- **n8n** - 워크플로우 오케스트레이션 (예정)

## 🏗️ 아키텍처

### NestJS Feature-based Architecture

```
┌─────────────────────────────────────┐
│           Feature Modules          │
│  (auth, posts, channels, etc.)     │
├─────────────────────────────────────┤
│           Shared Modules           │
│ (database, guards, filters, etc.)   │
├─────────────────────────────────────┤
│         Core Application           │
│      (app.module.ts)               │
└─────────────────────────────────────┘
```

## 📁 프로젝트 구조

```
src/
├── modules/              # 기능별 모듈
│   ├── auth/            # 인증 모듈
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── dto/         # 인증 관련 DTO
│   │   └── services/   # WordPress OAuth 등
│   ├── posts/           # 포스트 모듈
│   │   ├── posts.controller.ts
│   │   ├── posts.service.ts
│   │   ├── posts.module.ts
│   │   ├── dto/         # 포스트 관련 DTO
│   │   ├── controllers/ # 하위 컨트롤러
│   │   └── services/    # 하위 서비스
│   ├── channels/        # 채널 모듈
│   ├── workspaces/      # 워크스페이스 모듈
│   ├── timeline/        # 타임라인 모듈
│   └── dashboard/       # 대시보드 모듈
├── shared/              # 공통 인프라
│   ├── database/       # 데이터베이스 설정
│   │   ├── schema/    # Drizzle ORM 스키마
│   │   ├── repositories/ # 리포지토리
│   │   ├── migrations/ # 데이터베이스 마이그레이션
│   │   └── utils/     # 트랜잭션 유틸리티
│   ├── guards/         # 인증/인가 가드
│   ├── interceptors/  # 응답 인터셉터
│   ├── filters/       # 예외 필터
│   ├── decorators/    # 커스텀 데코레이터
│   ├── pipes/         # 커스텀 파이프
│   ├── types/         # 공통 타입 정의
│   ├── dto/           # 공통 DTO
│   ├── audit/         # 감사 로그
│   ├── logging/       # 로깅 시스템
│   ├── monitoring/    # 모니터링
│   └── webhooks/      # 웹훅
├── app.module.ts        # 루트 모듈
├── main.ts             # 애플리케이션 진입점
└── app.controller.ts    # 루트 컨트롤러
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

### 인증 (Auth Module)
```
POST /auth/login                    # 로그인
GET  /auth/profile                  # 사용자 프로필 (기존)
POST /auth/refresh                  # 토큰 갱신
POST /auth/wordpress/oauth-url      # WordPress OAuth URL 생성
POST /auth/wordpress/callback       # WordPress OAuth 콜백
GET  /auth/wordpress/test           # WordPress 연결 테스트
POST /auth/wordpress/refresh-token  # WordPress 토큰 갱신
```

### 사용자 (Users Module)
```
POST /users/signup                  # 회원가입
GET  /users/me                      # 현재 사용자 프로필
PUT  /users/me                      # 사용자 프로필 수정
```

### 워크스페이스 (Workspaces Module)
```
POST   /workspaces                  # 워크스페이스 생성
GET    /workspaces                  # 워크스페이스 목록
GET    /workspaces/current          # 현재 워크스페이스
GET    /workspaces/:id              # 특정 워크스페이스 조회
PUT    /workspaces/:id              # 워크스페이스 수정
DELETE /workspaces/:id              # 워크스페이스 삭제
POST   /workspaces/:id/members      # 멤버 추가
GET    /workspaces/:id/members      # 멤버 목록
PUT    /workspaces/:id/members/:userId # 멤버 역할 수정
DELETE /workspaces/:id/members/:userId # 멤버 제거
```

### 포스트 (Posts Module)
```
POST   /posts                       # 포스트 생성
GET    /posts                       # 포스트 목록 조회
GET    /posts/:id                   # 특정 포스트 조회
PATCH  /posts/:id                   # 포스트 수정
PATCH  /posts/:id/status            # 포스트 상태 변경
DELETE /posts/:id                   # 포스트 삭제
GET    /posts/:id/timeline          # 포스트 타임라인
```

### 포스트 상태 관리 (Post Status Module)
```
POST   /posts/status/:id/transition     # 상태 전환
GET    /posts/status/statistics         # 상태 통계
GET    /posts/status/transitions/available # 가능한 전환
GET    /posts/status/by-status          # 상태별 포스트 목록
GET    /posts/status/:id/transitions/history # 전환 히스토리
```

### 포스트 타임라인 (Post Timeline Module)
```
GET    /posts/timeline/:id              # 특정 포스트 타임라인
GET    /posts/timeline/user/:userId     # 사용자별 타임라인
GET    /posts/timeline/events/:eventType # 이벤트 타입별 타임라인
GET    /posts/timeline/recent           # 최근 타임라인
GET    /posts/timeline/:id/statistics   # 타임라인 통계
```

### 채널 (Channels Module)
```
POST   /channels                   # 채널 생성
GET    /channels                   # 채널 목록 조회
GET    /channels/:id               # 특정 채널 조회
PUT    /channels/:id               # 채널 수정
DELETE /channels/:id               # 채널 삭제
POST   /channels/:id/test           # 채널 연결 테스트
```

### 대시보드 (Dashboard Module)
```
GET    /dashboard                  # 대시보드 데이터
GET    /dashboard/workspaces      # 워크스페이스 통계
```

### 감사 로그 (Audit Module)
```
GET    /audit                      # 감사 로그 목록
GET    /audit/resources/:resourceType/:resourceId # 리소스별 감사 로그
GET    /audit/critical              # 중요 감사 로그
GET    /audit/export                # 감사 로그 내보내기
```

### 모니터링 & 헬스체크
```
GET    /health                     # 서버 상태 확인
GET    /health/ready               # 준비 상태 확인
GET    /health/live                # 생존 상태 확인
GET    /metrics                    # 메트릭 데이터
POST   /api/webhooks/error         # 에러 웹훅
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

### Supabase JWT 인증
```typescript
// 보호된 라우트 예시
@UseGuards(SupabaseJwtGuard)
@Controller('posts')
export class PostsController {
  @Post()
  createPost(@CurrentUser('id') userId: string) {
    return { userId };
  }
}
```

### 워크스페이스 권한 관리
```typescript
// 워크스페이스 권한 데코레이터
@RequireWorkspaceEdit()
@Post('posts')
async createPost(@Body() dto: CreatePostDto) {
  // 편집 권한이 있는 사용자만 접근 가능
}
```

### WordPress OAuth 연동
```typescript
// WordPress OAuth 서비스
@Injectable()
export class WordPressOAuthService {
  async generateOAuthUrl(siteUrl: string): Promise<string> {
    // WordPress OAuth URL 생성
  }
  
  async handleCallback(code: string, state: string) {
    // OAuth 콜백 처리
  }
}
```

## 🏗️ 모듈 구조

### Feature Module 예시 (Posts Module)
```typescript
@Module({
  imports: [DrizzleModule, WorkspacesModule],
  controllers: [PostsController, PostStatusController, PostTimelineController],
  providers: [PostsService, PostStatusService, PostTimelineService],
  exports: [PostsService, PostStatusService, PostTimelineService],
})
export class PostsModule {}
```

### Shared Module 예시 (Database Module)
```typescript
@Module({
  providers: [DrizzleService],
  exports: [DrizzleService],
})
export class DrizzleModule {}
```

### Repository 패턴
```typescript
@Injectable()
export class PostRepository extends BaseRepository {
  async findByUserId(userId: string): Promise<Post[]> {
    return await this.drizzle.executeQuery(async () => {
      return await this.drizzle.db
        .select()
        .from(posts)
        .where(eq(posts.authorId, userId));
    });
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
| `SUPABASE_URL` | Supabase 프로젝트 URL | `https://your-project.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 서비스 역할 키 | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `JWT_SECRET` | JWT 서명 비밀키 | `your-secret-key` |
| `PORT` | 서버 포트 | `3001` |
| `CORS_ORIGIN` | CORS 허용 오리진 | `http://localhost:3000` |
| `ERROR_NOTIFICATIONS_ENABLED` | 에러 알림 활성화 | `false` |
| `WORDPRESS_CLIENT_ID` | WordPress OAuth 클라이언트 ID | `your-client-id` |
| `WORDPRESS_CLIENT_SECRET` | WordPress OAuth 클라이언트 시크릿 | `your-client-secret` |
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

## 🎯 주요 기능

### 포스트 관리
- 포스트 생성, 수정, 삭제
- 포스트 상태 관리 (draft → generating → ready → published)
- 포스트 타임라인 추적
- 워크스페이스별 포스트 관리

### 채널 연동
- WordPress OAuth 인증
- 채널 연결 테스트
- 자격 증명 암호화 저장
- 채널별 포스트 발행

### 워크스페이스 관리
- 멀티 워크스페이스 지원
- 역할 기반 권한 관리 (owner, admin, member)
- 멤버 초대 및 관리

### 감사 로그
- 모든 중요한 작업 추적
- 리소스별 감사 로그 조회
- 중요 이벤트 알림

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

4. **포트 충돌**:
   - 3001 포트 사용 중인 프로세스 확인
   - `lsof -i :3001` 또는 `pkill -f "nest start"`

### 로그 확인
```bash
# 애플리케이션 로그
tail -f logs/application.log

# 개발 환경 로그
npm run start:dev

# Swagger API 문서
http://localhost:3001/docs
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
- [배포 가이드](./docs/deployment.md)