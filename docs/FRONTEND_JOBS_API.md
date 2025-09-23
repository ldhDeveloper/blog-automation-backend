# Jobs API Documentation for Frontend

## 개요
이 문서는 프론트엔드에서 사용할 수 있는 Jobs 관련 API 엔드포인트들을 정의합니다. 작업 관리 시스템의 핵심 기능들을 제공합니다.

## 기본 정보
- **Base URL**: `http://localhost:3001`
- **Content-Type**: `application/json`
- **인증**: Bearer Token (Supabase JWT)

## 인증이 필요한 API (Public APIs)

### 1. 작업 목록 조회
사용자가 생성한 작업 목록을 조회합니다.

```http
GET /jobs
```

#### Query Parameters
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `workspaceId` | string | No | - | 특정 워크스페이스의 작업만 필터링 |
| `limit` | number | No | 20 | 조회할 개수 |
| `offset` | number | No | 0 | 오프셋 (페이지네이션) |

#### Headers
```http
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

#### Response
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "workspaceId": "550e8400-e29b-41d4-a716-446655440001",
      "userId": "550e8400-e29b-41d4-a716-446655440002",
      "postId": "550e8400-e29b-41d4-a716-446655440003",
      "type": "content_generation",
      "status": "completed",
      "title": "블로그 포스트 생성",
      "description": "AI를 이용한 블로그 포스트 자동 생성",
      "payload": {
        "topic": "NestJS 가이드",
        "keywords": ["nestjs", "backend", "api"]
      },
      "result": {
        "generatedContent": "NestJS는 Node.js 기반의...",
        "wordCount": 1500
      },
      "error": null,
      "progress": 100,
      "priority": 1,
      "scheduledAt": "2025-09-23T10:00:00.000Z",
      "startedAt": "2025-09-23T10:00:05.000Z",
      "completedAt": "2025-09-23T10:02:30.000Z",
      "createdAt": "2025-09-23T09:59:00.000Z",
      "updatedAt": "2025-09-23T10:02:30.000Z"
    }
  ],
  "message": "작업 목록 조회 성공",
  "error": null,
  "metadata": {
    "statusCode": 200,
    "timestamp": "2025-09-23T10:05:00.000Z",
    "path": "/jobs",
    "method": "GET",
    "requestId": "req_123456789"
  }
}
```

#### Error Response
```json
{
  "success": false,
  "data": null,
  "message": "인증이 필요합니다.",
  "error": {
    "code": "UNAUTHORIZED",
    "description": "인증이 필요합니다"
  },
  "metadata": {
    "statusCode": 401,
    "timestamp": "2025-09-23T10:05:00.000Z",
    "path": "/jobs",
    "method": "GET",
    "requestId": "req_123456789"
  }
}
```

### 2. 작업 상세 조회
특정 작업의 상세 정보를 조회합니다.

```http
GET /jobs/{id}
```

#### Path Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string (UUID) | Yes | 작업 ID |

#### Headers
```http
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

#### Response
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "workspaceId": "550e8400-e29b-41d4-a716-446655440001",
    "userId": "550e8400-e29b-41d4-a716-446655440002",
    "postId": "550e8400-e29b-41d4-a716-446655440003",
    "type": "content_generation",
    "status": "running",
    "title": "블로그 포스트 생성",
    "description": "AI를 이용한 블로그 포스트 자동 생성",
    "payload": {
      "topic": "NestJS 가이드",
      "keywords": ["nestjs", "backend", "api"]
    },
    "result": null,
    "error": null,
    "progress": 45,
    "priority": 1,
    "scheduledAt": "2025-09-23T10:00:00.000Z",
    "startedAt": "2025-09-23T10:00:05.000Z",
    "completedAt": null,
    "createdAt": "2025-09-23T09:59:00.000Z",
    "updatedAt": "2025-09-23T10:01:30.000Z"
  },
  "message": "작업 상세 조회 성공",
  "error": null,
  "metadata": {
    "statusCode": 200,
    "timestamp": "2025-09-23T10:05:00.000Z",
    "path": "/jobs/550e8400-e29b-41d4-a716-446655440000",
    "method": "GET",
    "requestId": "req_123456789"
  }
}
```

### 3. 작업 생성 및 n8n 트리거
새로운 작업을 생성하고 n8n 워크플로우를 트리거합니다.

```http
POST /jobs/trigger
```

#### Headers
```http
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

#### Request Body
```json
{
  "title": "새로운 블로그 포스트 생성",
  "type": "content_generation",
  "workspaceId": "550e8400-e29b-41d4-a716-446655440001",
  "postId": "550e8400-e29b-41d4-a716-446655440003",
  "description": "AI를 이용한 블로그 포스트 자동 생성",
  "payload": {
    "topic": "NestJS 가이드",
    "keywords": ["nestjs", "backend", "api"],
    "targetLength": 1500,
    "tone": "professional"
  },
  "priority": 1,
  "scheduledAt": "2025-09-23T10:00:00.000Z"
}
```

#### Request Body Schema
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | string | Yes | 작업 제목 |
| `type` | string | Yes | 작업 타입 (enum) |
| `workspaceId` | string (UUID) | Yes | 워크스페이스 ID |
| `postId` | string (UUID) | No | 관련 포스트 ID |
| `description` | string | No | 작업 설명 |
| `payload` | object | No | 작업 데이터 |
| `priority` | number | No | 우선순위 (0-10) |
| `scheduledAt` | string (ISO Date) | No | 예약 실행 시간 |

#### Job Types (enum)
```typescript
type JobType = 
  | "content_generation"      // 콘텐츠 생성
  | "content_publish"         // 콘텐츠 발행
  | "content_sync"           // 콘텐츠 동기화
  | "ai_analysis"            // AI 분석
  | "scheduled_publish"       // 예약 발행
  | "image_generation"        // 이미지 생성
  | "seo_optimization"        // SEO 최적화
  | "social_media_post"       // 소셜미디어 포스트
  | "email_campaign"          // 이메일 캠페인
  | "data_export"            // 데이터 내보내기
  | "backup_restore"         // 백업/복원
  | "user_notification"      // 사용자 알림
  | "system_maintenance"     // 시스템 유지보수
  | "audio_processing";      // 오디오 처리
```

#### Response
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "workspaceId": "550e8400-e29b-41d4-a716-446655440001",
    "userId": "550e8400-e29b-41d4-a716-446655440002",
    "postId": "550e8400-e29b-41d4-a716-446655440003",
    "type": "content_generation",
    "status": "pending",
    "title": "새로운 블로그 포스트 생성",
    "description": "AI를 이용한 블로그 포스트 자동 생성",
    "payload": {
      "topic": "NestJS 가이드",
      "keywords": ["nestjs", "backend", "api"],
      "targetLength": 1500,
      "tone": "professional"
    },
    "result": null,
    "error": null,
    "progress": 0,
    "priority": 1,
    "scheduledAt": "2025-09-23T10:00:00.000Z",
    "startedAt": null,
    "completedAt": null,
    "createdAt": "2025-09-23T09:59:00.000Z",
    "updatedAt": "2025-09-23T09:59:00.000Z"
  },
  "message": "작업 생성 및 트리거 성공",
  "error": null,
  "metadata": {
    "statusCode": 201,
    "timestamp": "2025-09-23T10:05:00.000Z",
    "path": "/jobs/trigger",
    "method": "POST",
    "requestId": "req_123456789"
  }
}
```

## 작업 상태 (Job Status)

### Status Types
```typescript
type JobStatus = 
  | "pending"     // 대기 중
  | "running"     // 실행 중
  | "completed"   // 완료
  | "failed"      // 실패
  | "cancelled";  // 취소됨
```

### 상태 전환 플로우
```
pending → running → completed
   ↓         ↓         ↓
cancelled  failed   failed
```

## 에러 코드

### HTTP Status Codes
| Code | Description |
|------|-------------|
| 200 | 성공 |
| 201 | 생성 성공 |
| 400 | 잘못된 요청 |
| 401 | 인증 필요 |
| 403 | 권한 없음 |
| 404 | 리소스 없음 |
| 500 | 서버 오류 |

### Error Codes
| Code | Description |
|------|-------------|
| `UNAUTHORIZED` | 인증이 필요합니다 |
| `FORBIDDEN` | 접근 권한이 없습니다 |
| `NOT_FOUND` | 리소스를 찾을 수 없습니다 |
| `VALIDATION_ERROR` | 입력 데이터 검증 실패 |
| `INTERNAL_SERVER_ERROR` | 서버 내부 오류 |

## 프론트엔드 사용 예시

### React/TypeScript 예시

```typescript
// API 클라이언트 타입 정의
interface Job {
  id: string;
  workspaceId: string;
  userId: string;
  postId?: string;
  type: JobType;
  status: JobStatus;
  title: string;
  description?: string;
  payload?: any;
  result?: any;
  error?: string;
  progress: number;
  priority: number;
  scheduledAt?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface CreateJobRequest {
  title: string;
  type: JobType;
  workspaceId: string;
  postId?: string;
  description?: string;
  payload?: any;
  priority?: number;
  scheduledAt?: string;
}

// API 클라이언트 함수들
class JobsAPI {
  private baseURL = 'http://localhost:3001';
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<T> {
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.token}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // 작업 목록 조회
  async getJobs(params?: {
    workspaceId?: string;
    limit?: number;
    offset?: number;
  }): Promise<Job[]> {
    const queryParams = new URLSearchParams();
    if (params?.workspaceId) queryParams.append('workspaceId', params.workspaceId);
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.offset) queryParams.append('offset', params.offset.toString());

    const response = await this.request<{data: Job[]}>(`/jobs?${queryParams}`);
    return response.data;
  }

  // 작업 상세 조회
  async getJob(id: string): Promise<Job> {
    const response = await this.request<{data: Job}>(`/jobs/${id}`);
    return response.data;
  }

  // 작업 생성 및 트리거
  async createJob(jobData: CreateJobRequest): Promise<Job> {
    const response = await this.request<{data: Job}>('/jobs/trigger', {
      method: 'POST',
      body: JSON.stringify(jobData),
    });
    return response.data;
  }
}

// 사용 예시
const jobsAPI = new JobsAPI('your-jwt-token');

// 작업 목록 조회
const jobs = await jobsAPI.getJobs({ limit: 10 });

// 작업 생성
const newJob = await jobsAPI.createJob({
  title: '새로운 블로그 포스트',
  type: 'content_generation',
  workspaceId: 'workspace-id',
  payload: {
    topic: 'NestJS 가이드',
    keywords: ['nestjs', 'backend']
  }
});

// 작업 상세 조회
const job = await jobsAPI.getJob(newJob.id);
```

### Vue.js 예시

```javascript
// composables/useJobs.js
import { ref, computed } from 'vue'

export function useJobs(token) {
  const jobs = ref([])
  const loading = ref(false)
  const error = ref(null)

  const baseURL = 'http://localhost:3001'

  const request = async (endpoint, options = {}) => {
    const response = await fetch(`${baseURL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return response.json()
  }

  const fetchJobs = async (params = {}) => {
    loading.value = true
    error.value = null
    
    try {
      const queryParams = new URLSearchParams()
      if (params.workspaceId) queryParams.append('workspaceId', params.workspaceId)
      if (params.limit) queryParams.append('limit', params.limit.toString())
      if (params.offset) queryParams.append('offset', params.offset.toString())

      const response = await request(`/jobs?${queryParams}`)
      jobs.value = response.data
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  const createJob = async (jobData) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await request('/jobs/trigger', {
        method: 'POST',
        body: JSON.stringify(jobData),
      })
      return response.data
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  const getJob = async (id) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await request(`/jobs/${id}`)
      return response.data
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    jobs: computed(() => jobs.value),
    loading: computed(() => loading.value),
    error: computed(() => error.value),
    fetchJobs,
    createJob,
    getJob
  }
}
```

## 주의사항

1. **인증**: 모든 Public API는 유효한 JWT 토큰이 필요합니다.
2. **Rate Limiting**: API 호출 빈도에 제한이 있을 수 있습니다.
3. **에러 처리**: 모든 API 호출에 대해 적절한 에러 처리를 구현하세요.
4. **타입 안전성**: TypeScript를 사용할 때 위의 타입 정의를 활용하세요.
5. **페이지네이션**: 대량의 데이터 조회 시 `limit`과 `offset`을 사용하세요.

## 추가 정보

- **Swagger 문서**: `http://localhost:3001/docs`에서 상세한 API 문서를 확인할 수 있습니다.
- **실시간 업데이트**: 작업 상태 변경은 실시간으로 반영됩니다.
- **로그**: 모든 API 호출은 서버 로그에 기록됩니다.
