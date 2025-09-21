# Blog Automation API Documentation

## 📋 기본 정보
- **API 버전**: 1.0
- **제목**: Blog Automation API
- **설명**: 블로그 자동화 백엔드 API
- **서버**: 
- **생성일**: 2025-09-20

## 🔐 인증
모든 API는 Bearer Token 인증을 사용합니다.
```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

## 📚 API 목록

## 📖 데이터 모델

### LoginDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|

### ApiResponseDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| success | boolean | ✅ | 성공 여부 |
| data | object | ✅ | 응답 데이터 |
| message | string | ❌ | 응답 메시지 |
| error | object | ❌ | 에러 정보 |

### SignupRequestDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| id | string | ✅ | Supabase 사용자 ID |
| email | string | ✅ | 사용자 이메일 |
| name | string | ✅ | 사용자 이름 |
| avatar | string | ❌ | 프로필 이미지 URL |

### UpdateProfileRequestDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| name | string | ❌ | 사용자 이름 |
| avatar | string | ❌ | 프로필 이미지 URL |

### CreateWorkspaceDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| name | string | ✅ | 워크스페이스 이름 |
| description | string | ❌ | 워크스페이스 설명 |
| slug | string | ✅ | 워크스페이스 슬러그 (URL에 사용) |

### UpdateWorkspaceDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| name | string | ❌ | 워크스페이스 이름 |
| description | string | ❌ | 워크스페이스 설명 |
| slug | string | ❌ | 워크스페이스 슬러그 (URL에 사용) |

### AddMemberDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| userId | string | ✅ | 추가할 사용자 ID |
| role | string | ✅ | 멤버 역할 |

### UpdateMemberRoleDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| role | string | ✅ | 새로운 멤버 역할 |

### WorkspaceMemberResponseDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| id | string | ✅ | 멤버십 ID |
| workspaceId | string | ✅ | 워크스페이스 ID |
| userId | string | ✅ | 사용자 ID |
| role | string | ✅ | 멤버 역할 |
| isActive | boolean | ✅ | 활성 상태 |
| joinedAt | string | ✅ | 가입일시 |
| createdAt | string | ✅ | 생성일시 |
| updatedAt | string | ✅ | 수정일시 |
| userName | string | ❌ | 사용자 이름 |
| userEmail | string | ❌ | 사용자 이메일 |

### CreatePostDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| workspaceId | string | ✅ | 워크스페이스 ID |
| title | string | ✅ | 게시물 제목 |
| topic | string | ✅ | 주제 |
| keywords | string | ❌ | 키워드 (최대 500자) |
| channelIds | array | ✅ | 채널 ID 배열 (최소 1개) |
| isPublic | boolean | ✅ | 공개 여부 |
| tags | array | ✅ | 태그 배열 |
| scheduledAt | string | ❌ | 예약 발행 시간 (ISO 8601) |
| allowComments | boolean | ✅ | 댓글 허용 여부 |
| notifyFollowers | boolean | ✅ | 팔로워 알림 여부 |
| content | string | ❌ | 게시물 내용 |
| excerpt | string | ❌ | 요약 (최대 300자) |

### UpdatePostDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| workspaceId | string | ❌ | 워크스페이스 ID |
| title | string | ❌ | 게시물 제목 |
| topic | string | ❌ | 주제 |
| keywords | string | ❌ | 키워드 (최대 500자) |
| channelIds | array | ❌ | 채널 ID 배열 (최소 1개) |
| isPublic | boolean | ❌ | 공개 여부 |
| tags | array | ❌ | 태그 배열 |
| scheduledAt | string | ❌ | 예약 발행 시간 (ISO 8601) |
| allowComments | boolean | ❌ | 댓글 허용 여부 |
| notifyFollowers | boolean | ❌ | 팔로워 알림 여부 |
| content | string | ❌ | 게시물 내용 |
| excerpt | string | ❌ | 요약 (최대 300자) |
| status | string | ❌ | 게시물 상태 |

### UpdatePostStatusDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| status | string | ✅ | 새로운 게시물 상태 |
| reason | string | ❌ | 상태 변경 사유 |

### StatusTransitionDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| status | string | ✅ | 새로운 게시물 상태 |
| reason | string | ❌ | 상태 전이 사유 |
| metadata | object | ❌ | 상태 전이 메타데이터 |

### StatusTransitionResponseDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| id | string | ✅ | 게시물 ID |
| previousStatus | string | ✅ | 이전 상태 |
| newStatus | string | ✅ | 새로운 상태 |
| reason | string | ✅ | 상태 전이 사유 |
| metadata | object | ✅ | 상태 전이 메타데이터 |
| transitionedAt | string | ✅ | 상태 전이 시간 |

### StatusStatisticsDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| statusCounts | object | ✅ | 상태별 게시물 개수 |
| total | number | ✅ | 전체 게시물 개수 |
| workspaceId | string | ✅ | 워크스페이스 ID |

### AvailableTransitionsDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| currentStatus | string | ✅ | 현재 상태 |
| availableTransitions | array | ✅ | 전이 가능한 상태 목록 |
| transitionRules | object | ✅ | 상태 전이 규칙 설명 |

### PostResponseDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| id | string | ✅ | 게시물 ID |
| title | string | ✅ | 게시물 제목 |
| topic | object | ✅ | 주제 |
| keywords | array | ❌ | 키워드 |
| content | object | ❌ | 게시물 내용 |
| excerpt | object | ❌ | 요약 |
| isPublic | boolean | ✅ | 공개 여부 |
| allowComments | boolean | ✅ | 댓글 허용 여부 |
| notifyFollowers | boolean | ✅ | 팔로워 알림 여부 |
| scheduledAt | object | ❌ | 예약 발행 시간 |
| authorId | string | ✅ | 작성자 ID |
| status | string | ✅ | 게시물 상태 |
| createdAt | string | ✅ | 생성 시간 |
| updatedAt | string | ✅ | 수정 시간 |

### PostTimelineEventResponseDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| id | string | ✅ | 이벤트 ID |
| postId | string | ✅ | 게시물 ID |
| eventType | string | ✅ | 이벤트 타입 |
| description | object | ❌ | 이벤트 설명 |
| metadata | object | ❌ | 이벤트 메타데이터 |
| createdAt | string | ✅ | 생성 시간 |
| updatedAt | string | ✅ | 수정 시간 |

### ChannelCredentialsDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| username | string | ❌ | 사용자명 |
| password | string | ❌ | 비밀번호 |
| apiKey | string | ❌ | API 키 |
| siteUrl | string | ❌ | 사이트 URL |
| clientId | string | ❌ | 클라이언트 ID |
| clientSecret | string | ❌ | 클라이언트 시크릿 |
| accessToken | string | ❌ | 액세스 토큰 |
| refreshToken | string | ❌ | 리프레시 토큰 |

### CreateChannelDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| name | string | ✅ | 채널 이름 |
| platform | string | ✅ | 채널 플랫폼 |
| workspaceId | string | ✅ | 워크스페이스 ID |
| credentials | any | ✅ | 채널 자격 증명 |

### UpdateChannelDto
#### 속성
| 속성 | 타입 | 필수 | 설명 |
|------|------|------|------|
| name | string | ❌ | 채널 이름 |
| description | string | ❌ | 채널 설명 |
| credentials | any | ❌ | 채널 자격 증명 |
| isActive | boolean | ❌ | 활성 상태 |

