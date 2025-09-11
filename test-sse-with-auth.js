const axios = require('axios');
const jwt = require('jsonwebtoken');

// JWT 토큰 생성
function generateTestToken() {
  const payload = {
    sub: 'test-user-123',
    email: 'test@example.com',
    aud: 'authenticated',
    iss: 'https://your-project.supabase.co/auth/v1',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600, // 1시간
  };
  
  // 테스트용 시크릿 키 (실제 환경에서는 환경변수 사용)
  const secret = 'your-supabase-jwt-secret';
  
  return jwt.sign(payload, secret);
}

// SSE 테스트 (인증 포함)
async function testSSEWithAuth() {
  try {
    console.log('🚀 인증된 SSE 테스트 시작...');
    
    const token = generateTestToken();
    const postId = 'test-post-123';
    const sseUrl = `http://localhost:3001/posts/${postId}/timeline/stream`;
    
    console.log(`📡 연결 시도: ${sseUrl}`);
    console.log(`🔑 토큰: ${token.substring(0, 20)}...`);
    
    // curl 명령어로 SSE 테스트
    const { spawn } = require('child_process');
    
    const curlProcess = spawn('curl', [
      '-N',
      '-H', 'Accept: text/event-stream',
      '-H', `Authorization: Bearer ${token}`,
      sseUrl
    ]);
    
    curlProcess.stdout.on('data', (data) => {
      console.log('📨 SSE 데이터 수신:', data.toString());
    });
    
    curlProcess.stderr.on('data', (data) => {
      console.error('❌ curl 오류:', data.toString());
    });
    
    curlProcess.on('close', (code) => {
      console.log(`⏰ curl 프로세스 종료 (코드: ${code})`);
    });
    
    // 30초 후 종료
    setTimeout(() => {
      curlProcess.kill();
      console.log('⏰ 테스트 완료');
      process.exit(0);
    }, 30000);
    
  } catch (error) {
    console.error('❌ 테스트 오류:', error.message);
  }
}

// 서버 상태 확인 후 테스트 실행
async function runTest() {
  try {
    console.log('🔍 서버 상태 확인...');
    await axios.get('http://localhost:3001/health');
    console.log('✅ 서버 준비 완료');
    
    // 잠시 대기 후 SSE 테스트
    setTimeout(testSSEWithAuth, 2000);
    
  } catch (error) {
    console.error('❌ 서버 연결 실패:', error.message);
    process.exit(1);
  }
}

runTest();
